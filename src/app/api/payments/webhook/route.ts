import { NextResponse } from "next/server";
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

    if (payload.event !== "charge.success" || !payload.data?.reference) {
      return NextResponse.json({ ok: true, ignored: true });
    }

    const adminClient = createPaymentAdminClient(cfg.config);
    await fulfillVerifiedPaystackTransaction(adminClient, payload.data);

    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    console.error("[payments/webhook] error:", msg);
    if (msg.includes("PAYMENT_NOT_FOUND") || msg.includes("PAYMENT_AMOUNT_MISMATCH")) {
      return NextResponse.json({ ok: false, error: msg }, { status: 200 });
    }
    return NextResponse.json({ error: "Webhook processing failed." }, { status: 500 });
  }
}
