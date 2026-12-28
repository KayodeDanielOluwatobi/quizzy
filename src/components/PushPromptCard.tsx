"use client";

import { useEffect, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { BellIcon } from "@hugeicons/core-free-icons";
import { supabase } from "@/lib/supabase";
import { triggerHaptic } from "@/lib/haptics";
import {
  hasBrowserPushSubscription,
  isNotificationsKillSwitchOff,
  requestPushSubscription,
} from "@/lib/notifications";

interface PushPromptCardProps {
  userId?: string | null;
  hapticsEnabled?: boolean;
}

const SNOOZE_KEY = "sability_push_prompt_snooze_until";
const SNOOZE_MS = 7 * 24 * 60 * 60 * 1000;

type PromptMode = "hidden" | "prompt" | "ios_tip" | "done" | "note";

function isSnoozed(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const raw = localStorage.getItem(SNOOZE_KEY);
    if (!raw) return false;
    const until = Number(raw);
    return Number.isFinite(until) && Date.now() < until;
  } catch {
    return false;
  }
}

function snoozeSevenDays(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(SNOOZE_KEY, String(Date.now() + SNOOZE_MS));
  } catch {
    // Ignore storage errors
  }
}

function detectIosNonStandalone(): boolean {
  if (typeof window === "undefined" || typeof navigator === "undefined") {
    return false;
  }
  const ua = navigator.userAgent || "";
  const isIos =
    /iPad|iPhone|iPod/i.test(ua) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  if (!isIos) return false;
  const isStandalone =
    window.matchMedia?.("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return !isStandalone;
}

export function PushPromptCard({
  userId,
  hapticsEnabled = true,
}: PushPromptCardProps) {
  const [mode, setMode] = useState<PromptMode>("hidden");
  const [busy, setBusy] = useState(false);
  const [noteText, setNoteText] = useState("");

  useEffect(() => {
    if (!userId || isNotificationsKillSwitchOff() || isSnoozed()) return;
    let cancelled = false;

    const checkEligibility = async () => {
      if (detectIosNonStandalone()) {
        if (!cancelled) setMode("ios_tip");
        return;
      }
      if (typeof window === "undefined" || !("Notification" in window)) return;
      if (Notification.permission !== "default") return;
      const alreadySubscribed = await hasBrowserPushSubscription();
      if (!cancelled && !alreadySubscribed) {
        setMode("prompt");
      }
    };

    void checkEligibility();
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const handleDismiss = () => {
    triggerHaptic("tap", hapticsEnabled);
    snoozeSevenDays();
    setMode("hidden");
  };

  const handleTurnOn = async () => {
    if (busy || !userId) return;
    triggerHaptic("tap", hapticsEnabled);
    setBusy(true);
    try {
      const res = await requestPushSubscription(userId);
      if (res.permission === "granted") {
        await supabase
          .from("notification_preferences")
          .upsert(
            {
              user_id: userId,
              enabled: true,
              updated_at: new Date().toISOString(),
            },
            { onConflict: "user_id" }
          )
          .then(
            () => undefined,
            () => undefined
          );
        setMode("done");
        window.setTimeout(() => setMode("hidden"), 2000);
      } else {
        snoozeSevenDays();
        setNoteText(
          res.reason || "You can turn on notifications anytime in Settings."
        );
        setMode("note");
        window.setTimeout(() => setMode("hidden"), 3000);
      }
    } finally {
      setBusy(false);
    }
  };

  if (mode === "hidden") return null;

  return (
    <section
      aria-label="Notification prompt"
      className="rounded-[20px] border border-hairline bg-surface-raised p-3.5 shadow-xs"
    >
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent-tint text-accent">
          <HugeiconsIcon icon={BellIcon} size={19} strokeWidth={2.2} />
        </div>

        <div className="min-w-0 flex-1">
          {mode === "done" ? (
            <>
              <p className="font-display text-sm font-extrabold text-ink">
                You&apos;re all set!
              </p>
              <p className="mt-0.5 text-xs text-muted-ink">
                Notifications are turned on for this device.
              </p>
            </>
          ) : mode === "note" ? (
            <>
              <p className="font-display text-sm font-extrabold text-ink">
                No worries
              </p>
              <p className="mt-0.5 text-xs text-muted-ink">{noteText}</p>
            </>
          ) : mode === "ios_tip" ? (
            <>
              <p className="font-display text-sm font-extrabold text-ink">
                Turn on Sability notifications
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-ink">
                Tap <strong className="text-ink">Share</strong> then{" "}
                <strong className="text-ink">Add to Home Screen</strong> to get
                streak &amp; new course alerts.
              </p>
              <button
                type="button"
                onClick={handleDismiss}
                className="mt-2.5 rounded-full bg-chip px-3.5 py-1.5 text-xs font-bold text-ink transition-transform active:scale-95"
              >
                Got it
              </button>
            </>
          ) : (
            <>
              <p className="font-display text-sm font-extrabold text-ink">
                Stay in the loop
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-ink">
                Get streak reminders, new past questions &amp; live arena alerts.
              </p>
              <div className="mt-2.5 flex items-center gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleTurnOn()}
                  className="accent-transition rounded-full bg-accent px-4 py-1.5 text-xs font-extrabold text-on-accent transition-transform active:scale-95 disabled:opacity-60"
                >
                  {busy ? "Turning on..." : "Turn on"}
                </button>
                <button
                  type="button"
                  onClick={handleDismiss}
                  className="rounded-full bg-chip px-3.5 py-1.5 text-xs font-bold text-muted-ink transition-colors hover:text-ink active:scale-95"
                >
                  Later
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
