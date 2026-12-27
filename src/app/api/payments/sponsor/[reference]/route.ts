import { after, NextResponse } from "next/server";
import { BILLING_PLANS, isBillingPlanId, type BankTransferSession } from "@/lib/billing";
import {
  dispatchPaymentStarted,
  dispatchPaymentSucceeded,
} from "@/lib/events/dispatcher";
import {
  createPaymentAdminClient,
  fulfillVerifiedPaystackTransaction,
  generatePaymentReference,
  getPaymentServerConfig,
  type PaystackTransactionData,
} from "@/lib/paystack";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";

const TRANSFER_TTL_MS = 30 * 60 * 1000;
const SPONSOR_LINK_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const REFERENCE_PATTERN = /^[a-zA-Z0-9_-]{6,80}$/;

function extractActiveTransfer(
  rawMetadata: unknown,
  minRemainingMs: number
): BankTransferSession | null {
  if (!rawMetadata || typeof rawMetadata !== "object") return null;
  const bt = (rawMetadata as Record<string, unknown>).bank_transfer;
  if (!bt || typeof bt !== "object") return null;
  const session = bt as Partial<BankTransferSession>;
  if (
    !session.reference ||
    !session.accountNumber ||
    !session.expiresAt ||
    !isBillingPlanId(session.planId)
  ) {
    return null;
  }
  const expiresMs = new Date(session.expiresAt).getTime();
  if (!Number.isFinite(expiresMs) || expiresMs <= Date.now() + minRemainingMs) {
    return null;
  }
  return session as BankTransferSession;
}

function getFirstName(preferredName: string | null | undefined): string {
  const cleaned = (preferredName || "").trim();
  if (!cleaned) return "a student";
  return cleaned.split(/\s+/)[0] || "a student";
}

function resolveOrigin(req: Request): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) return configured.replace(/\/+$/, "");
  const headerOrigin = req.headers.get("origin")?.trim();
  if (headerOrigin) return headerOrigin.replace(/\/+$/, "");
  return new URL(req.url).origin;
}

export async function GET(
  req: Request,
  context: { params: Promise<{ reference: string }> }
) {
  try {
    const cfg = getPaymentServerConfig();
    if (!cfg.ok) {
      return NextResponse.json(
        { error: "Payments are not configured yet." },
        { status: 503 }
      );
    }

    const { reference: rawRef } = await context.params;
    const reference = (rawRef || "").trim();
    if (!REFERENCE_PATTERN.test(reference)) {
      return NextResponse.json(
        { error: "Invalid payment link." },
        { status: 400 }
      );
    }

    const adminClient = createPaymentAdminClient(cfg.config);
    const ip = getClientIp(req);
    const rl = await checkRateLimit(adminClient, `sponsor:get:${ip}`, 25, 60);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many requests. Please try again shortly." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
      );
    }

    const { data: payment, error: paymentError } = await adminClient
      .from("payments")
      .select(
        "reference, user_id, plan_id, amount_kobo, duration_days, status, granted_until, raw_metadata, created_at"
      )
      .eq("reference", reference)
      .maybeSingle();

    if (paymentError || !payment || !isBillingPlanId(payment.plan_id)) {
      return NextResponse.json(
        { error: "Payment link not found." },
        { status: 404 }
      );
    }

    let currentStatus = String(payment.status || "pending");
    const createdMs = payment.created_at
      ? Date.parse(String(payment.created_at))
      : NaN;
    if (
      currentStatus !== "success" &&
      Number.isFinite(createdMs) &&
      Date.now() - createdMs > SPONSOR_LINK_TTL_MS
    ) {
      return NextResponse.json(
        {
          error:
            "This payment link has expired. Ask the student to generate a fresh link.",
        },
        { status: 410 }
      );
    }
    let grantedUntil: string | null = payment.granted_until
      ? String(payment.granted_until)
      : null;

    const shouldVerify = new URL(req.url).searchParams.get("verify") === "1";
    if (shouldVerify && currentStatus !== "success") {
      try {
        const psRes = await fetch(
          `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${cfg.config.paystackSecretKey}`,
            },
            cache: "no-store",
          }
        );

        const psJson = (await psRes.json().catch(() => null)) as {
          status?: boolean;
          data?: PaystackTransactionData;
        } | null;

        const txStatus = String(psJson?.data?.status || "").toLowerCase();
        if (psRes.ok && psJson?.status && psJson.data && txStatus === "success") {
          const fulfilled = await fulfillVerifiedPaystackTransaction(
            adminClient,
            psJson.data
          );
          currentStatus = "success";
          grantedUntil = fulfilled.grantedUntil;
          if (fulfilled.applied) {
            after(async () => {
              await dispatchPaymentSucceeded(adminClient, {
                userId: fulfilled.userId,
                reference,
                planId: fulfilled.planId,
                amountNgn: Math.round(Number(payment.amount_kobo) / 100),
                grantedUntil: fulfilled.grantedUntil,
                channel: psJson.data?.channel ?? "sponsor",
                isSponsor: true,
              });
            });
          }
        } else if (
          txStatus === "failed" ||
          txStatus === "abandoned" ||
          txStatus === "reversed"
        ) {
          currentStatus = "failed";
        }
      } catch (verifyErr) {
        console.error("[payments/sponsor] verify error:", verifyErr);
      }
    }

    const { data: profile } = await adminClient
      .from("profiles")
      .select("preferred_name")
      .eq("id", payment.user_id)
      .maybeSingle();

    const plan = BILLING_PLANS[payment.plan_id];
    const activeTransfer =
      currentStatus !== "success"
        ? extractActiveTransfer(payment.raw_metadata, 60_000)
        : null;

    return NextResponse.json({
      reference: payment.reference,
      status: currentStatus,
      planId: plan.id,
      planLabel: plan.label,
      amountNgn: Math.round(Number(payment.amount_kobo) / 100),
      durationDays: Number(payment.duration_days),
      studentName: getFirstName(profile?.preferred_name),
      studyBadge: "Sability Pro",
      activeTransfer,
      grantedUntil,
    });
  } catch (err) {
    console.error("[payments/sponsor] GET error:", err);
    return NextResponse.json(
      { error: "Unable to load this payment link right now." },
      { status: 500 }
    );
  }
}

export async function POST(
  req: Request,
  context: { params: Promise<{ reference: string }> }
) {
  try {
    const cfg = getPaymentServerConfig();
    if (!cfg.ok) {
      return NextResponse.json(
        { error: "Payments are not configured yet." },
        { status: 503 }
      );
    }

    const { reference: rawRef } = await context.params;
    const reference = (rawRef || "").trim();
    if (!REFERENCE_PATTERN.test(reference)) {
      return NextResponse.json(
        { error: "Invalid payment link." },
        { status: 400 }
      );
    }

    const body = (await req.json().catch(() => ({}))) as {
      method?: unknown;
      forceNew?: unknown;
    };
    const method = body.method === "card" ? "card" : "bank_transfer";
    const forceNew = body.forceNew === true;

    const adminClient = createPaymentAdminClient(cfg.config);
    const ip = getClientIp(req);
    const [ipRl, refRl] = await Promise.all([
      checkRateLimit(adminClient, `sponsor:post:ip:${ip}`, 8, 60),
      checkRateLimit(adminClient, `sponsor:post:ref:${reference}`, 12, 600),
    ]);
    if (!ipRl.allowed || !refRl.allowed) {
      const retry = Math.max(ipRl.retryAfterSec, refRl.retryAfterSec, 1);
      return NextResponse.json(
        {
          error:
            "Too many payment attempts. Please wait a moment and try again.",
        },
        { status: 429, headers: { "Retry-After": String(retry) } }
      );
    }

    const { data: payment, error: paymentError } = await adminClient
      .from("payments")
      .select(
        "reference, user_id, plan_id, amount_kobo, duration_days, status, granted_until, raw_metadata, created_at"
      )
      .eq("reference", reference)
      .maybeSingle();

    if (paymentError || !payment || !isBillingPlanId(payment.plan_id)) {
      return NextResponse.json(
        { error: "Payment link not found." },
        { status: 404 }
      );
    }

    const postCreatedMs = payment.created_at
      ? Date.parse(String(payment.created_at))
      : NaN;
    if (
      payment.status !== "success" &&
      Number.isFinite(postCreatedMs) &&
      Date.now() - postCreatedMs > SPONSOR_LINK_TTL_MS
    ) {
      return NextResponse.json(
        {
          error:
            "This payment link has expired. Ask the student to generate a fresh link.",
        },
        { status: 410 }
      );
    }

    if (payment.status === "success") {
      return NextResponse.json({
        alreadyPaid: true,
        grantedUntil: payment.granted_until
          ? String(payment.granted_until)
          : null,
      });
    }

    const plan = BILLING_PLANS[payment.plan_id];

    const { data: userLookup } = await adminClient.auth.admin.getUserById(
      payment.user_id
    );
    const studentEmail =
      userLookup?.user?.email?.trim() ||
      `sponsor-${String(payment.user_id).slice(0, 8)}@sability.app`;

    if (method === "bank_transfer") {
      if (!forceNew) {
        const existing = extractActiveTransfer(payment.raw_metadata, 120_000);
        if (existing) {
          return NextResponse.json({
            transfer: existing,
            reference: existing.reference,
            reused: true,
          });
        }
      }

      const newRef = generatePaymentReference();
      const startedAt = new Date().toISOString();
      const expiresAt = new Date(Date.now() + TRANSFER_TTL_MS).toISOString();

      const { error: insertError } = await adminClient.from("payments").insert({
        user_id: payment.user_id,
        reference: newRef,
        provider: "paystack",
        plan_id: plan.id,
        amount_kobo: plan.amountKobo,
        currency: "NGN",
        duration_days: plan.durationDays,
        status: "pending",
        channel: "bank_transfer",
      });

      if (insertError) {
        console.error("[payments/sponsor] insert error:", insertError);
        return NextResponse.json(
          { error: "Could not start a transfer account right now." },
          { status: 500 }
        );
      }

      const psRes = await fetch("https://api.paystack.co/charge", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${cfg.config.paystackSecretKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: studentEmail,
          amount: plan.amountKobo,
          currency: "NGN",
          reference: newRef,
          bank_transfer: {
            account_expires_at: expiresAt,
          },
          metadata: {
            user_id: payment.user_id,
            plan_id: plan.id,
            duration_days: plan.durationDays,
            sponsor_from: reference,
          },
        }),
      });

      const psJson = (await psRes.json().catch(() => null)) as {
        status?: boolean;
        message?: string;
        data?: {
          account_name?: string;
          account_number?: string;
          bank?: { name?: string };
          account_expires_at?: string;
        };
      } | null;

      if (!psRes.ok || !psJson?.status || !psJson?.data?.account_number) {
        await adminClient
          .from("payments")
          .update({
            status: "failed",
            raw_metadata: {
              charge_error: psJson?.message || `HTTP ${psRes.status}`,
            },
            updated_at: new Date().toISOString(),
          })
          .eq("reference", newRef);

        return NextResponse.json(
          {
            error:
              psJson?.message ||
              "Could not generate a transfer account. Try card or USSD instead.",
          },
          { status: 502 }
        );
      }

      const transfer: BankTransferSession = {
        reference: newRef,
        planId: plan.id,
        planLabel: plan.label,
        amountNgn: plan.amountNgn,
        amountKobo: plan.amountKobo,
        durationDays: plan.durationDays,
        accountNumber: String(psJson.data.account_number),
        bankName: String(psJson.data.bank?.name || "Paystack-Titan"),
        accountName: String(psJson.data.account_name || "PAYSTACK CHECKOUT"),
        startedAt,
        expiresAt: String(psJson.data.account_expires_at || expiresAt),
      };

      await adminClient
        .from("payments")
        .update({
          raw_metadata: { bank_transfer: transfer },
          updated_at: new Date().toISOString(),
        })
        .eq("reference", newRef);

      after(async () => {
        await dispatchPaymentStarted(adminClient, {
          userId: payment.user_id,
          reference: newRef,
          planId: plan.id,
          amountNgn: plan.amountNgn,
          method: "sponsor",
          isSponsor: true,
        });
      });

      return NextResponse.json({
        transfer,
        reference: newRef,
        reused: false,
      });
    }

    // Card / USSD checkout
    const newRef = generatePaymentReference();
    const origin = resolveOrigin(req);

    const { error: insertError } = await adminClient.from("payments").insert({
      user_id: payment.user_id,
      reference: newRef,
      provider: "paystack",
      plan_id: plan.id,
      amount_kobo: plan.amountKobo,
      currency: "NGN",
      duration_days: plan.durationDays,
      status: "pending",
      channel: "card",
    });

    if (insertError) {
      console.error("[payments/sponsor] card insert error:", insertError);
      return NextResponse.json(
        { error: "Could not initialize card checkout right now." },
        { status: 500 }
      );
    }

    const psRes = await fetch("https://api.paystack.co/transaction/initialize", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${cfg.config.paystackSecretKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: studentEmail,
        amount: plan.amountKobo,
        currency: "NGN",
        reference: newRef,
        callback_url: `${origin}/pay/${newRef}`,
        metadata: {
          user_id: payment.user_id,
          plan_id: plan.id,
          duration_days: plan.durationDays,
          sponsor_from: reference,
        },
      }),
    });

    const psJson = (await psRes.json().catch(() => null)) as {
      status?: boolean;
      message?: string;
      data?: {
        access_code?: string;
        authorization_url?: string;
      };
    } | null;

    if (!psRes.ok || !psJson?.status || !psJson?.data?.authorization_url) {
      await adminClient
        .from("payments")
        .update({
          status: "failed",
          raw_metadata: {
            init_error: psJson?.message || `HTTP ${psRes.status}`,
          },
          updated_at: new Date().toISOString(),
        })
        .eq("reference", newRef);

      return NextResponse.json(
        {
          error:
            psJson?.message ||
            "Could not open Paystack card checkout right now.",
        },
        { status: 502 }
      );
    }

    after(async () => {
      await dispatchPaymentStarted(adminClient, {
        userId: payment.user_id,
        reference: newRef,
        planId: plan.id,
        amountNgn: plan.amountNgn,
        method: "sponsor",
        isSponsor: true,
      });
    });

    return NextResponse.json({
      accessCode: psJson.data.access_code ?? null,
      authorizationUrl: psJson.data.authorization_url,
      reference: newRef,
    });
  } catch (err) {
    console.error("[payments/sponsor] POST error:", err);
    return NextResponse.json(
      { error: "Unable to process this payment right now." },
      { status: 500 }
    );
  }
}
