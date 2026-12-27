import { after, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { BILLING_PLANS, isBillingPlanId } from "@/lib/billing";
import { dispatchPaymentStarted } from "@/lib/events/dispatcher";
import {
  createPaymentAdminClient,
  generatePaymentReference,
  getPaymentServerConfig,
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
      return NextResponse.json({ error: "Please sign in to continue." }, { status: 401 });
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

    const body = (await req.json().catch(() => ({}))) as { planId?: unknown };
    if (!isBillingPlanId(body.planId)) {
      return NextResponse.json(
        { error: "Invalid plan selected." },
        { status: 400 }
      );
    }

    const plan = BILLING_PLANS[body.planId];
    const reference = generatePaymentReference();
    const adminClient = createPaymentAdminClient(cfg.config);

    const { error: insertError } = await adminClient.from("payments").insert({
      user_id: user.id,
      reference,
      provider: "paystack",
      plan_id: plan.id,
      amount_kobo: plan.amountKobo,
      currency: "NGN",
      duration_days: plan.durationDays,
      status: "pending",
    });

    if (insertError) {
      console.error("[payments/initialize] insert error:", insertError);
      return NextResponse.json(
        { error: "Could not start checkout. Please try again." },
        { status: 500 }
      );
    }

    const origin =
      req.headers.get("origin")?.trim() ||
      process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
      new URL(req.url).origin;
    const callbackUrl = `${origin}/subscription`;

    const psRes = await fetch("https://api.paystack.co/transaction/initialize", {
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
        callback_url: callbackUrl,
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
      data?: { authorization_url?: string; access_code?: string; reference?: string };
    } | null;

    if (!psRes.ok || !psJson?.status || !psJson?.data?.authorization_url) {
      await adminClient
        .from("payments")
        .update({
          status: "failed",
          raw_metadata: { init_error: psJson?.message || `HTTP ${psRes.status}` },
          updated_at: new Date().toISOString(),
        })
        .eq("reference", reference);

      return NextResponse.json(
        { error: psJson?.message || "Paystack could not initialize checkout." },
        { status: 502 }
      );
    }

    after(async () => {
      await dispatchPaymentStarted(adminClient, {
        userId: user.id,
        reference,
        planId: plan.id,
        amountNgn: plan.amountNgn,
        method: "card",
        isSponsor: false,
      });
    });

    return NextResponse.json({
      authorizationUrl: psJson.data.authorization_url,
      accessCode: psJson.data.access_code ?? null,
      reference,
      planId: plan.id,
      amountKobo: plan.amountKobo,
    });
  } catch (err) {
    console.error("[payments/initialize] unexpected error:", err);
    return NextResponse.json(
      { error: "Unable to initialize payment right now." },
      { status: 500 }
    );
  }
}
