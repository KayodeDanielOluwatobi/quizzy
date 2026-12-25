"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Cancel01Icon,
  BellIcon,
  Settings02Icon,
  Tick02Icon,
} from "@hugeicons/core-free-icons";
import { supabase } from "@/lib/supabase";
import { track } from "@/lib/telemetry";
import {
  getNotificationPermission,
  isNotificationsKillSwitchOff,
  requestPushSubscription,
  type NotificationPermissionState,
} from "@/lib/notifications";
import { triggerHaptic } from "@/lib/haptics";

export interface NotificationLogItem {
  id: string;
  type: string;
  title: string;
  body: string;
  deep_link: string | null;
  status: string;
  sent_at: string;
  opened_at: string | null;
}

interface NotificationCenterSheetProps {
  open: boolean;
  userId: string;
  pidginMode?: boolean;
  hapticsEnabled?: boolean;
  onUnreadChange?: (count: number) => void;
  onClose: () => void;
}

const PRE_PROMPT_DISMISSED_KEY = "sability_notif_preprompt_dismissed";

const TYPE_LABEL_MAP: Record<string, string> = {
  streak: "Streak",
  exam: "Exam",
  exams: "Exam",
  class: "Class",
  classes: "Class",
  assignment: "Assignment",
  assignments: "Assignment",
  weak_topic: "Study tip",
  announcement: "Update",
  marketing: "Update",
};

function formatRelativeTime(iso: string): string {
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return "";
  const diffSec = Math.max(0, Math.round((Date.now() - ts) / 1000));
  if (diffSec < 60) return "Just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return new Date(ts).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
  });
}

export function NotificationCenterSheet({
  open,
  userId,
  pidginMode = false,
  hapticsEnabled = true,
  onUnreadChange,
  onClose,
}: NotificationCenterSheetProps) {
  const router = useRouter();
  const [items, setItems] = useState<NotificationLogItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [permission, setPermission] = useState<NotificationPermissionState>(
    "default"
  );
  const [promptDismissed, setPromptDismissed] = useState(false);
  const [enabling, setEnabling] = useState(false);

  useEffect(() => {
    if (!open || typeof window === "undefined") return;
    let active = true;

    const raf = window.requestAnimationFrame(() => {
      if (!active) return;
      setPermission(getNotificationPermission());
      try {
        setPromptDismissed(
          localStorage.getItem(PRE_PROMPT_DISMISSED_KEY) === "1"
        );
      } catch {
        setPromptDismissed(false);
      }
      setLoading(true);
    });

    supabase
      .from("notification_log")
      .select("id, type, title, body, deep_link, status, sent_at, opened_at")
      .eq("user_id", userId)
      .order("sent_at", { ascending: false })
      .limit(40)
      .then(({ data }) => {
        if (!active) return;
        const list = (data || []) as NotificationLogItem[];
        setItems(list);
        const unread = list.filter((item) => !item.opened_at).length;
        onUnreadChange?.(unread);
        setLoading(false);
      });

    return () => {
      active = false;
      window.cancelAnimationFrame(raf);
    };
  }, [open, userId, onUnreadChange]);

  useEffect(() => {
    if (!open || typeof window === "undefined") return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  const unreadCount = items.filter((item) => !item.opened_at).length;

  const handleMarkAllRead = async () => {
    triggerHaptic("tap", hapticsEnabled);
    const unreadIds = items.filter((i) => !i.opened_at).map((i) => i.id);
    if (unreadIds.length === 0) return;

    const nowIso = new Date().toISOString();
    setItems((prev) =>
      prev.map((item) =>
        item.opened_at ? item : { ...item, opened_at: nowIso, status: "opened" }
      )
    );
    onUnreadChange?.(0);

    await supabase
      .from("notification_log")
      .update({ opened_at: nowIso, status: "opened" })
      .in("id", unreadIds);
  };

  const handleItemClick = async (item: NotificationLogItem) => {
    triggerHaptic("tap", hapticsEnabled);
    track("notification_opened", { type: item.type });

    if (!item.opened_at) {
      const nowIso = new Date().toISOString();
      setItems((prev) => {
        const next = prev.map((row) =>
          row.id === item.id
            ? { ...row, opened_at: nowIso, status: "opened" }
            : row
        );
        onUnreadChange?.(next.filter((row) => !row.opened_at).length);
        return next;
      });
      await supabase
        .from("notification_log")
        .update({ opened_at: nowIso, status: "opened" })
        .eq("id", item.id);
    }

    if (item.deep_link && item.deep_link.startsWith("/")) {
      onClose();
      router.push(item.deep_link);
    }
  };

  const handleEnablePush = async () => {
    triggerHaptic("tap", hapticsEnabled);
    setEnabling(true);
    const res = await requestPushSubscription(userId);
    setPermission(res.permission);
    setEnabling(false);
    if (res.permission === "granted") {
      setPromptDismissed(true);
      await Promise.all([
        supabase
          .from("notification_preferences")
          .upsert(
            {
              user_id: userId,
              enabled: true,
              updated_at: new Date().toISOString(),
            },
            { onConflict: "user_id" }
          ),
        supabase
          .from("profiles")
          .update({
            notifications_enabled: true,
            updated_at: new Date().toISOString(),
          })
          .eq("id", userId),
      ]);
    }
  };

  const dismissPrompt = () => {
    setPromptDismissed(true);
    try {
      localStorage.setItem(PRE_PROMPT_DISMISSED_KEY, "1");
    } catch {
      // Ignore storage errors
    }
  };

  if (typeof document === "undefined") return null;

  const showPrePrompt =
    !isNotificationsKillSwitchOff() &&
    permission === "default" &&
    !promptDismissed;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-[2px] sm:items-center sm:p-4"
        >
          <motion.div
            initial={{ y: "100%", opacity: 0.7 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: "100%", opacity: 0 }}
            transition={{ type: "spring", stiffness: 320, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Notifications"
            className="flex h-[min(560px,86dvh)] w-full max-w-md flex-col overflow-hidden rounded-t-[28px] border border-hairline bg-paper text-ink shadow-2xl sm:rounded-[28px]"
          >
            {/* Header */}
            <div className="shrink-0 border-b border-hairline px-5 pt-3 pb-3.5">
              <div className="mx-auto mb-3 h-1.5 w-11 rounded-full bg-ink/15 sm:hidden" />
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <h2 className="font-display text-lg font-extrabold text-ink">
                    Notifications
                  </h2>
                  {unreadCount > 0 && (
                    <span className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-extrabold text-on-accent tabular-nums">
                      {unreadCount}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1.5">
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={handleMarkAllRead}
                      className="inline-flex items-center gap-1 rounded-full bg-chip px-2.5 py-1.5 text-[11px] font-bold text-ink transition-colors hover:bg-ink/10"
                    >
                      <HugeiconsIcon icon={Tick02Icon} size={12} />
                      <span>Read all</span>
                    </button>
                  )}
                  <Link
                    href="/settings/notifications"
                    onClick={() => {
                      triggerHaptic("tap", hapticsEnabled);
                      onClose();
                    }}
                    aria-label="Notification preferences"
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-chip text-ink transition-colors hover:bg-ink/10"
                  >
                    <HugeiconsIcon icon={Settings02Icon} size={16} />
                  </Link>
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close notifications"
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-chip text-ink transition-colors hover:bg-ink/10"
                  >
                    <HugeiconsIcon icon={Cancel01Icon} size={16} />
                  </button>
                </div>
              </div>
            </div>

            {/* Content */}
            <div className="custom-scrollbar min-h-0 flex-1 space-y-2.5 overflow-y-auto px-4 py-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
              {showPrePrompt && (
                <div data-squircle className="rounded-[18px] border border-hairline bg-accent-tint/55 p-4">
                  <p className="text-sm font-extrabold text-ink">
                    {pidginMode
                      ? "Make we alert you before streak cut?"
                      : "Want gentle study reminders?"}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-muted-ink">
                    {pidginMode
                      ? "No spam at all, max 1 to 2 reminders per day for exam countdown and streak."
                      : "At most 1 to 2 reminders a day for streaks, exams, and classes. No spam."}
                  </p>
                  <div className="mt-3 flex items-center gap-2">
                    <button
                      type="button"
                      disabled={enabling}
                      onClick={handleEnablePush}
                      className="rounded-full bg-ink px-4 py-2 text-xs font-bold text-paper transition-opacity disabled:opacity-60"
                    >
                      {enabling ? "Turning on..." : "Turn on alerts"}
                    </button>
                    <button
                      type="button"
                      onClick={dismissPrompt}
                      className="rounded-full px-3 py-2 text-xs font-semibold text-muted-ink hover:text-ink"
                    >
                      Not now
                    </button>
                  </div>
                </div>
              )}

              {permission === "denied" && (
                <div data-squircle className="rounded-[16px] border border-hairline bg-surface-raised px-4 py-3 text-xs text-muted-ink">
                  Device alerts are turned off in your browser settings. Your
                  in-app inbox still keeps everything here.
                </div>
              )}

              {loading ? (
                <div className="space-y-2 py-2">
                  {[1, 2, 3].map((row) => (
                    <div
                      key={row}
                      className="h-16 animate-pulse rounded-[16px] bg-chip/60"
                    />
                  ))}
                </div>
              ) : items.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-chip text-muted-ink">
                    <HugeiconsIcon icon={BellIcon} size={22} />
                  </div>
                  <p className="mt-3 text-sm font-extrabold text-ink">
                    {pidginMode ? "Nothing dey here yet" : "You are all caught up"}
                  </p>
                  <p className="mt-1 max-w-[240px] text-xs leading-relaxed text-muted-ink">
                    {pidginMode
                      ? "Any streak nudge, exam alert, or update go land straight here."
                      : "Streak nudges, exam countdowns, and updates will appear here."}
                  </p>
                </div>
              ) : (
                items.map((item) => {
                  const isUnread = !item.opened_at;
                  const typeLabel = TYPE_LABEL_MAP[item.type] || "Update";
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleItemClick(item)}
                      data-squircle className={`flex w-full items-start gap-3 rounded-[16px] border px-4 py-3 text-left transition-colors ${
                        isUnread
                          ? "border-ink/15 bg-surface-raised"
                          : "border-hairline/70 bg-surface/60"
                      }`}
                    >
                      <span
                        className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                          isUnread ? "bg-accent" : "bg-transparent"
                        }`}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded-full bg-chip px-2 py-0.5 text-[10px] font-bold text-muted-ink">
                            {typeLabel}
                          </span>
                          <span className="shrink-0 text-[10px] font-medium text-muted-ink">
                            {formatRelativeTime(item.sent_at)}
                          </span>
                        </div>
                        <p className="mt-1.5 text-sm font-bold leading-snug text-ink">
                          {item.title}
                        </p>
                        <p className="mt-0.5 text-xs leading-relaxed text-muted-ink">
                          {item.body}
                        </p>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
