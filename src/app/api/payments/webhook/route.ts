import { after, NextResponse } from "next/server";
import {
  dispatchPaymentFailed,
  dispatchPaymentSucceeded,
} from "@/lib/events/dispatcher";
import {
  createPaymentAdminClient,
  fulfillVerifiedPaystackTransaction,
  getPaymentServerConfig,
  verifyPaystackSignature,
  type PaystackTransactionData,
} from "@/lib/paystack";

export async function POST(req: Request) {
  try {
    const cfg = getPaymentServerConfig();
    if (!cfg.ok) {
      return NextResponse.json(
        { error: "Webhook not configured." },
        { status: 503 }
      );
    }

    const rawBody = await req.text();
    const signature = req.headers.get("x-paystack-signature");

    if (!verifyPaystackSignature(rawBody, signature, cfg.config.paystackSecretKey)) {
      return NextResponse.json({ error: "Invalid signature." }, { status: 401 });
    }

    const payload = JSON.parse(rawBody) as {
      event?: string;
      data?: PaystackTransactionData;
    };

    const reference = payload.data?.reference?.trim() || "";
    if (!reference) {
      return NextResponse.json({ ok: true, ignored: true });
    }

    const adminClient = createPaymentAdminClient(cfg.config);

    if (payload.event === "charge.success" && payload.data) {
      const fulfilled = await fulfillVerifiedPaystackTransaction(
        adminClient,
        payload.data
      );
      if (fulfilled.applied) {
        const isSponsor = Boolean(
          payload.data.metadata &&
            typeof payload.data.metadata === "object" &&
            "sponsor_from" in payload.data.metadata &&
            payload.data.metadata.sponsor_from
        );
        const amountNgn = Math.round(Number(payload.data.amount || 0) / 100);
        after(async () => {
          await dispatchPaymentSucceeded(adminClient, {
            userId: fulfilled.userId,
            reference,
            planId: fulfilled.planId,
            amountNgn,
            grantedUntil: fulfilled.grantedUntil,
            channel: payload.data?.channel ?? "paystack",
            isSponsor,
          });
        });
      }
      return NextResponse.json({ ok: true });
    }

    if (payload.event === "charge.failed" && payload.data) {
      const { data: paymentRow } = await adminClient
        .from("payments")
        .select("id, user_id, plan_id, amount_kobo, status")
        .eq("reference", reference)
        .maybeSingle();

      if (paymentRow && paymentRow.status !== "success") {
        await adminClient
          .from("payments")
          .update({
            status: "failed",
            channel: payload.data.channel ?? null,
            provider_transaction_id:
              payload.data.id != null ? String(payload.data.id) : null,
            raw_metadata: {
              gateway_response: payload.data.gateway_response ?? null,
              paystack_status: payload.data.status ?? "failed",
            },
            updated_at: new Date().toISOString(),
          })
          .eq("id", paymentRow.id)
          .eq("status", "pending");

        after(async () => {
          await dispatchPaymentFailed(adminClient, {
            userId: String(paymentRow.user_id),
            reference,
            planId: String(paymentRow.plan_id),
            amountNgn: Math.round(Number(paymentRow.amount_kobo) / 100),
            reason: payload.data?.gateway_response || "Charge failed.",
            channel: payload.data?.channel ?? "paystack",
          });
        });
      }
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ ok: true, ignored: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    console.error("[payments/webhook] error:", msg);
    if (msg.includes("PAYMENT_NOT_FOUND") || msg.includes("PAYMENT_AMOUNT_MISMATCH")) {
      return NextResponse.json({ ok: false, error: msg }, { status: 200 });
    }
    return NextResponse.json({ error: "Webhook processing failed." }, { status: 500 });
  }
}
