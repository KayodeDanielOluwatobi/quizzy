import { after, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import {
  BILLING_PLANS,
  isBillingPlanId,
  type BankTransferSession,
} from "@/lib/billing";
import { dispatchPaymentStarted } from "@/lib/events/dispatcher";
import {
  createPaymentAdminClient,
  generatePaymentReference,
  getPaymentServerConfig,
} from "@/lib/paystack";

const TRANSFER_TTL_MS = 30 * 60 * 1000;
const LOOKBACK_MS = 45 * 60 * 1000;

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

export async function GET(req: Request) {
  try {
    const cfg = getPaymentServerConfig();
    if (!cfg.ok) {
      return NextResponse.json({ activeTransfer: null }, { status: 200 });
    }

    const authHeader = req.headers.get("authorization") || "";
    const token = authHeader.startsWith("Bearer ")
      ? authHeader.slice(7).trim()
      : "";
    if (!token) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const authClient = createClient(
      cfg.config.supabaseUrl,
      cfg.config.supabaseAnonKey
    );
    const { data: userData, error: userError } = await authClient.auth.getUser(token);
    if (userError || !userData?.user) {
      return NextResponse.json({ error: "Session expired." }, { status: 401 });
    }

    const adminClient = createPaymentAdminClient(cfg.config);
    const sinceIso = new Date(Date.now() - LOOKBACK_MS).toISOString();

    const { data: rows } = await adminClient
      .from("payments")
      .select("raw_metadata")
      .eq("user_id", userData.user.id)
      .eq("status", "pending")
      .eq("channel", "bank_transfer")
      .gte("created_at", sinceIso)
      .order("created_at", { ascending: false })
      .limit(3);

    for (const row of rows || []) {
      const found = extractActiveTransfer(row.raw_metadata, 60_000);
      if (found) {
        return NextResponse.json({ activeTransfer: found });
      }
    }

    return NextResponse.json({ activeTransfer: null });
  } catch (err) {
    console.error("[payments/bank-transfer] GET error:", err);
    return NextResponse.json({ activeTransfer: null });
  }
}

export async function POST(req: Request) {
  try {
    const cfg = getPaymentServerConfig();
    if (!cfg.ok) {
      return NextResponse.json(
        {
          error: `Payments are not configured yet. Missing server env: ${cfg.missing.join(", ")}.`,
          code: "PAYMENT_NOT_CONFIGURED",
        },
        { status: 503 }
      );
    }

    const authHeader = req.headers.get("authorization") || "";
    const token = authHeader.startsWith("Bearer ")
      ? authHeader.slice(7).trim()
      : "";
    if (!token) {
      return NextResponse.json(
        { error: "Please sign in to continue." },
        { status: 401 }
      );
    }

    const authClient = createClient(
      cfg.config.supabaseUrl,
      cfg.config.supabaseAnonKey
    );
    const { data: userData, error: userError } = await authClient.auth.getUser(token);
    if (userError || !userData?.user) {
      return NextResponse.json(
        { error: "Your session expired. Please sign in again." },
        { status: 401 }
      );
    }

    const user = userData.user;
    if (!user.email) {
      return NextResponse.json(
        { error: "An email address is required on your account for checkout." },
        { status: 400 }
      );
    }

    const body = (await req.json().catch(() => ({}))) as {
      planId?: unknown;
      forceNew?: unknown;
    };
    if (!isBillingPlanId(body.planId)) {
      return NextResponse.json(
        { error: "Invalid plan selected." },
        { status: 400 }
      );
    }

    const plan = BILLING_PLANS[body.planId];
    const forceNew = body.forceNew === true;
    const adminClient = createPaymentAdminClient(cfg.config);

    if (!forceNew) {
      const sinceIso = new Date(Date.now() - LOOKBACK_MS).toISOString();
      const { data: existingRows } = await adminClient
        .from("payments")
        .select("raw_metadata")
        .eq("user_id", user.id)
        .eq("status", "pending")
        .eq("channel", "bank_transfer")
        .eq("plan_id", plan.id)
        .gte("created_at", sinceIso)
        .order("created_at", { ascending: false })
        .limit(3);

      for (const row of existingRows || []) {
        const existing = extractActiveTransfer(row.raw_metadata, 120_000);
        if (existing) {
          return NextResponse.json({ transfer: existing, reused: true });
        }
      }
    }

    const reference = generatePaymentReference();
    const startedAt = new Date().toISOString();
    const expiresAt = new Date(Date.now() + TRANSFER_TTL_MS).toISOString();

    const { error: insertError } = await adminClient.from("payments").insert({
      user_id: user.id,
      reference,
      provider: "paystack",
      plan_id: plan.id,
      amount_kobo: plan.amountKobo,
      currency: "NGN",
      duration_days: plan.durationDays,
      status: "pending",
      channel: "bank_transfer",
    });

    if (insertError) {
      console.error("[payments/bank-transfer] insert error:", insertError);
      return NextResponse.json(
        { error: "Could not start bank transfer. Please try again." },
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
        email: user.email,
        amount: plan.amountKobo,
        currency: "NGN",
        reference,
        bank_transfer: {
          account_expires_at: expiresAt,
        },
        metadata: {
          user_id: user.id,
          plan_id: plan.id,
          duration_days: plan.durationDays,
        },
      }),
    });

    const psJson = (await psRes.json().catch(() => null)) as {
      status?: boolean;
      message?: string;
      data?: {
        reference?: string;
        status?: string;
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
          raw_metadata: { charge_error: psJson?.message || `HTTP ${psRes.status}` },
          updated_at: new Date().toISOString(),
        })
        .eq("reference", reference);

      return NextResponse.json(
        {
          error:
            psJson?.message ||
            "Could not generate a transfer account right now. Try card or USSD instead.",
        },
        { status: 502 }
      );
    }

    const transfer: BankTransferSession = {
      reference,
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
      .eq("reference", reference);

    after(async () => {
      await dispatchPaymentStarted(adminClient, {
        userId: user.id,
        reference,
        planId: plan.id,
        amountNgn: plan.amountNgn,
        method: "bank_transfer",
        isSponsor: false,
      });
    });

    return NextResponse.json({ transfer, reused: false });
  } catch (err) {
    console.error("[payments/bank-transfer] POST error:", err);
    return NextResponse.json(
      { error: "Unable to generate a transfer account right now." },
      { status: 500 }
    );
  }
}
