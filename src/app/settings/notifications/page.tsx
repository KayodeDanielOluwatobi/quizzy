"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { HugeiconsIcon } from "@hugeicons/react";
import { Loading03Icon } from "@hugeicons/core-free-icons";
import { useAuth } from "@/components/AuthProvider";
import { LegalBackButton } from "@/components/LegalBackButton";
import { supabase } from "@/lib/supabase";
import {
  getNotificationPermission,
  hasBrowserPushSubscription,
  isNotificationsKillSwitchOff,
  requestPushSubscription,
  type NotificationPermissionState,
} from "@/lib/notifications";
import { triggerHaptic } from "@/lib/haptics";

interface PrefState {
  enabled: boolean;
  classes_enabled: boolean;
  assignments_enabled: boolean;
  streak_enabled: boolean;
  exams_enabled: boolean;
  weak_topic_enabled: boolean;
  marketing_enabled: boolean;
  quiet_hours_start: string;
  quiet_hours_end: string;
  daily_cap: number;
  timezone: string;
}

const DEFAULT_PREFS: PrefState = {
  enabled: true,
  classes_enabled: true,
  assignments_enabled: true,
  streak_enabled: true,
  exams_enabled: true,
  weak_topic_enabled: true,
  marketing_enabled: false,
  quiet_hours_start: "22:00",
  quiet_hours_end: "07:00",
  daily_cap: 2,
  timezone: "Africa/Lagos",
};

function ToggleRow({
  label,
  description,
  checked,
  disabled,
  onToggle,
}: {
  label: string;
  description: string;
  checked: boolean;
  disabled?: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 p-4">
      <div className="min-w-0">
        <p className="text-sm font-bold text-ink">{label}</p>
        <p className="text-xs text-muted-ink">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={onToggle}
        className={`accent-transition relative h-7 w-12 shrink-0 rounded-full border transition-colors disabled:opacity-45 ${
          checked
            ? "border-transparent bg-accent"
            : "border-hairline bg-chip"
        }`}
      >
        <span
          className={`absolute top-1/2 h-5 w-5 -translate-y-1/2 rounded-full shadow-xs transition-all ${
            checked ? "left-[23px] bg-on-accent" : "left-[3px] bg-white"
          }`}
        />
      </button>
    </div>
  );
}

export default function NotificationPreferencesPage() {
  const router = useRouter();
  const { user, session, profile, loading, updateProfile } = useAuth();
  const [prefs, setPrefs] = useState<PrefState>(DEFAULT_PREFS);
  const [hydrated, setHydrated] = useState(false);
  const [permission, setPermission] = useState<NotificationPermissionState>(
    "default"
  );
  const [deviceSubscribed, setDeviceSubscribed] = useState(false);
  const [connectingDevice, setConnectingDevice] = useState(false);
  const [testingPush, setTestingPush] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const pidgin = Boolean(profile?.pidgin_mode);
  const haptics = Boolean(profile?.haptics_enabled);

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/");
    }
  }, [loading, user, router]);

  const profileNotifEnabled = Boolean(profile?.notifications_enabled);

  useEffect(() => {
    if (!user?.id) return;
    let active = true;

    const raf = window.requestAnimationFrame(() => {
      if (active) setPermission(getNotificationPermission());
    });

    void hasBrowserPushSubscription().then((sub) => {
      if (active) setDeviceSubscribed(sub);
    });

    supabase
      .from("notification_preferences")
      .select(
        "enabled, classes_enabled, assignments_enabled, streak_enabled, exams_enabled, weak_topic_enabled, marketing_enabled, quiet_hours_start, quiet_hours_end, daily_cap, timezone"
      )
      .eq("user_id", user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (!active) return;
        if (data) {
          const rowEnabled = Boolean(data.enabled);
          setPrefs({
            enabled: rowEnabled,
            classes_enabled: Boolean(data.classes_enabled),
            assignments_enabled: Boolean(data.assignments_enabled),
            streak_enabled: Boolean(data.streak_enabled),
            exams_enabled: Boolean(data.exams_enabled),
            weak_topic_enabled: Boolean(data.weak_topic_enabled),
            marketing_enabled: Boolean(data.marketing_enabled),
            quiet_hours_start: String(data.quiet_hours_start || "22:00"),
            quiet_hours_end: String(data.quiet_hours_end || "07:00"),
            daily_cap: Number(data.daily_cap || 2),
            timezone: String(data.timezone || "Africa/Lagos"),
          });
          if (rowEnabled !== profileNotifEnabled) {
            void updateProfile({ notifications_enabled: rowEnabled });
          }
        } else {
          setPrefs({
            ...DEFAULT_PREFS,
            enabled: profileNotifEnabled,
          });
        }
        setHydrated(true);
      });

    return () => {
      active = false;
      window.cancelAnimationFrame(raf);
    };
  }, [user?.id, profileNotifEnabled, updateProfile]);

  const savePrefs = async (next: PrefState) => {
    if (!user?.id) return;
    setPrefs(next);
    await supabase.from("notification_preferences").upsert(
      {
        user_id: user.id,
        ...next,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" }
    );
    if (Boolean(next.enabled) !== profileNotifEnabled) {
      await updateProfile({ notifications_enabled: next.enabled });
    }
  };

  const handleMasterToggle = async () => {
    triggerHaptic("tap", haptics);
    const nextEnabled = !prefs.enabled;
    setStatusNote(null);

    if (nextEnabled) {
      const res = await requestPushSubscription(user?.id);
      setPermission(res.permission);
      setDeviceSubscribed(res.subscribed);
      if (res.reason) setStatusNote(res.reason);
    }

    await savePrefs({ ...prefs, enabled: nextEnabled });
    await updateProfile({ notifications_enabled: nextEnabled });
  };

  const handleConnectBrowserPush = async () => {
    triggerHaptic("tap", haptics);
    if (connectingDevice) return;
    setConnectingDevice(true);
    setStatusNote(null);
    const res = await requestPushSubscription(user?.id);
    setPermission(res.permission);
    setDeviceSubscribed(res.subscribed);
    setConnectingDevice(false);
    if (res.subscribed) {
      setStatusNote("Push notifications are connected on this browser.");
    } else if (res.reason) {
      setStatusNote(res.reason);
    }
  };

  const handleSendTestPush = async () => {
    triggerHaptic("tap", haptics);
    if (testingPush || !session?.access_token) return;
    setTestingPush(true);
    setStatusNote(null);
    try {
      const res = await fetch("/api/notifications/test", {
        method: "POST",
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      const data = (await res.json().catch(() => ({}))) as {
        pushConfigured?: boolean;
        sentDevices?: number;
        lastError?: string | null;
        error?: string;
      };
      if (!res.ok) {
        setStatusNote(data.error || "Could not send test notification.");
      } else if (data.pushConfigured === false) {
        setStatusNote(
          "Server VAPID keys are missing in this environment."
        );
      } else if ((data.sentDevices || 0) > 0) {
        setStatusNote(
          `Test push sent to ${data.sentDevices} ${data.sentDevices === 1 ? "device" : "devices"}!`
        );
      } else if (data.lastError) {
        setStatusNote(`Push delivery failed: ${data.lastError}`);
      } else {
        setStatusNote(
          "Saved to your in-app inbox. Connect browser push above to receive OS alerts."
        );
      }
    } catch {
      setStatusNote("Network error sending test notification.");
    } finally {
      setTestingPush(false);
    }
  };

  if (loading || !user || !profile || !hydrated) {
    return (
      <main className="flex min-h-[100dvh] items-center justify-center bg-paper text-ink">
        <HugeiconsIcon
          icon={Loading03Icon}
          size={28}
          className="animate-spin text-accent"
        />
      </main>
    );
  }

  const killSwitchOff = isNotificationsKillSwitchOff();
  const isDevAccount = user?.email?.toLowerCase() === "dkayode61@gmail.com";
  const showConnectButton = !deviceSubscribed && permission !== "denied";

  return (
    <main className="min-h-[100dvh] bg-paper px-5 py-6 pb-16 text-ink">
      <div className="mx-auto w-full max-w-md space-y-5">
        <div className="flex items-center justify-between gap-3">
          <LegalBackButton />
          <span className="text-[11px] font-semibold text-muted-ink">
            {prefs.timezone}
          </span>
        </div>

        <header className="space-y-1">
          <h1 className="font-display text-2xl font-extrabold text-ink">
            Notifications
          </h1>
          <p className="text-xs text-muted-ink">
            {pidgin
              ? "Choose wetin we fit remind you about. No noise at all."
              : "Pick which reminders you want and when we should stay quiet."}
          </p>
        </header>

        {killSwitchOff && (
          <div data-squircle className="rounded-[18px] border border-hairline bg-chip/70 px-4 py-3 text-xs font-semibold text-ink">
            Push alerts are temporarily paused across the app. Your choices are
            still saved here.
          </div>
        )}

        {permission === "denied" && (
          <div data-squircle className="rounded-[18px] border border-hairline bg-surface-raised px-4 py-3 text-xs leading-relaxed text-muted-ink">
            {pidgin
              ? "Your phone or browser block notifications. Open system settings if you wan turn am on later. In-app inbox still dey work."
              : "Notifications are blocked in your browser or device settings. You can re-enable them there anytime; your in-app inbox still works."}
          </div>
        )}

        {statusNote && permission !== "denied" && (
          <div data-squircle className="rounded-[18px] border border-hairline bg-surface-raised px-4 py-3 text-xs text-muted-ink">
            {statusNote}
          </div>
        )}

        {/* Master switch */}
        <section data-squircle className="overflow-hidden rounded-[20px] border border-hairline bg-surface-raised">
          <ToggleRow
            label={pidgin ? "All reminders" : "Allow reminders"}
            description={
              pidgin
                ? "Turn everything on or off in one tap"
                : "Master switch for push and study reminders"
            }
            checked={prefs.enabled}
            onToggle={handleMasterToggle}
          />
        </section>

        {/* Device push status & 1-tap test */}
        {prefs.enabled && (
          <section data-squircle className="space-y-3 rounded-[20px] border border-hairline bg-surface-raised p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-bold text-ink">This device</p>
                <p className="text-xs text-muted-ink">
                  {deviceSubscribed
                    ? "Connected for live browser/PWA alerts"
                    : "Connect to receive alerts even when closed"}
                </p>
              </div>
              <span
                className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                  deviceSubscribed
                    ? "bg-accent-tint text-ink"
                    : "bg-chip text-muted-ink"
                }`}
              >
                {deviceSubscribed ? "Connected" : "Not linked"}
              </span>
            </div>

            {(showConnectButton || isDevAccount) && (
              <div className="flex flex-wrap gap-2">
                {showConnectButton && (
                  <button
                    type="button"
                    disabled={connectingDevice}
                    onClick={() => void handleConnectBrowserPush()}
                    className="accent-transition rounded-full bg-accent px-4 py-2 text-xs font-extrabold text-on-accent disabled:opacity-55"
                  >
                    {connectingDevice ? "Connecting..." : "Connect this browser"}
                  </button>
                )}
                {isDevAccount && (
                  <button
                    type="button"
                    disabled={testingPush}
                    onClick={() => void handleSendTestPush()}
                    className="rounded-full border border-hairline bg-paper px-4 py-2 text-xs font-bold text-ink transition-colors hover:bg-chip disabled:opacity-55"
                  >
                    {testingPush ? "Sending..." : "Send test notification"}
                  </button>
                )}
              </div>
            )}
          </section>
        )}

        {/* Per-type toggles */}
        <section data-squircle className="divide-y divide-hairline overflow-hidden rounded-[20px] border border-hairline bg-surface-raised">
          <ToggleRow
            label="Streak reminders"
            description={
              pidgin
                ? "Small nudge before your daily streak reset"
                : "Gentle alert before your daily streak resets"
            }
            checked={prefs.streak_enabled}
            disabled={!prefs.enabled}
            onToggle={() => {
              triggerHaptic("tap", haptics);
              void savePrefs({
                ...prefs,
                streak_enabled: !prefs.streak_enabled,
              });
            }}
          />
          <ToggleRow
            label="Exam countdowns"
            description="Key dates from your exam calendar"
            checked={prefs.exams_enabled}
            disabled={!prefs.enabled}
            onToggle={() => {
              triggerHaptic("tap", haptics);
              void savePrefs({ ...prefs, exams_enabled: !prefs.exams_enabled });
            }}
          />
          <ToggleRow
            label="Classes & timetable"
            description="Heads-up before scheduled classes"
            checked={prefs.classes_enabled}
            disabled={!prefs.enabled}
            onToggle={() => {
              triggerHaptic("tap", haptics);
              void savePrefs({
                ...prefs,
                classes_enabled: !prefs.classes_enabled,
              });
            }}
          />
          <ToggleRow
            label="Assignments due"
            description="Deadlines so nothing catches you off guard"
            checked={prefs.assignments_enabled}
            disabled={!prefs.enabled}
            onToggle={() => {
              triggerHaptic("tap", haptics);
              void savePrefs({
                ...prefs,
                assignments_enabled: !prefs.assignments_enabled,
              });
            }}
          />
          <ToggleRow
            label="Weak-topic nudges"
            description={
              pidgin
                ? "Quick pointer when one topic dey give you wahala"
                : "Smart tips when a topic needs a quick refresh"
            }
            checked={prefs.weak_topic_enabled}
            disabled={!prefs.enabled}
            onToggle={() => {
              triggerHaptic("tap", haptics);
              void savePrefs({
                ...prefs,
                weak_topic_enabled: !prefs.weak_topic_enabled,
              });
            }}
          />
          <ToggleRow
            label="Announcements"
            description="Rare news when new course packs drop"
            checked={prefs.marketing_enabled}
            disabled={!prefs.enabled}
            onToggle={() => {
              triggerHaptic("tap", haptics);
              void savePrefs({
                ...prefs,
                marketing_enabled: !prefs.marketing_enabled,
              });
            }}
          />
        </section>

        {/* Quiet hours & Daily cap */}
        <section data-squircle className="space-y-4 rounded-[20px] border border-hairline bg-surface-raised p-4">
          <div className="space-y-2">
            <p className="text-sm font-bold text-ink">Quiet hours</p>
            <p className="text-xs text-muted-ink">
              We will not send alerts during this window ({prefs.timezone}).
            </p>
            <div className="grid grid-cols-2 gap-3 pt-1">
              <label className="space-y-1">
                <span className="text-[11px] font-semibold text-muted-ink">
                  From
                </span>
                <input
                  type="time"
                  value={prefs.quiet_hours_start}
                  disabled={!prefs.enabled}
                  onChange={(e) => {
                    void savePrefs({
                      ...prefs,
                      quiet_hours_start: e.target.value,
                    });
                  }}
                  className="w-full rounded-[12px] border border-hairline bg-paper px-3 py-2 text-sm font-bold text-ink focus:border-ink focus:outline-none disabled:opacity-50"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] font-semibold text-muted-ink">
                  Until
                </span>
                <input
                  type="time"
                  value={prefs.quiet_hours_end}
                  disabled={!prefs.enabled}
                  onChange={(e) => {
                    void savePrefs({
                      ...prefs,
                      quiet_hours_end: e.target.value,
                    });
                  }}
                  className="w-full rounded-[12px] border border-hairline bg-paper px-3 py-2 text-sm font-bold text-ink focus:border-ink focus:outline-none disabled:opacity-50"
                />
              </label>
            </div>
          </div>

          <div className="space-y-2 border-t border-hairline pt-4">
            <p className="text-sm font-bold text-ink">Daily cap</p>
            <p className="text-xs text-muted-ink">
              Maximum push reminders allowed per day.
            </p>
            <div className="grid grid-cols-3 gap-2 pt-1">
              {[1, 2, 3].map((cap) => {
                const active = prefs.daily_cap === cap;
                return (
                  <button
                    key={cap}
                    type="button"
                    disabled={!prefs.enabled}
                    onClick={() => {
                      triggerHaptic("tap", haptics);
                      void savePrefs({ ...prefs, daily_cap: cap });
                    }}
                    className={`rounded-full border py-2 text-xs font-extrabold transition-colors disabled:opacity-45 ${
                      active
                        ? "border-ink bg-ink text-paper"
                        : "border-hairline bg-paper text-ink hover:border-ink/30"
                    }`}
                  >
                    {cap} / day
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
