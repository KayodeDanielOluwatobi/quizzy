"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import { useAuth } from "@/components/AuthProvider";
import { buildWhatsAppParentPayUrl } from "@/lib/brand";
import { triggerHaptic } from "@/lib/haptics";

const PREMIUM_FEATURES = [
  "Past question archive for your department",
  "Practice offline",
  "Weak-topic insights",
  "Unlimited mock exams",
];

function formatRoughNaira(usd: number, rate: number): string {
  const rawNgn = usd * rate;
  const rounded = Math.round(rawNgn / 50) * 50;
  return `Roughly \u20A6${rounded.toLocaleString("en-NG")}`;
}

export default function SubscriptionPage() {
  const router = useRouter();
  const { profile, usdNgnRate } = useAuth();
  const [selectedPlan, setSelectedPlan] = useState<
    "monthly" | "quarterly" | "yearly"
  >("quarterly");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false);

  const isPremium = profile?.plan === "premium";
  const hapticsOn = profile?.haptics_enabled ?? true;

  const handleStartPremium = () => {
    triggerHaptic("tap", hapticsOn);
    const priceLabel =
      selectedPlan === "quarterly"
        ? "$2.50/3 months"
        : selectedPlan === "yearly"
          ? "$8/year"
          : "$1/month";
    setStatusMessage(
      `Premium checkout (${priceLabel}) is coming soon. Core practice remains free.`
    );
  };

  const handleRestore = () => {
    triggerHaptic("tap", hapticsOn);
    setStatusMessage(
      isPremium
        ? "Your Premium plan is active on this account."
        : "No active Premium purchase was found for this account."
    );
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
            onClick={handleRestore}
            className="px-2 py-1 text-xs font-bold text-ink hover:opacity-75"
          >
            Restore
          </button>
        </header>

        <div className="mt-6">
          <h1 className="font-display text-[32px] font-extrabold tracking-tight text-ink">
            {isPremium ? "Premium active" : "Go Premium"}
          </h1>
          <p className="mt-1 text-sm text-muted-ink">
            {isPremium && profile?.plan_renews_at
              ? `Renews ${new Date(profile.plan_renews_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`
              : "More ways to practice, one small price."}
          </p>
        </div>

        {/* Features Card */}
        <div data-squircle className="mt-6 divide-y divide-hairline overflow-hidden rounded-[20px] border border-hairline bg-surface-raised">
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
              Recommended
            </span>
            <button
              type="button"
              onClick={() => {
                triggerHaptic("tap", hapticsOn);
                setSelectedPlan("quarterly");
                setStatusMessage(null);
              }}
              data-squircle className={`relative w-full rounded-[18px] border p-4 text-left transition-colors ${
                selectedPlan === "quarterly"
                  ? "border-ink bg-accent-tint"
                  : "border-hairline bg-surface-raised"
              }`}
            >
              <div className="flex items-end justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-muted-ink">3 Months</p>
                  <p className="mt-1 font-display font-numeric text-[24px] font-extrabold leading-none tracking-tight text-ink">
                    $2.50
                  </p>
                  <p className="mt-1.5 text-[11px] font-medium text-muted-ink">
                    for 3 months · Save 17%
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-display text-sm font-extrabold text-ink tabular-nums">
                    {formatRoughNaira(2.5, usdNgnRate)}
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
              data-squircle className={`rounded-[18px] border p-4 text-left transition-colors ${
                selectedPlan === "monthly"
                  ? "border-ink bg-accent-tint"
                  : "border-hairline bg-surface-raised"
              }`}
            >
              <p className="text-xs font-semibold text-muted-ink">Monthly</p>
              <p className="mt-1 font-display font-numeric text-[24px] font-extrabold leading-none tracking-tight text-ink">
                $1
              </p>
              <p className="mt-1.5 text-[11px] font-medium text-muted-ink">
                per month
              </p>
              <p className="mt-1.5 font-display text-sm font-extrabold text-ink tabular-nums">
                {formatRoughNaira(1, usdNgnRate)}
              </p>
            </button>

            <div className="relative">
              <span className="accent-transition pointer-events-none absolute -top-2.5 right-3 z-30 rounded-full bg-accent px-2.5 py-0.5 text-[10px] font-extrabold text-on-accent">
                Save 33%
              </span>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic("tap", hapticsOn);
                  setSelectedPlan("yearly");
                  setStatusMessage(null);
                }}
                data-squircle className={`relative w-full rounded-[18px] border p-4 text-left transition-colors ${
                  selectedPlan === "yearly"
                    ? "border-ink bg-accent-tint"
                    : "border-hairline bg-surface-raised"
                }`}
              >
                <p className="text-xs font-semibold text-muted-ink">Yearly</p>
                <p className="mt-1 font-display font-numeric text-[24px] font-extrabold leading-none tracking-tight text-ink">
                  $8
                </p>
                <p className="mt-1.5 text-[11px] font-medium text-muted-ink">
                  per year
                </p>
                <p className="mt-1.5 font-display text-sm font-extrabold text-ink tabular-nums">
                  {formatRoughNaira(8, usdNgnRate)}
                </p>
              </button>
            </div>
          </div>
        </div>

        <p className="mt-4 text-center text-[11px] text-muted-ink">
          Cancel anytime. The free plan keeps core practice.
        </p>

        <a
          href={buildWhatsAppParentPayUrl({
            name: profile?.preferred_name || null,
            trackLabel:
              profile?.study_track === "secondary"
                ? "JAMB / WAEC prep"
                : profile?.school || "my university exams",
            planLabel:
              selectedPlan === "quarterly"
                ? "the 3-month Sability Pro pass"
                : selectedPlan === "yearly"
                  ? "the 1-year Sability Pro pass"
                  : "a 1-month Sability Pro pass",
            priceText:
              selectedPlan === "quarterly"
                ? `$2.50 / ~${formatRoughNaira(2.5, usdNgnRate).replace("Roughly ", "")}`
                : selectedPlan === "yearly"
                  ? `$8 / ~${formatRoughNaira(8, usdNgnRate).replace("Roughly ", "")}`
                  : `$1 / ~${formatRoughNaira(1, usdNgnRate).replace("Roughly ", "")}`,
          })}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 flex w-full items-center justify-center rounded-full border border-hairline bg-surface-raised py-3 text-xs font-extrabold text-ink transition-colors hover:bg-chip"
        >
          Ask a Parent or Sponsor on WhatsApp
        </a>

        {statusMessage && (
          <div className="mt-4 rounded-[14px] border border-hairline bg-surface-raised px-4 py-3 text-center text-xs font-semibold text-ink">
            {statusMessage}
          </div>
        )}
      </main>

      {/* Pinned glass bottom CTA */}
      <footer className="fixed bottom-4 left-1/2 z-30 w-[calc(100%-2rem)] max-w-md -translate-x-1/2">
        <div className="glass-light rounded-full p-1.5">
          <button
            type="button"
            onClick={handleStartPremium}
            className="accent-transition w-full rounded-full bg-accent py-4 text-sm font-extrabold text-on-accent shadow-sm transition-opacity active:opacity-90"
          >
            {isPremium ? "Premium active" : "Start Premium"}
          </button>
        </div>
      </footer>
    </motion.div>
  );
}
