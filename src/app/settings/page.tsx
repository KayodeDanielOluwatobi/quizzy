"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowLeft01Icon,
  ArrowRight01Icon,
  Delete02Icon,
  Loading03Icon,
  Logout01Icon,
  Tick02Icon,
} from "@hugeicons/core-free-icons";
import { useAuth } from "@/components/AuthProvider";
import { DeleteAccountDialog } from "@/components/DeleteAccountDialog";
import { ACCENT_SWATCHES } from "@/lib/brand";
import { triggerHaptic } from "@/lib/haptics";
import { getNotificationPermission } from "@/lib/notifications";
import {
  isTelemetryOptedOut,
  setTelemetryOptOut,
} from "@/lib/telemetry";
import type { ThemePreference } from "@/types/quiz";

const subscribeNoop = () => () => {};
function getIsIos(): boolean {
  if (typeof navigator === "undefined") return false;
  return /iPad|iPhone|iPod/.test(navigator.userAgent);
}

export default function SettingsPage() {
  const router = useRouter();
  const {
    user,
    profile,
    loading,
    signOut,
    updateProfile,
    applyAccentPreview,
    applyThemePreview,
    resolvedTheme,
  } = useAuth();

  const isIos = useSyncExternalStore(subscribeNoop, getIsIos, () => false);
  const [showSignOutDialog, setShowSignOutDialog] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [accountDeleted, setAccountDeleted] = useState(false);
  const [analyticsEnabled, setAnalyticsEnabled] = useState(() =>
    typeof window !== "undefined" ? !isTelemetryOptedOut() : true
  );
  const [leaving, setLeaving] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const notifPermission = useSyncExternalStore(
    subscribeNoop,
    getNotificationPermission,
    () => "default" as const
  );

  useEffect(() => {
    if (!toastMessage) return;
    const id = setTimeout(() => {
      setToastMessage(null);
    }, 2600);
    return () => clearTimeout(id);
  }, [toastMessage]);

  useEffect(() => {
    if (!loading && !user && !accountDeleted) {
      router.replace("/");
    }
  }, [loading, user, accountDeleted, router]);

  useEffect(() => {
    if (!accountDeleted) return;
    const id = setTimeout(() => {
      router.replace("/");
    }, 1800);
    return () => clearTimeout(id);
  }, [accountDeleted, router]);

  if (accountDeleted) {
    return (
      <main className="flex min-h-[100dvh] items-center justify-center bg-paper px-6 text-ink">
        <div data-squircle className="w-full max-w-sm rounded-[24px] border border-hairline bg-surface-raised p-6 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-accent text-on-accent">
            <HugeiconsIcon icon={Tick02Icon} size={22} />
          </div>
          <h1 className="mt-4 font-display text-2xl font-extrabold text-ink">
            Account deleted
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-muted-ink">
            Your profile and study progress have been permanently removed.
          </p>
          <button
            type="button"
            onClick={() => router.replace("/")}
            className="mt-5 w-full rounded-full bg-ink py-3 text-xs font-bold text-paper"
          >
            Back to welcome
          </button>
        </div>
      </main>
    );
  }

  if (loading || !user || !profile) {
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

  const activeTheme: ThemePreference = profile.theme || "light";

  const handleToggleAnalytics = () => {
    triggerHaptic("tap", profile.haptics_enabled);
    const nextEnabled = !analyticsEnabled;
    setAnalyticsEnabled(nextEnabled);
    setTelemetryOptOut(!nextEnabled);
  };

  const goBack = () => {
    if (leaving) return;
    setLeaving(true);
    if (typeof window !== "undefined") {
      try {
        sessionStorage.setItem("quizzy_route_back", "1");
      } catch {
        // Ignore storage errors
      }
    }
    setTimeout(() => {
      if (typeof window !== "undefined" && window.history.length > 1) {
        router.back();
      } else {
        router.replace("/?tab=profile");
      }
    }, 130);
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 24 }}
      animate={leaving ? { opacity: 0, x: 22 } : { opacity: 1, x: 0 }}
      transition={{
        duration: leaving ? 0.14 : 0.24,
        ease: [0.22, 1, 0.36, 1],
      }}
      className="relative min-h-[100dvh] overflow-hidden bg-paper text-ink"
    >
      {/* Ambient bottom-right accent glow */}
      <div
        className="pointer-events-none fixed -bottom-16 -right-12 h-[240px] w-[260px] rounded-full blur-[80px] opacity-55 accent-transition"
        style={{ background: "var(--accent-glow)" }}
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto w-full max-w-md px-5 pt-6 pb-16">
        {/* Header */}
        <header className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              triggerHaptic("tap", profile.haptics_enabled);
              goBack();
            }}
            aria-label="Back"
            className="flex h-12 w-12 items-center justify-center rounded-full border border-hairline bg-surface-raised text-ink transition-transform active:scale-95"
          >
            <HugeiconsIcon icon={ArrowLeft01Icon} size={22} />
          </button>
          <h1 className="font-display text-xl font-extrabold text-ink">
            Settings
          </h1>
        </header>

        <div className="mt-6 space-y-5">
          {/* Card 1: Theme & Accent color */}
          <section data-squircle className="space-y-4 rounded-[20px] border border-hairline bg-surface-raised p-4">
            <div className="space-y-2">
              <p className="text-xs font-semibold text-muted-ink">Theme</p>
              <div className="grid grid-cols-3 rounded-full bg-chip p-1">
                {(
                  [
                    { id: "light", label: "Light" },
                    { id: "dark", label: "Dark" },
                    { id: "auto", label: "Auto" },
                  ] as const
                ).map((opt) => {
                  const selected = activeTheme === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={(e) => {
                        triggerHaptic("tap", profile.haptics_enabled);
                        applyThemePreview(opt.id, e.currentTarget);
                        updateProfile({ theme: opt.id });
                      }}
                      className={`rounded-full py-2 text-xs font-bold transition-colors ${
                        selected
                          ? "bg-ink text-paper shadow-xs"
                          : "text-ink/75 hover:text-ink"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2.5">
              <p className="text-xs font-semibold text-muted-ink">
                Accent color
              </p>
              <div className="flex flex-wrap items-center gap-3">
                {ACCENT_SWATCHES.map((swatch) => {
                  const active =
                    profile.accent_color.toLowerCase() ===
                    swatch.hex.toLowerCase();
                  const isDark = resolvedTheme === "dark";
                  const fillHex =
                    isDark && swatch.darkHex ? swatch.darkHex : swatch.hex;
                  const tickColor =
                    isDark && swatch.darkOnAccent
                      ? swatch.darkOnAccent
                      : swatch.onAccent;
                  return (
                    <button
                      key={swatch.id}
                      type="button"
                      onClick={() => {
                        triggerHaptic("tap", profile.haptics_enabled);
                        applyAccentPreview(swatch.hex);
                        updateProfile({ accent_color: swatch.hex });
                      }}
                      aria-label={`Set accent color to ${swatch.name}`}
                      className={`flex h-9 w-9 items-center justify-center rounded-full border border-ink/15 transition-transform active:scale-90 ${
                        active
                          ? "ring-2 ring-ink ring-offset-2 ring-offset-surface-raised"
                          : ""
                      }`}
                      style={{ backgroundColor: fillHex }}
                    >
                      {active && (
                        <HugeiconsIcon
                          icon={Tick02Icon}
                          size={15}
                          style={{ color: tickColor }}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Card 2: Feedback and feel */}
          <section data-squircle className="divide-y divide-hairline overflow-hidden rounded-[20px] border border-hairline bg-surface-raised">
            <button
              type="button"
              role="switch"
              aria-checked={profile.pidgin_mode}
              aria-label="Toggle Pidgin mode"
              onClick={() => {
                triggerHaptic("tap", profile.haptics_enabled);
                updateProfile({ pidgin_mode: !profile.pidgin_mode });
              }}
              className="flex w-full cursor-pointer items-center justify-between gap-3 p-4 text-left transition-colors hover:bg-chip/40 active:bg-chip/60"
            >
              <div>
                <p className="text-sm font-bold text-ink">Pidgin mode</p>
                <p className="text-xs text-muted-ink">
                  Feedback with a little naija flavor
                </p>
              </div>
              <span
                aria-hidden="true"
                className={`accent-transition relative h-7 w-12 shrink-0 rounded-full border transition-colors ${
                  profile.pidgin_mode
                    ? "border-transparent bg-accent"
                    : "border-hairline bg-chip"
                }`}
              >
                <span
                  className={`absolute top-1/2 h-5 w-5 -translate-y-1/2 rounded-full shadow-xs transition-all ${
                    profile.pidgin_mode
                      ? "left-[23px] bg-on-accent"
                      : "left-[3px] bg-white"
                  }`}
                />
              </span>
            </button>

            {!isIos && (
              <button
                type="button"
                role="switch"
                aria-checked={profile.haptics_enabled}
                aria-label="Toggle haptics"
                onClick={() => {
                  const nextVal = !profile.haptics_enabled;
                  if (nextVal) {
                    triggerHaptic("correct", true);
                  }
                  updateProfile({ haptics_enabled: nextVal });
                }}
                className="flex w-full cursor-pointer items-center justify-between gap-3 p-4 text-left transition-colors hover:bg-chip/40 active:bg-chip/60"
              >
                <div>
                  <p className="text-sm font-bold text-ink">Haptics</p>
                  <p className="text-xs text-muted-ink">
                    Subtle vibration on answers (Android)
                  </p>
                </div>
                <span
                  aria-hidden="true"
                  className={`accent-transition relative h-7 w-12 shrink-0 rounded-full border transition-colors ${
                    profile.haptics_enabled
                      ? "border-transparent bg-accent"
                      : "border-hairline bg-chip"
                  }`}
                >
                  <span
                    className={`absolute top-1/2 h-5 w-5 -translate-y-1/2 rounded-full shadow-xs transition-all ${
                      profile.haptics_enabled
                        ? "left-[23px] bg-on-accent"
                        : "left-[3px] bg-white"
                    }`}
                  />
                </span>
              </button>
            )}

            <Link
              href="/settings/notifications"
              onClick={() => triggerHaptic("tap", profile.haptics_enabled)}
              className="flex w-full items-center justify-between gap-3 p-4 text-left transition-colors hover:bg-chip/40"
            >
              <div>
                <p className="text-sm font-bold text-ink">Notifications</p>
                <p className="text-xs text-muted-ink">
                  Streaks, exams, classes &amp; reminders
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <span
                  className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                    profile.notifications_enabled && notifPermission === "denied"
                      ? "bg-danger-tint text-danger"
                      : profile.notifications_enabled
                        ? "bg-accent-tint text-ink"
                        : "bg-chip text-muted-ink"
                  }`}
                >
                  {profile.notifications_enabled
                    ? notifPermission === "denied"
                      ? "Blocked"
                      : "On"
                    : "Off"}
                </span>
                <HugeiconsIcon
                  icon={ArrowRight01Icon}
                  size={16}
                  className="text-muted-ink"
                />
              </div>
            </Link>

            <button
              type="button"
              role="switch"
              aria-checked={analyticsEnabled}
              aria-label="Toggle anonymous usage analytics"
              onClick={handleToggleAnalytics}
              className="flex w-full cursor-pointer items-center justify-between gap-3 p-4 text-left transition-colors hover:bg-chip/40 active:bg-chip/60"
            >
              <div>
                <p className="text-sm font-bold text-ink">
                  Help improve Sability
                </p>
                <p className="text-xs text-muted-ink">
                  Anonymous usage stats (never names, emails, or answers)
                </p>
              </div>
              <span
                aria-hidden="true"
                className={`accent-transition relative h-7 w-12 shrink-0 rounded-full border transition-colors ${
                  analyticsEnabled
                    ? "border-transparent bg-accent"
                    : "border-hairline bg-chip"
                }`}
              >
                <span
                  className={`absolute top-1/2 h-5 w-5 -translate-y-1/2 rounded-full shadow-xs transition-all ${
                    analyticsEnabled
                      ? "left-[23px] bg-on-accent"
                      : "left-[3px] bg-white"
                  }`}
                />
              </span>
            </button>
          </section>

          {/* Card 3: Legal & Support */}
          <section data-squircle className="divide-y divide-hairline overflow-hidden rounded-[20px] border border-hairline bg-surface-raised">
            <Link
              href="/faq"
              onClick={() => triggerHaptic("tap", profile.haptics_enabled)}
              className="flex w-full items-center justify-between p-4 text-left transition-colors hover:bg-chip/40"
            >
              <span className="text-sm font-bold text-ink">
                Frequently asked questions
              </span>
              <HugeiconsIcon
                icon={ArrowRight01Icon}
                size={16}
                className="text-muted-ink"
              />
            </Link>

            <Link
              href="/support"
              onClick={() => triggerHaptic("tap", profile.haptics_enabled)}
              className="flex w-full items-center justify-between p-4 text-left transition-colors hover:bg-chip/40"
            >
              <span className="text-sm font-bold text-ink">
                Help &amp; data deletion
              </span>
              <HugeiconsIcon
                icon={ArrowRight01Icon}
                size={16}
                className="text-muted-ink"
              />
            </Link>

            <Link
              href="/privacy"
              onClick={() => triggerHaptic("tap", profile.haptics_enabled)}
              className="flex w-full items-center justify-between p-4 text-left transition-colors hover:bg-chip/40"
            >
              <span className="text-sm font-bold text-ink">Privacy Policy</span>
              <HugeiconsIcon
                icon={ArrowRight01Icon}
                size={16}
                className="text-muted-ink"
              />
            </Link>

            <Link
              href="/terms"
              onClick={() => triggerHaptic("tap", profile.haptics_enabled)}
              className="flex w-full items-center justify-between p-4 text-left transition-colors hover:bg-chip/40"
            >
              <span className="text-sm font-bold text-ink">
                Terms of Service
              </span>
              <HugeiconsIcon
                icon={ArrowRight01Icon}
                size={16}
                className="text-muted-ink"
              />
            </Link>
          </section>

          {/* Card 4: Account */}
          <section data-squircle className="divide-y divide-hairline overflow-hidden rounded-[20px] border border-hairline bg-surface-raised">
            <button
              type="button"
              onClick={() => {
                triggerHaptic("tap", profile.haptics_enabled);
                router.push("/profile/edit");
              }}
              className="flex w-full items-center justify-between p-4 text-left transition-colors hover:bg-chip/40"
            >
              <span className="text-sm font-bold text-ink">Edit profile</span>
              <HugeiconsIcon
                icon={ArrowRight01Icon}
                size={16}
                className="text-muted-ink"
              />
            </button>

            <button
              type="button"
              onClick={() => {
                triggerHaptic("tap", profile.haptics_enabled);
                setShowSignOutDialog(true);
              }}
              className="flex w-full items-center justify-between p-4 text-left transition-colors hover:bg-chip/40"
            >
              <span className="text-sm font-bold text-ink">Sign out</span>
              <HugeiconsIcon
                icon={Logout01Icon}
                size={16}
                className="text-muted-ink"
              />
            </button>

            <button
              type="button"
              onClick={() => {
                triggerHaptic("tap", profile.haptics_enabled);
                setShowDeleteDialog(true);
              }}
              className="flex w-full items-center justify-between p-4 text-left transition-colors hover:bg-danger-tint/35"
            >
              <span className="text-sm font-bold text-danger">
                Delete account
              </span>
              <HugeiconsIcon
                icon={Delete02Icon}
                size={16}
                className="text-danger"
              />
            </button>
          </section>
        </div>
      </div>

      <AnimatePresence>
        {showSignOutDialog && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !signingOut && setShowSignOutDialog(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          >
            <motion.div
              initial={{ y: 20, opacity: 0, scale: 0.97 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 16, opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-labelledby="signout-dialog-title"
              data-squircle className="w-full max-w-sm rounded-[26px] border border-hairline bg-surface-raised p-5 text-ink shadow-xl"
            >
              <h2
                id="signout-dialog-title"
                className="font-display text-lg font-extrabold text-ink"
              >
                Sign out of Sability?
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-ink">
                Your XP, streak, and study progress stay safely linked to your
                Google account. You can sign back in anytime.
              </p>

              <div className="mt-5 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={signingOut}
                  onClick={() => {
                    triggerHaptic("tap", profile.haptics_enabled);
                    setShowSignOutDialog(false);
                  }}
                  className="rounded-full bg-chip py-3 text-xs font-extrabold text-ink transition-colors hover:bg-ink/10 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={signingOut}
                  onClick={async () => {
                    triggerHaptic("tap", profile.haptics_enabled);
                    setSigningOut(true);
                    await signOut();
                    setSigningOut(false);
                    setShowSignOutDialog(false);
                    router.replace("/");
                  }}
                  className="flex items-center justify-center gap-1.5 rounded-full bg-ink py-3 text-xs font-extrabold text-paper transition-opacity disabled:opacity-60"
                >
                  {signingOut && (
                    <HugeiconsIcon
                      icon={Loading03Icon}
                      size={14}
                      className="animate-spin"
                    />
                  )}
                  <span>{signingOut ? "Signing out..." : "Sign out"}</span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showDeleteDialog && (
          <DeleteAccountDialog
            onClose={() => setShowDeleteDialog(false)}
            onJokeCancel={() => {
              triggerHaptic("tap", profile.haptics_enabled);
              setShowDeleteDialog(false);
              setToastMessage("We thought as much 😉");
            }}
            onDeleted={() => {
              setShowDeleteDialog(false);
              setAccountDeleted(true);
            }}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {toastMessage && (
          <motion.div
            key={toastMessage}
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.96 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none fixed bottom-6 left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-full border border-white/15 bg-card-strong px-5 py-3 text-xs font-bold text-[#F4F1EC] shadow-lg"
          >
            {toastMessage}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
