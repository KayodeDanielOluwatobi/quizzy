"use client";

import { supabase } from "@/lib/supabase";

export type NotificationPermissionState =
  | "granted"
  | "denied"
  | "default"
  | "unsupported";

export function isNotificationsKillSwitchOff(): boolean {
  return process.env.NEXT_PUBLIC_NOTIFICATIONS_ENABLED === "false";
}

export function getNotificationPermission(): NotificationPermissionState {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }
  const p = Notification.permission;
  if (p === "granted" || p === "denied" || p === "default") return p;
  return "unsupported";
}

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(new ArrayBuffer(rawData.length));
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function detectDevicePlatform(): "web" | "pwa" | "android" | "ios" {
  if (typeof window === "undefined") return "web";
  const cap = (
    window as unknown as {
      Capacitor?: {
        isNativePlatform?: () => boolean;
        getPlatform?: () => string;
      };
    }
  ).Capacitor;
  if (cap?.isNativePlatform?.()) {
    const p = cap.getPlatform?.();
    if (p === "android") return "android";
    if (p === "ios") return "ios";
  }
  const isPwa =
    window.matchMedia?.("(display-mode: standalone)").matches ||
    window.matchMedia?.("(display-mode: fullscreen)").matches ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone ===
      true;
  return isPwa ? "pwa" : "web";
}

export interface RequestPushResult {
  permission: NotificationPermissionState;
  subscribed: boolean;
  reason?: string;
}

async function ensureServiceWorkerReady(
  timeoutMs = 6000
): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
    return null;
  }
  try {
    const existing = await navigator.serviceWorker.getRegistration();
    if (!existing) {
      await navigator.serviceWorker.register("/sw.js");
    }
    const registration = await Promise.race([
      navigator.serviceWorker.ready,
      new Promise<null>((resolve) => setTimeout(() => resolve(null), timeoutMs)),
    ]);
    return registration;
  } catch {
    return null;
  }
}

export async function hasBrowserPushSubscription(): Promise<boolean> {
  if (
    typeof window === "undefined" ||
    !("serviceWorker" in navigator) ||
    !("PushManager" in window)
  ) {
    return false;
  }
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    if (!reg) return false;
    const sub = await reg.pushManager.getSubscription();
    return Boolean(sub);
  } catch {
    return false;
  }
}

export async function requestPushSubscription(
  userId?: string | null
): Promise<RequestPushResult> {
  if (isNotificationsKillSwitchOff()) {
    return {
      permission: getNotificationPermission(),
      subscribed: false,
      reason: "Notifications are temporarily paused.",
    };
  }

  if (typeof window === "undefined" || !("Notification" in window)) {
    return {
      permission: "unsupported",
      subscribed: false,
      reason: "This browser does not support push notifications.",
    };
  }

  let permission: NotificationPermission = Notification.permission;
  if (permission === "default") {
    try {
      permission = await Notification.requestPermission();
    } catch {
      return {
        permission: "denied",
        subscribed: false,
        reason: "Could not request notification permission.",
      };
    }
  }

  if (permission !== "granted") {
    return {
      permission: permission === "denied" ? "denied" : "default",
      subscribed: false,
      reason:
        permission === "denied"
          ? "Notifications are blocked in your browser or device settings."
          : "Permission was not granted.",
    };
  }

  // Native Capacitor seam: when @capacitor/push-notifications and @capacitor/local-notifications
  // are installed for the Android/iOS build, register native FCM/APNs tokens here.
  const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim();
  if (!vapidKey || !("serviceWorker" in navigator) || !("PushManager" in window)) {
    return {
      permission: "granted",
      subscribed: false,
      reason: vapidKey
        ? undefined
        : "Browser permission granted. Server push keys can be added later.",
    };
  }

  try {
    const registration = await ensureServiceWorkerReady();
    if (!registration) {
      return {
        permission: "granted",
        subscribed: false,
        reason: "Service worker is still getting ready. Try again in a moment.",
      };
    }
    const existing = await registration.pushManager.getSubscription();
    const subscription =
      existing ||
      (await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidKey),
      }));

    if (userId) {
      const nowIso = new Date().toISOString();
      await supabase.from("device_tokens").upsert(
        {
          user_id: userId,
          platform: detectDevicePlatform(),
          token: JSON.stringify(subscription.toJSON()),
          is_active: true,
          last_error: null,
          last_seen_at: nowIso,
          updated_at: nowIso,
        },
        { onConflict: "user_id,token" }
      );
    }

    return { permission: "granted", subscribed: true };
  } catch {
    return {
      permission: "granted",
      subscribed: false,
      reason: "Permission granted, but push subscription could not be saved.",
    };
  }
}
