"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Cancel01Icon,
  Loading03Icon,
  Tick02Icon,
} from "@hugeicons/core-free-icons";
import { useAuth } from "@/components/AuthProvider";
import {
  BILLING_PLANS,
  formatNgn,
  isBillingPlanId,
  type BillingPlanId,
} from "@/lib/billing";
import { buildWhatsAppParentPayUrl } from "@/lib/brand";
import { triggerHaptic } from "@/lib/haptics";

const PREMIUM_FEATURES = [
  "Past question archive for your department",
  "Practice offline",
  "Weak-topic insights",
  "Unlimited mock exams",
];

function formatPassDate(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function SubscriptionPage() {
  const router = useRouter();
  const { session, profile, refreshProfile } = useAuth();
  const [selectedPlan, setSelectedPlan] = useState<BillingPlanId>("quarterly");
  const [statusMessage, setStatusMessage] = useState<{
    tone: "info" | "success" | "error";
    text: string;
  } | null>(null);
  const [checkingOut, setCheckingOut] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const verifiedRef = useRef<string | null>(null);

  const isPremium = profile?.plan === "premium";
  const hapticsOn = profile?.haptics_enabled ?? true;

  const verifyReference = useCallback(
    async (reference: string, accessToken: string) => {
      if (verifiedRef.current === reference) return;
      verifiedRef.current = reference;
      setVerifying(true);
      setStatusMessage({
        tone: "info",
        text: "Confirming your payment with Paystack...",
      });

      try {
        const res = await fetch(
          `/api/payments/verify?reference=${encodeURIComponent(reference)}`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${accessToken}`,
            },
            cache: "no-store",
          }
        );

        const data = (await res.json().catch(() => ({}))) as {
          status?: string;
          grantedUntil?: string | null;
          message?: string;
          error?: string;
        };

        if (data.status === "success") {
          await refreshProfile();
          const until = formatPassDate(data.grantedUntil);
          setStatusMessage({
            tone: "success",
            text: until
              ? `Payment confirmed! Sability Pro is active until ${until}.`
              : "Payment confirmed! Sability Pro is now active on your account.",
          });
          router.replace("/subscription");
          return;
        }

        if (data.status === "failed") {
          setStatusMessage({
            tone: "error",
            text: data.message || "Payment was not completed. No pass was added.",
          });
          router.replace("/subscription");
          return;
        }

        if (!res.ok) {
          setStatusMessage({
            tone: "error",
            text: data.error || "Could not verify payment right now.",
          });
          return;
        }

        setStatusMessage({
          tone: "info",
          text:
            data.message ||
            "Still confirming with Paystack. Tap Restore in a moment.",
        });
      } catch {
        setStatusMessage({
          tone: "error",
          text: "Network error while confirming payment. Tap Restore to retry.",
        });
      } finally {
        setVerifying(false);
      }
    },
    [refreshProfile, router]
  );

  // Preselect plan passed from Onboarding (?plan=monthly|quarterly|yearly)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const planParam = new URLSearchParams(window.location.search).get("plan");
    if (!isBillingPlanId(planParam)) return;
    const raf = requestAnimationFrame(() => {
      setSelectedPlan(planParam);
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  // Automatically verify Paystack redirect callbacks (?reference=... or ?trxref=...)
  useEffect(() => {
    if (typeof window === "undefined" || !session?.access_token) return;
    const params = new URLSearchParams(window.location.search);
    const reference =
      params.get("reference")?.trim() || params.get("trxref")?.trim() || "";
    if (!reference) return;
    void verifyReference(reference, session.access_token);
  }, [session?.access_token, verifyReference]);

  const handleStartPremium = async () => {
    triggerHaptic("tap", hapticsOn);
    if (checkingOut || verifying) return;

    if (!session?.access_token) {
      setStatusMessage({
        tone: "error",
        text: "Please sign in first to purchase a pass.",
      });
      return;
    }

    setCheckingOut(true);
    setStatusMessage(null);

    try {
      const res = await fetch("/api/payments/initialize", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ planId: selectedPlan }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        authorizationUrl?: string;
        error?: string;
      };

      if (!res.ok || !data.authorizationUrl) {
        setStatusMessage({
          tone: "error",
          text:
            data.error ||
            "Unable to start checkout right now. Please try again.",
        });
        setCheckingOut(false);
        return;
      }

      window.location.assign(data.authorizationUrl);
    } catch {
      setStatusMessage({
        tone: "error",
        text: "Network error while starting checkout. Check your connection.",
      });
      setCheckingOut(false);
    }
  };

  const handleRestore = async () => {
    triggerHaptic("tap", hapticsOn);
    if (verifying) return;
    setVerifying(true);
    try {
      if (session?.access_token) {
        const res = await fetch("/api/payments/restore", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${session.access_token}`,
          },
          cache: "no-store",
        });
        const data = (await res.json().catch(() => ({}))) as {
          restored?: boolean;
          active?: boolean;
          grantedUntil?: string | null;
        };
        await refreshProfile();
        if (data.restored) {
          const until = formatPassDate(data.grantedUntil);
          setStatusMessage({
            tone: "success",
            text: until
              ? `Pending payment confirmed! Sability Pro is active until ${until}.`
              : "Pending payment confirmed! Sability Pro is now active.",
          });
          return;
        }
        if (data.active) {
          const until = formatPassDate(data.grantedUntil);
          setStatusMessage({
            tone: "success",
            text: until
              ? `Your Sability Pro pass is active until ${until}.`
              : "Your Sability Pro pass is active on this account.",
          });
          return;
        }
        setStatusMessage({
          tone: "info",
          text: "No active Pro pass or confirmed payment was found yet.",
        });
        return;
      }

      await refreshProfile();
      setStatusMessage(
        isPremium
          ? {
              tone: "success",
              text: profile?.plan_renews_at
                ? `Your Sability Pro pass is active until ${formatPassDate(profile.plan_renews_at)}.`
                : "Your Sability Pro pass is active on this account.",
            }
          : {
              tone: "info",
              text: "No active Pro pass was found on this account yet.",
            }
      );
    } catch {
      setStatusMessage({
        tone: "error",
        text: "Could not check pending payments right now. Try again shortly.",
      });
    } finally {
      setVerifying(false);
    }
  };

  const handleClose = () => {
    if (leaving) return;
    triggerHaptic("tap", hapticsOn);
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

  const quarterly = BILLING_PLANS.quarterly;
  const monthly = BILLING_PLANS.monthly;
  const yearly = BILLING_PLANS.yearly;
  const activePlan = BILLING_PLANS[selectedPlan];

  return (
    <motion.div
      initial={{ opacity: 0, y: 22 }}
      animate={leaving ? { opacity: 0, y: 20 } : { opacity: 1, y: 0 }}
      transition={{
        duration: leaving ? 0.14 : 0.24,
        ease: [0.22, 1, 0.36, 1],
      }}
      className="relative flex min-h-[100dvh] flex-col overflow-hidden bg-paper text-ink"
    >
      {/* Warm bottom-right ambient accent glow */}
      <div
        className="pointer-events-none fixed -bottom-20 -right-14 h-[280px] w-[300px] rounded-full blur-[90px] opacity-60 accent-transition"
        style={{ background: "var(--accent-glow)" }}
        aria-hidden="true"
      />

      <main className="relative z-10 mx-auto w-full max-w-md flex-1 px-5 pt-6 pb-32">
        {/* Top bar */}
        <header className="flex items-center justify-between">
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close"
            className="flex h-12 w-12 items-center justify-center rounded-full border border-hairline bg-surface-raised text-ink transition-transform active:scale-95"
          >
            <HugeiconsIcon icon={Cancel01Icon} size={22} />
          </button>

          <button
            type="button"
            onClick={() => void handleRestore()}
            disabled={verifying}
            className="px-2 py-1 text-xs font-bold text-ink hover:opacity-75 disabled:opacity-50"
          >
            Restore
          </button>
        </header>

        <div className="mt-6">
          <h1 className="font-display text-[32px] font-extrabold tracking-tight text-ink">
            {isPremium ? "Pro pass active" : "Go Premium"}
          </h1>
          <p className="mt-1 text-sm text-muted-ink">
            {isPremium && profile?.plan_renews_at
              ? `Valid until ${formatPassDate(profile.plan_renews_at)}. Buy another pass to extend.`
              : "One-time pass with no auto-debit. Pay via card, transfer, or USSD."}
          </p>
        </div>

        {/* Features Card */}
        <div
          data-squircle
          className="mt-6 divide-y divide-hairline overflow-hidden rounded-[20px] border border-hairline bg-surface-raised"
        >
          {PREMIUM_FEATURES.map((feat) => (
            <div key={feat} className="flex items-center gap-3 px-4 py-3.5">
              <span className="accent-transition flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent text-on-accent">
                <HugeiconsIcon icon={Tick02Icon} size={13} strokeWidth={2.5} />
              </span>
              <span className="text-sm font-medium text-ink">{feat}</span>
            </div>
          ))}
        </div>

        {/* Plan Selector */}
        <div className="mt-6 space-y-3">
          <div className="relative">
            <span className="accent-transition pointer-events-none absolute -top-2.5 right-4 z-30 rounded-full bg-accent px-2.5 py-0.5 text-[10px] font-extrabold text-on-accent">
              {quarterly.badge}
            </span>
            <button
              type="button"
              onClick={() => {
                triggerHaptic("tap", hapticsOn);
                setSelectedPlan("quarterly");
                setStatusMessage(null);
              }}
              data-squircle
              className={`relative w-full rounded-[18px] border p-4 text-left transition-colors ${
                selectedPlan === "quarterly"
                  ? "border-ink bg-accent-tint"
                  : "border-hairline bg-surface-raised"
              }`}
            >
              <div className="flex items-end justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-muted-ink">
                    {quarterly.shortLabel}
                  </p>
                  <p className="mt-1 font-display font-numeric text-[24px] font-extrabold leading-none tracking-tight text-ink">
                    {formatNgn(quarterly.amountNgn)}
                  </p>
                  <p className="mt-1.5 text-[11px] font-medium text-muted-ink">
                    {quarterly.caption}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-display text-sm font-extrabold text-ink tabular-nums">
                    {formatNgn(Math.round(quarterly.amountNgn / 3))}/mo
                  </p>
                  <p className="mt-1 text-[11px] font-semibold text-muted-ink">
                    Best for a semester
                  </p>
                </div>
              </div>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => {
                triggerHaptic("tap", hapticsOn);
                setSelectedPlan("monthly");
                setStatusMessage(null);
              }}
              data-squircle
              className={`rounded-[18px] border p-4 text-left transition-colors ${
                selectedPlan === "monthly"
                  ? "border-ink bg-accent-tint"
                  : "border-hairline bg-surface-raised"
              }`}
            >
              <p className="text-xs font-semibold text-muted-ink">
                {monthly.shortLabel}
              </p>
              <p className="mt-1 font-display font-numeric text-[24px] font-extrabold leading-none tracking-tight text-ink">
                {formatNgn(monthly.amountNgn)}
              </p>
              <p className="mt-1.5 text-[11px] font-medium text-muted-ink">
                {monthly.caption}
              </p>
            </button>

            <div className="relative">
              <span className="accent-transition pointer-events-none absolute -top-2.5 right-3 z-30 rounded-full bg-accent px-2.5 py-0.5 text-[10px] font-extrabold text-on-accent">
                {yearly.badge}
              </span>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic("tap", hapticsOn);
                  setSelectedPlan("yearly");
                  setStatusMessage(null);
                }}
                data-squircle
                className={`relative w-full rounded-[18px] border p-4 text-left transition-colors ${
                  selectedPlan === "yearly"
                    ? "border-ink bg-accent-tint"
                    : "border-hairline bg-surface-raised"
                }`}
              >
                <p className="text-xs font-semibold text-muted-ink">
                  {yearly.shortLabel}
                </p>
                <p className="mt-1 font-display font-numeric text-[24px] font-extrabold leading-none tracking-tight text-ink">
                  {formatNgn(yearly.amountNgn)}
                </p>
                <p className="mt-1.5 text-[11px] font-medium text-muted-ink">
                  {yearly.caption}
                </p>
              </button>
            </div>
          </div>
        </div>

        <p className="mt-4 text-center text-[11px] text-muted-ink">
          One-time payment via Paystack. Never auto-renews. Core practice stays
          free.
        </p>

        <a
          href={buildWhatsAppParentPayUrl({
            name: profile?.preferred_name || null,
            trackLabel:
              profile?.study_track === "secondary"
                ? "JAMB / WAEC prep"
                : profile?.study_track === "scholarship"
                  ? "aptitude test prep"
                  : profile?.school || "my university exams",
            planLabel: `the ${activePlan.label} for Sability Pro`,
            priceText: `${formatNgn(activePlan.amountNgn)} (${activePlan.durationDays} days)`,
          })}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 flex w-full items-center justify-center rounded-full border border-hairline bg-surface-raised py-3 text-xs font-extrabold text-ink transition-colors hover:bg-chip"
        >
          Ask a Parent or Sponsor on WhatsApp
        </a>

        {statusMessage && (
          <div
            role={statusMessage.tone === "error" ? "alert" : "status"}
            className={`mt-4 flex items-center justify-center gap-2 rounded-[14px] border px-4 py-3 text-center text-xs font-semibold ${
              statusMessage.tone === "error"
                ? "border-danger/35 bg-danger-tint text-danger"
                : statusMessage.tone === "success"
                  ? "border-accent/45 bg-accent-tint text-ink"
                  : "border-hairline bg-surface-raised text-ink"
            }`}
          >
            {verifying && (
              <HugeiconsIcon
                icon={Loading03Icon}
                size={15}
                className="shrink-0 animate-spin"
              />
            )}
            <span>{statusMessage.text}</span>
          </div>
        )}
      </main>

      {/* Pinned glass bottom CTA */}
      <footer className="fixed bottom-4 left-1/2 z-30 w-[calc(100%-2rem)] max-w-md -translate-x-1/2">
        <div className="glass-light rounded-full p-1.5">
          <button
            type="button"
            disabled={checkingOut || verifying}
            onClick={() => void handleStartPremium()}
            className="accent-transition flex w-full items-center justify-center gap-2 rounded-full bg-accent py-4 text-sm font-extrabold text-on-accent shadow-sm transition-opacity active:opacity-90 disabled:opacity-65"
          >
            {(checkingOut || verifying) && (
              <HugeiconsIcon
                icon={Loading03Icon}
                size={17}
                className="animate-spin"
              />
            )}
            <span>
              {verifying
                ? "Confirming payment..."
                : checkingOut
                  ? "Opening Paystack..."
                  : isPremium
                    ? `Extend pass · ${formatNgn(activePlan.amountNgn)}`
                    : `Pay ${formatNgn(activePlan.amountNgn)}`}
            </span>
          </button>
        </div>
      </footer>
    </motion.div>
  );
}
