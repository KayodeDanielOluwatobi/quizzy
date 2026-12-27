import { after, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import {
  dispatchPaymentFailed,
  dispatchPaymentSucceeded,
} from "@/lib/events/dispatcher";
import {
  createPaymentAdminClient,
  fulfillVerifiedPaystackTransaction,
  getPaymentServerConfig,
  type PaystackTransactionData,
} from "@/lib/paystack";

export async function GET(req: Request) {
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

    const reference = new URL(req.url).searchParams.get("reference")?.trim() || "";
    if (!reference || reference.length > 100) {
      return NextResponse.json(
        { error: "Missing or invalid payment reference." },
        { status: 400 }
      );
    }

    const adminClient = createPaymentAdminClient(cfg.config);
    const { data: payment, error: fetchError } = await adminClient
      .from("payments")
      .select("id, user_id, reference, plan_id, amount_kobo, currency, status, granted_until")
      .eq("reference", reference)
      .maybeSingle();

    if (fetchError || !payment) {
      return NextResponse.json({ error: "Payment not found." }, { status: 404 });
    }

    if (payment.user_id !== userData.user.id) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    if (payment.status === "success") {
      return NextResponse.json({
        status: "success",
        reference: payment.reference,
        planId: payment.plan_id,
        grantedUntil: payment.granted_until,
      });
    }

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
      message?: string;
      data?: PaystackTransactionData;
    } | null;

    if (!psRes.ok || !psJson?.status || !psJson?.data) {
      return NextResponse.json(
        {
          status: "pending",
          reference,
          message: psJson?.message || "Payment is still being confirmed.",
        },
        { status: 202 }
      );
    }

    const tx = psJson.data;
    if (tx.status === "success") {
      const fulfilled = await fulfillVerifiedPaystackTransaction(adminClient, tx);
      if (fulfilled.applied) {
        const isSponsor = Boolean(
          tx.metadata &&
            typeof tx.metadata === "object" &&
            "sponsor_from" in tx.metadata &&
            tx.metadata.sponsor_from
        );
        after(async () => {
          await dispatchPaymentSucceeded(adminClient, {
            userId: fulfilled.userId,
            reference,
            planId: fulfilled.planId,
            amountNgn: Math.round(Number(payment.amount_kobo) / 100),
            grantedUntil: fulfilled.grantedUntil,
            channel: tx.channel ?? "paystack",
            isSponsor,
          });
        });
      }
      return NextResponse.json({
        status: "success",
        reference,
        planId: fulfilled.planId,
        grantedUntil: fulfilled.grantedUntil,
      });
    }

    if (tx.status === "failed" || tx.status === "abandoned" || tx.status === "reversed") {
      await adminClient
        .from("payments")
        .update({
          status: "failed",
          channel: tx.channel ?? null,
          provider_transaction_id: tx.id != null ? String(tx.id) : null,
          raw_metadata: {
            gateway_response: tx.gateway_response ?? null,
            paystack_status: tx.status,
          },
          updated_at: new Date().toISOString(),
        })
        .eq("id", payment.id)
        .eq("status", "pending");

      after(async () => {
        await dispatchPaymentFailed(adminClient, {
          userId: payment.user_id,
          reference,
          planId: payment.plan_id,
          amountNgn: Math.round(Number(payment.amount_kobo) / 100),
          reason: tx.gateway_response || `Payment ${tx.status}.`,
          channel: tx.channel ?? "paystack",
        });
      });

      return NextResponse.json({
        status: "failed",
        reference,
        message: tx.gateway_response || "Payment was not completed.",
      });
    }

    return NextResponse.json(
      {
        status: "pending",
        reference,
        message: "Payment is still processing. We will unlock your pass as soon as it confirms.",
      },
      { status: 202 }
    );
  } catch (err) {
    console.error("[payments/verify] error:", err);
    const msg = err instanceof Error ? err.message : "";
    if (msg.includes("PAYMENT_AMOUNT_MISMATCH")) {
      return NextResponse.json(
        { error: "Payment amount did not match the selected plan." },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: "Could not verify payment right now." },
      { status: 500 }
    );
  }
}
