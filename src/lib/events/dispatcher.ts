import type { SupabaseClient } from "@supabase/supabase-js";
import { BILLING_PLANS, isBillingPlanId } from "@/lib/billing";
import { sendResendEmail } from "@/lib/email/resend";
import {
  devNewSignupEmail,
  devPaymentFailedEmail,
  devPaymentStartedEmail,
  devPaymentSucceededEmail,
  devSigninEmail,
  passExpiring3dStudentEmail,
  paymentFailedStudentEmail,
  paymentSucceededStudentEmail,
  welcomeStudentEmail,
} from "@/lib/email/templates";
import { sendPushToUser } from "@/lib/pushServer";

type DeliveryChannel = "email_user" | "push_user" | "email_dev" | "push_dev";

interface DeliveryOutcome {
  ok: boolean;
  skipped?: boolean;
  providerId?: string;
  error?: string;
}

const DEFAULT_SITE_URL = "https://quizzydann.vercel.app";
const DEFAULT_DEV_EMAIL = "dkayode61@gmail.com";
const SIGNUP_WINDOW_MS = 24 * 60 * 60 * 1000;
const SIGNIN_BUCKET_MS = 6 * 60 * 60 * 1000;
const ABANDONED_CHECKOUT_DELAY_MS = 35 * 60 * 1000;

let cachedDevUserEmail = "";
let cachedDevUserId: string | null = null;

function getSiteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim() || DEFAULT_SITE_URL;
  return raw.replace(/\/+$/, "");
}

function getDevEmail(): string {
  return process.env.DEV_ALERT_EMAIL?.trim() || DEFAULT_DEV_EMAIL;
}

function getPlanLabel(planId: string): string {
  return isBillingPlanId(planId) ? BILLING_PLANS[planId].label : planId;
}

function formatNaira(amountNgn: number): string {
  const safe = Number.isFinite(amountNgn) ? Math.round(amountNgn) : 0;
  return `₦${safe.toLocaleString("en-NG")}`;
}

function getLagosDayStartIso(now = new Date()): string {
  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Africa/Lagos",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(now);
    const yr = parts.find((p) => p.type === "year")?.value;
    const mo = parts.find((p) => p.type === "month")?.value;
    const dy = parts.find((p) => p.type === "day")?.value;
    if (yr && mo && dy) {
      // Africa/Lagos is UTC+1 year-round (no DST)
      return new Date(`${yr}-${mo}-${dy}T00:00:00+01:00`).toISOString();
    }
  } catch {
    // Fall back to UTC day start
  }
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  ).toISOString();
}

async function resolveDevUserId(
  adminClient: SupabaseClient
): Promise<string | null> {
  const fromEnv = process.env.DEV_ALERT_USER_ID?.trim();
  if (fromEnv) return fromEnv;

  const devEmail = getDevEmail().toLowerCase();
  if (cachedDevUserEmail === devEmail && cachedDevUserId) {
    return cachedDevUserId;
  }

  try {
    const { data, error } = await adminClient.rpc("get_user_id_by_email", {
      p_email: devEmail,
    });
    if (!error && typeof data === "string" && data.trim()) {
      cachedDevUserEmail = devEmail;
      cachedDevUserId = data.trim();
      return cachedDevUserId;
    }
  } catch {
    // Ignore lookup failure; push_dev will be skipped gracefully
  }
  return null;
}

interface UserSnapshot {
  name: string;
  email: string;
  track: string;
  school: string;
  state: string;
}

async function loadUserSnapshot(
  adminClient: SupabaseClient,
  userId: string
): Promise<UserSnapshot> {
  const [{ data: profile }, authLookup] = await Promise.all([
    adminClient
      .from("profiles")
      .select("preferred_name, google_name, study_track, school, state")
      .eq("id", userId)
      .maybeSingle(),
    adminClient.auth.admin.getUserById(userId).catch(() => ({ data: null })),
  ]);

  const email = authLookup?.data?.user?.email?.trim() || "";
  const rawName =
    (profile?.preferred_name as string | null)?.trim() ||
    (profile?.google_name as string | null)?.trim() ||
    email.split("@")[0] ||
    "Scholar";

  return {
    name: rawName,
    email,
    track: (profile?.study_track as string | null)?.trim() || "university",
    school: (profile?.school as string | null)?.trim() || "Not set",
    state: (profile?.state as string | null)?.trim() || "Not set",
  };
}

async function runIdempotentDelivery(
  adminClient: SupabaseClient,
  meta: {
    eventType: string;
    entityKey: string;
    channel: DeliveryChannel;
    recipient: string;
  },
  deliverFn: () => Promise<DeliveryOutcome>
): Promise<void> {
  const recipient = meta.recipient.trim() || "unknown";
  const { data: inserted, error: insErr } = await adminClient
    .from("notification_deliveries")
    .insert({
      event_type: meta.eventType,
      entity_key: meta.entityKey,
      channel: meta.channel,
      recipient,
      status: "pending",
    })
    .select("id")
    .maybeSingle();

  if (insErr) {
    // 23505 = unique violation => already processed/claimed
    if (insErr.code === "23505") return;
    console.error("[dispatcher] claim failed:", meta.eventType, meta.channel, insErr.message);
    return;
  }

  let outcome: DeliveryOutcome;
  try {
    outcome = await deliverFn();
  } catch (err) {
    outcome = {
      ok: false,
      error: err instanceof Error ? err.message : "Delivery threw",
    };
  }

  const nextStatus = outcome.ok
    ? "sent"
    : outcome.skipped
      ? "skipped"
      : "failed";

  if (inserted?.id) {
    await adminClient
      .from("notification_deliveries")
      .update({
        status: nextStatus,
        provider_id: outcome.providerId ?? null,
        error: outcome.error ? outcome.error.slice(0, 300) : null,
      })
      .eq("id", inserted.id);
  }
}

async function deliverEmail(
  adminClient: SupabaseClient,
  meta: {
    eventType: string;
    entityKey: string;
    channel: "email_user" | "email_dev";
    to: string;
    subject: string;
    html: string;
    text: string;
  }
): Promise<void> {
  if (!meta.to || !meta.to.includes("@")) return;
  await runIdempotentDelivery(
    adminClient,
    {
      eventType: meta.eventType,
      entityKey: meta.entityKey,
      channel: meta.channel,
      recipient: meta.to,
    },
    async () => {
      const res = await sendResendEmail({
        to: meta.to,
        subject: meta.subject,
        html: meta.html,
        text: meta.text,
        tags: [{ name: "event", value: meta.eventType.replace(/[^a-zA-Z0-9_-]/g, "_") }],
      });
      return {
        ok: res.ok,
        skipped: res.skipped,
        providerId: res.id,
        error: res.error,
      };
    }
  );
}

async function deliverPush(
  adminClient: SupabaseClient,
  meta: {
    eventType: string;
    entityKey: string;
    channel: "push_user" | "push_dev";
    userId: string | null;
    title: string;
    body: string;
    deepLink: string;
    type: string;
  }
): Promise<void> {
  if (!meta.userId) return;
  await runIdempotentDelivery(
    adminClient,
    {
      eventType: meta.eventType,
      entityKey: meta.entityKey,
      channel: meta.channel,
      recipient: meta.userId,
    },
    async () => {
      const res = await sendPushToUser(adminClient, meta.userId!, {
        title: meta.title,
        body: meta.body,
        deep_link: meta.deepLink,
        type: meta.type,
      });
      if (!res.configured) {
        return { ok: false, skipped: true, error: "Web Push VAPID not configured" };
      }
      if (res.sentDevices > 0) {
        return { ok: true, providerId: `${res.sentDevices}_devices` };
      }
      const err = res.transientErrors.get(meta.userId!);
      if (err) return { ok: false, error: err };
      return { ok: false, skipped: true, error: "No active push devices" };
    }
  );
}

export async function dispatchAuthEvent(
  adminClient: SupabaseClient,
  input: {
    userId: string;
    email: string;
    createdAt?: string | null;
    provider?: string | null;
  }
): Promise<void> {
  try {
    const email = input.email.trim();
    const provider = input.provider?.trim() || "oauth/email";
    const createdAtIso = input.createdAt || new Date().toISOString();
    const createdMs = Date.parse(createdAtIso);
    const isWithinSignupWindow =
      Number.isFinite(createdMs) && Date.now() - createdMs <= SIGNUP_WINDOW_MS;

    const devEmail = getDevEmail();
    const siteUrl = getSiteUrl();

    if (isWithinSignupWindow) {
      const signupKey = `signup:${input.userId}`;
      const { data: existingSignup } = await adminClient
        .from("notification_deliveries")
        .select("id")
        .eq("event_type", "auth.signup")
        .eq("entity_key", signupKey)
        .limit(1)
        .maybeSingle();

      if (!existingSignup) {
        const [snapshot, devUserId] = await Promise.all([
          loadUserSnapshot(adminClient, input.userId),
          resolveDevUserId(adminClient),
        ]);

        const welcome = welcomeStudentEmail({
          name: snapshot.name,
          appUrl: siteUrl,
        });
        const devMail = devNewSignupEmail({
          name: snapshot.name,
          email: email || snapshot.email,
          track: snapshot.track,
          school: snapshot.school,
          state: snapshot.state,
          provider,
          createdAt: createdAtIso,
        });

        await Promise.allSettled([
          deliverEmail(adminClient, {
            eventType: "auth.signup",
            entityKey: signupKey,
            channel: "email_user",
            to: email || snapshot.email,
            ...welcome,
          }),
          deliverPush(adminClient, {
            eventType: "auth.signup",
            entityKey: signupKey,
            channel: "push_user",
            userId: input.userId,
            title: "Welcome to Sability!",
            body: "Your study workspace is ready. Start your first quick drill today.",
            deepLink: "/",
            type: "general",
          }),
          deliverEmail(adminClient, {
            eventType: "auth.signup",
            entityKey: signupKey,
            channel: "email_dev",
            to: devEmail,
            ...devMail,
          }),
          deliverPush(adminClient, {
            eventType: "auth.signup",
            entityKey: signupKey,
            channel: "push_dev",
            userId: devUserId,
            title: `New signup: ${snapshot.name}`,
            body: `${snapshot.track} · ${email || snapshot.email}`,
            deepLink: "/",
            type: "dev_alert",
          }),
        ]);
        return;
      }
    }

    // Returning sign-in: rate-limited dev alert (skip developer's own sign-ins)
    if (email && email.toLowerCase() === devEmail.toLowerCase()) {
      return;
    }

    const bucket = Math.floor(Date.now() / SIGNIN_BUCKET_MS);
    const signinKey = `signin:${input.userId}:${bucket}`;
    const snapshot = await loadUserSnapshot(adminClient, input.userId);
    const devMail = devSigninEmail({
      name: snapshot.name,
      email: email || snapshot.email,
      track: snapshot.track,
      provider,
      signedInAt: new Date().toISOString(),
    });

    await deliverEmail(adminClient, {
      eventType: "auth.signin",
      entityKey: signinKey,
      channel: "email_dev",
      to: devEmail,
      ...devMail,
    });
  } catch (err) {
    console.error("[dispatcher] dispatchAuthEvent error:", err);
  }
}

export async function dispatchPaymentStarted(
  adminClient: SupabaseClient,
  input: {
    userId: string;
    reference: string;
    planId: string;
    amountNgn: number;
    method: "bank_transfer" | "card" | "sponsor";
    isSponsor?: boolean;
  }
): Promise<void> {
  try {
    const planLabel = getPlanLabel(input.planId);
    const isSponsor = Boolean(input.isSponsor);
    const entityKey = `payment:${input.reference}:started`;
    const devEmail = getDevEmail();

    const [snapshot, devUserId] = await Promise.all([
      loadUserSnapshot(adminClient, input.userId),
      resolveDevUserId(adminClient),
    ]);

    const devMail = devPaymentStartedEmail({
      name: snapshot.name,
      email: snapshot.email,
      planLabel,
      amountNgn: input.amountNgn,
      method: input.method,
      reference: input.reference,
      isSponsor,
    });

    const remindAtIso = new Date(
      Date.now() + ABANDONED_CHECKOUT_DELAY_MS
    ).toISOString();

    await Promise.allSettled([
      deliverEmail(adminClient, {
        eventType: "payment.started",
        entityKey,
        channel: "email_dev",
        to: devEmail,
        ...devMail,
      }),
      deliverPush(adminClient, {
        eventType: "payment.started",
        entityKey,
        channel: "push_dev",
        userId: devUserId,
        title: `Checkout started: ${formatNaira(input.amountNgn)}`,
        body: `${snapshot.name} (${planLabel}, ${input.method}${isSponsor ? ", sponsor" : ""})`,
        deepLink: "/subscription",
        type: "dev_alert",
      }),
      adminClient
        .from("scheduled_notifications")
        .insert({
          user_id: input.userId,
          type: "payment",
          dedupe_key: `checkout_abandoned:${input.reference}`,
          title: "Finish activating Sability Pro",
          body: `Your ${planLabel} (${formatNaira(input.amountNgn)}) checkout is waiting. Tap to complete anytime.`,
          deep_link: "/subscription",
          scheduled_for: remindAtIso,
          status: "pending",
          attempts: 0,
        })
        .then(({ error }) => {
          if (error && error.code !== "23505") {
            console.error("[dispatcher] abandoned reminder insert error:", error.message);
          }
        }),
    ]);
  } catch (err) {
    console.error("[dispatcher] dispatchPaymentStarted error:", err);
  }
}

export async function dispatchPaymentFailed(
  adminClient: SupabaseClient,
  input: {
    userId: string;
    reference: string;
    planId: string;
    amountNgn: number;
    reason?: string | null;
    channel?: string | null;
  }
): Promise<void> {
  try {
    const planLabel = getPlanLabel(input.planId);
    const reason = (input.reason || "Payment was not completed.").trim();
    const channel = (input.channel || "paystack").trim();
    const entityKey = `payment:${input.reference}:failed`;
    const devEmail = getDevEmail();
    const retryUrl = `${getSiteUrl()}/subscription`;

    const [snapshot, devUserId] = await Promise.all([
      loadUserSnapshot(adminClient, input.userId),
      resolveDevUserId(adminClient),
    ]);

    const studentMail = paymentFailedStudentEmail({
      name: snapshot.name,
      planLabel,
      amountNgn: input.amountNgn,
      reason,
      retryUrl,
    });
    const devMail = devPaymentFailedEmail({
      name: snapshot.name,
      email: snapshot.email,
      planLabel,
      amountNgn: input.amountNgn,
      reason,
      channel,
      reference: input.reference,
    });

    await Promise.allSettled([
      adminClient
        .from("scheduled_notifications")
        .update({ status: "cancelled", locked_at: null })
        .eq("dedupe_key", `checkout_abandoned:${input.reference}`)
        .eq("status", "pending"),
      deliverEmail(adminClient, {
        eventType: "payment.failed",
        entityKey,
        channel: "email_user",
        to: snapshot.email,
        ...studentMail,
      }),
      deliverPush(adminClient, {
        eventType: "payment.failed",
        entityKey,
        channel: "push_user",
        userId: input.userId,
        title: "Payment didn't go through",
        body: `Your ${planLabel} checkout did not finish. Tap to retry safely.`,
        deepLink: "/subscription",
        type: "payment",
      }),
      deliverEmail(adminClient, {
        eventType: "payment.failed",
        entityKey,
        channel: "email_dev",
        to: devEmail,
        ...devMail,
      }),
      deliverPush(adminClient, {
        eventType: "payment.failed",
        entityKey,
        channel: "push_dev",
        userId: devUserId,
        title: `Payment failed: ${formatNaira(input.amountNgn)}`,
        body: `${snapshot.name} · ${reason.slice(0, 80)}`,
        deepLink: "/subscription",
        type: "dev_alert",
      }),
    ]);
  } catch (err) {
    console.error("[dispatcher] dispatchPaymentFailed error:", err);
  }
}

export async function dispatchPaymentSucceeded(
  adminClient: SupabaseClient,
  input: {
    userId: string;
    reference: string;
    planId: string;
    amountNgn: number;
    grantedUntil: string | null;
    channel?: string | null;
    isSponsor?: boolean;
  }
): Promise<void> {
  try {
    const planLabel = getPlanLabel(input.planId);
    const channel = (input.channel || "paystack").trim();
    const isSponsor = Boolean(input.isSponsor);
    const entityKey = `payment:${input.reference}:succeeded`;
    const devEmail = getDevEmail();
    const appUrl = getSiteUrl();
    const dayStartIso = getLagosDayStartIso();

    const [snapshot, devUserId, todayPaymentsRes] = await Promise.all([
      loadUserSnapshot(adminClient, input.userId),
      resolveDevUserId(adminClient),
      adminClient
        .from("payments")
        .select("amount_kobo")
        .eq("status", "success")
        .gte("paid_at", dayStartIso),
    ]);

    const todayTotalNgn = Math.round(
      ((todayPaymentsRes.data || []) as Array<{ amount_kobo: number }>).reduce(
        (sum, row) => sum + Number(row.amount_kobo || 0),
        0
      ) / 100
    );

    const studentMail = paymentSucceededStudentEmail({
      name: snapshot.name,
      planLabel,
      amountNgn: input.amountNgn,
      grantedUntil: input.grantedUntil,
      reference: input.reference,
      isSponsor,
      appUrl,
    });
    const devMail = devPaymentSucceededEmail({
      name: snapshot.name,
      email: snapshot.email,
      planLabel,
      amountNgn: input.amountNgn,
      channel,
      reference: input.reference,
      isSponsor,
      todayTotalNgn,
    });

    await Promise.allSettled([
      adminClient
        .from("scheduled_notifications")
        .update({ status: "cancelled", locked_at: null })
        .eq("user_id", input.userId)
        .eq("type", "payment")
        .eq("status", "pending"),
      deliverEmail(adminClient, {
        eventType: "payment.succeeded",
        entityKey,
        channel: "email_user",
        to: snapshot.email,
        ...studentMail,
      }),
      deliverPush(adminClient, {
        eventType: "payment.succeeded",
        entityKey,
        channel: "push_user",
        userId: input.userId,
        title: isSponsor ? "Your sponsor unlocked Pro!" : "Sability Pro is active!",
        body: isSponsor
          ? `Someone just paid for your ${planLabel}. Jump back in and practice ad-free.`
          : `Your ${planLabel} is now live with ad-free practice and unlimited mocks.`,
        deepLink: "/",
        type: "payment",
      }),
      deliverEmail(adminClient, {
        eventType: "payment.succeeded",
        entityKey,
        channel: "email_dev",
        to: devEmail,
        ...devMail,
      }),
      deliverPush(adminClient, {
        eventType: "payment.succeeded",
        entityKey,
        channel: "push_dev",
        userId: devUserId,
        title: `Paid ${formatNaira(input.amountNgn)}!`,
        body: `${snapshot.name} · ${planLabel} (Today: ${formatNaira(todayTotalNgn)})`,
        deepLink: "/subscription",
        type: "dev_alert",
      }),
    ]);
  } catch (err) {
    console.error("[dispatcher] dispatchPaymentSucceeded error:", err);
  }
}

export async function dispatchPassExpiring3d(
  adminClient: SupabaseClient,
  input: {
    userId: string;
    email: string;
    name: string;
    planRenewsAt: string;
  }
): Promise<void> {
  try {
    const expiryDateKey = input.planRenewsAt.slice(0, 10);
    const entityKey = `pass_expiring:${input.userId}:${expiryDateKey}`;
    const renewUrl = `${getSiteUrl()}/subscription`;

    const mail = passExpiring3dStudentEmail({
      name: input.name,
      planRenewsAt: input.planRenewsAt,
      renewUrl,
    });

    await Promise.allSettled([
      deliverEmail(adminClient, {
        eventType: "pass.expiring_3d",
        entityKey,
        channel: "email_user",
        to: input.email,
        ...mail,
      }),
      deliverPush(adminClient, {
        eventType: "pass.expiring_3d",
        entityKey,
        channel: "push_user",
        userId: input.userId,
        title: "3 days left on your Pro pass",
        body: "No auto-debit will happen. Extend anytime to keep Pro unlocked.",
        deepLink: "/subscription",
        type: "payment",
      }),
    ]);
  } catch (err) {
    console.error("[dispatcher] dispatchPassExpiring3d error:", err);
  }
}
