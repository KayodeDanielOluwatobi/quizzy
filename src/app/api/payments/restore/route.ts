import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { isPremiumActive } from "@/lib/billing";
import {
  createPaymentAdminClient,
  fulfillVerifiedPaystackTransaction,
  getPaymentServerConfig,
  type PaystackTransactionData,
} from "@/lib/paystack";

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
      return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
    }

    const authClient = createClient(
      cfg.config.supabaseUrl,
      cfg.config.supabaseAnonKey
    );
    const { data: userData, error: userError } = await authClient.auth.getUser(token);
    if (userError || !userData?.user) {
      return NextResponse.json({ error: "Session expired." }, { status: 401 });
    }

    const userId = userData.user.id;
    const adminClient = createPaymentAdminClient(cfg.config);
    const sevenDaysAgoIso = new Date(
      Date.now() - 7 * 24 * 60 * 60 * 1000
    ).toISOString();

    const { data: pendingRows } = await adminClient
      .from("payments")
      .select("id, reference, status")
      .eq("user_id", userId)
      .eq("status", "pending")
      .gte("created_at", sevenDaysAgoIso)
      .order("created_at", { ascending: false })
      .limit(5);

    for (const row of pendingRows || []) {
      const psRes = await fetch(
        `https://api.paystack.co/transaction/verify/${encodeURIComponent(row.reference)}`,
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

      if (!psRes.ok || !psJson?.status || !psJson?.data) continue;

      const tx = psJson.data;
      if (tx.status === "success") {
        const fulfilled = await fulfillVerifiedPaystackTransaction(
          adminClient,
          tx
        );
        return NextResponse.json({
          restored: true,
          planId: fulfilled.planId,
          grantedUntil: fulfilled.grantedUntil,
        });
      }

      if (
        tx.status === "failed" ||
        tx.status === "abandoned" ||
        tx.status === "reversed"
      ) {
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
          .eq("id", row.id)
          .eq("status", "pending");
      }
    }

    const { data: prof } = await adminClient
      .from("profiles")
      .select("plan, plan_renews_at")
      .eq("id", userId)
      .maybeSingle();

    return NextResponse.json({
      restored: false,
      active: isPremiumActive(prof),
      grantedUntil: prof?.plan_renews_at ?? null,
    });
  } catch (err) {
    console.error("[payments/restore] error:", err);
    return NextResponse.json(
      { error: "Could not check pending payments right now." },
      { status: 500 }
    );
  }
}
