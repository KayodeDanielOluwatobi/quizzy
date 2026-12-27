import {
  sendNotification,
  setVapidDetails,
  type PushSubscription,
} from "web-push";
import type { SupabaseClient } from "@supabase/supabase-js";

export interface WebPushPayload {
  title: string;
  body: string;
  deep_link?: string;
  type?: string;
}

interface DeviceTokenRow {
  id: string;
  user_id: string;
  platform: string;
  token: string;
}

let vapidConfiguredFor = "";

function getVapidConfig() {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim() || "";
  const privateKey = process.env.VAPID_PRIVATE_KEY?.trim() || "";
  const subject =
    process.env.VAPID_SUBJECT?.trim() || "mailto:dkayode61@gmail.com";
  return { publicKey, privateKey, subject };
}

export function isWebPushConfigured(): boolean {
  const { publicKey, privateKey } = getVapidConfig();
  return Boolean(publicKey && privateKey);
}

function ensureVapidConfigured(): boolean {
  const { publicKey, privateKey, subject } = getVapidConfig();
  if (!publicKey || !privateKey) return false;
  const sig = `${publicKey}:${privateKey}:${subject}`;
  if (vapidConfiguredFor !== sig) {
    setVapidDetails(subject, publicKey, privateKey);
    vapidConfiguredFor = sig;
  }
  return true;
}

function parseWebPushSubscription(rawToken: string): PushSubscription | null {
  try {
    const parsed = JSON.parse(rawToken) as Partial<PushSubscription>;
    if (
      parsed &&
      typeof parsed.endpoint === "string" &&
      parsed.endpoint.startsWith("http") &&
      parsed.keys &&
      typeof parsed.keys.p256dh === "string" &&
      typeof parsed.keys.auth === "string"
    ) {
      return {
        endpoint: parsed.endpoint,
        keys: {
          p256dh: parsed.keys.p256dh,
          auth: parsed.keys.auth,
        },
      };
    }
    return null;
  } catch {
    return null;
  }
}

export interface SendPushSummary {
  configured: boolean;
  attemptedDevices: number;
  sentDevices: number;
  prunedDevices: number;
  transientErrors: Map<string, string>;
}

export async function sendPushToUsers(
  adminClient: SupabaseClient,
  userIds: string[],
  payload: WebPushPayload
): Promise<SendPushSummary> {
  const transientErrors = new Map<string, string>();
  if (!ensureVapidConfigured() || userIds.length === 0) {
    return {
      configured: isWebPushConfigured(),
      attemptedDevices: 0,
      sentDevices: 0,
      prunedDevices: 0,
      transientErrors,
    };
  }

  const { data: tokens } = await adminClient
    .from("device_tokens")
    .select("id, user_id, platform, token")
    .in("user_id", userIds)
    .eq("is_active", true);

  const rows = (tokens || []) as DeviceTokenRow[];
  if (rows.length === 0) {
    return {
      configured: true,
      attemptedDevices: 0,
      sentDevices: 0,
      prunedDevices: 0,
      transientErrors,
    };
  }

  const bodyJson = JSON.stringify({
    title: payload.title,
    body: payload.body,
    deep_link:
      typeof payload.deep_link === "string" && payload.deep_link.startsWith("/")
        ? payload.deep_link
        : "/",
    type: payload.type || "general",
  });

  const nowIso = new Date().toISOString();
  let attemptedDevices = 0;
  let sentDevices = 0;
  let prunedDevices = 0;

  await Promise.allSettled(
    rows.map(async (row) => {
      const sub = parseWebPushSubscription(row.token);
      if (!sub) return;
      attemptedDevices += 1;

      try {
        await sendNotification(sub, bodyJson, { TTL: 43200 });
        sentDevices += 1;
        await adminClient
          .from("device_tokens")
          .update({
            last_seen_at: nowIso,
            last_error: null,
            updated_at: nowIso,
          })
          .eq("id", row.id);
      } catch (err) {
        const pushErr = err as { statusCode?: number; message?: string };
        const statusCode = Number(pushErr?.statusCode || 0);
        const msg = String(pushErr?.message || `HTTP ${statusCode || "error"}`).slice(
          0,
          240
        );

        if (statusCode === 404 || statusCode === 410) {
          prunedDevices += 1;
          await adminClient
            .from("device_tokens")
            .update({
              is_active: false,
              last_error: `Subscription expired (${statusCode})`,
              updated_at: nowIso,
            })
            .eq("id", row.id);
          return;
        }

        if (statusCode === 429 || statusCode >= 500 || statusCode === 0) {
          transientErrors.set(row.user_id, msg);
        }

        await adminClient
          .from("device_tokens")
          .update({
            last_error: msg,
            updated_at: nowIso,
          })
          .eq("id", row.id);
      }
    })
  );

  return {
    configured: true,
    attemptedDevices,
    sentDevices,
    prunedDevices,
    transientErrors,
  };
}

export async function sendPushToUser(
  adminClient: SupabaseClient,
  userId: string,
  payload: WebPushPayload
): Promise<SendPushSummary> {
  return sendPushToUsers(adminClient, [userId], payload);
}
