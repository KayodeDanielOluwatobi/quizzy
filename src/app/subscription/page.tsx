"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  BankIcon,
  Cancel01Icon,
  CreditCardIcon,
  Loading03Icon,
  Tick02Icon,
} from "@hugeicons/core-free-icons";
import { useAuth } from "@/components/AuthProvider";
import { AskSponsorView } from "@/components/AskSponsorView";
import { BankTransferView } from "@/components/BankTransferView";
import {
  CheckoutExitSheet,
  type CheckoutExitReason,
} from "@/components/CheckoutExitSheet";
import { track } from "@/lib/telemetry";
import {
  BILLING_PLANS,
  formatNgn,
  isBillingPlanId,
  type BankTransferSession,
  type BillingPlanId,
} from "@/lib/billing";
import { formatStudyContextForMessage } from "@/lib/brand";
import { triggerHaptic } from "@/lib/haptics";
import { openPaystackInlineModal } from "@/lib/paystackInline";

const PREMIUM_FEATURES = [
  "Past question archive for your department",
  "Practice offline",
  "Weak-topic insights",
  "Unlimited mock exams",
  "Ad-free study",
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

function formatClockTime(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

function isTransferStillValid(transfer: BankTransferSession | null): boolean {
  if (!transfer) return false;
  const expiresMs = new Date(transfer.expiresAt).getTime();
  return Number.isFinite(expiresMs) && expiresMs > Date.now() + 30_000;
}

export default function SubscriptionPage() {
  const router = useRouter();
  const { session, profile, refreshProfile } = useAuth();
  const [selectedPlan, setSelectedPlan] = useState<BillingPlanId>("quarterly");
  const [statusMessage, setStatusMessage] = useState<{
    tone: "info" | "success" | "error";
    text: string;
  } | null>(null);
  const [activeTransfer, setActiveTransfer] =
    useState<BankTransferSession | null>(null);
  const [transferViewOpen, setTransferViewOpen] = useState(false);
  const [askViewOpen, setAskViewOpen] = useState(false);
  const [askReturnToTransfer, setAskReturnToTransfer] = useState(false);
  const [askTransferError, setAskTransferError] = useState<string | null>(null);
  const [loadingTransfer, setLoadingTransfer] = useState(false);
  const [checkingOutCard, setCheckingOutCard] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [exitSheetOpen, setExitSheetOpen] = useState(false);
  const verifiedRef = useRef<string | null>(null);
  const askFetchInFlightRef = useRef<string | null>(null);
  const exitPromptedRef = useRef<string | null>(null);

  const isPremium = profile?.plan === "premium";
  const hapticsOn = profile?.haptics_enabled ?? true;
  const validTransfer = isTransferStillValid(activeTransfer)
    ? activeTransfer
    : null;
  const studyContext = formatStudyContextForMessage(profile);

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
          setActiveTransfer(null);
          setTransferViewOpen(false);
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
            text:
              data.message || "Payment was not completed. No pass was added.",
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

  // Preselect plan and optionally open AskSponsorView passed from links (?plan=...&ask=1)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const planParam = params.get("plan");
    const askParam = params.get("ask");
    if (!isBillingPlanId(planParam) && askParam !== "1") return;
    const raf = requestAnimationFrame(() => {
      if (isBillingPlanId(planParam)) setSelectedPlan(planParam);
      if (askParam === "1") {
        setAskReturnToTransfer(false);
        setAskViewOpen(true);
      }
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  const accessToken = session?.access_token ?? null;

  // Automatically verify Paystack redirect callbacks (?reference=... or ?trxref=...)
  useEffect(() => {
    if (typeof window === "undefined" || !accessToken) return;
    const params = new URLSearchParams(window.location.search);
    const reference =
      params.get("reference")?.trim() || params.get("trxref")?.trim() || "";
    if (!reference) return;
    const t = window.setTimeout(() => {
      void verifyReference(reference, accessToken);
    }, 0);
    return () => window.clearTimeout(t);
  }, [accessToken, verifyReference]);

  // Restore any unexpired in-progress bank transfer account for this user
  useEffect(() => {
    if (!session?.access_token || isPremium) return;
    let active = true;
    fetch("/api/payments/bank-transfer", {
      method: "GET",
      headers: { Authorization: `Bearer ${session.access_token}` },
      cache: "no-store",
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { activeTransfer?: BankTransferSession | null } | null) => {
        if (!active || !data?.activeTransfer) return;
        if (isTransferStillValid(data.activeTransfer)) {
          setActiveTransfer(data.activeTransfer);
        }
      })
      .catch(() => {
        // Ignore silent resume fetch failures
      });
    return () => {
      active = false;
    };
  }, [isPremium, session?.access_token]);

  const ensureTransferForAsk = useCallback(
    async (planId: BillingPlanId, forceNew = false) => {
      if (!accessToken) {
        setAskTransferError("Sign in to attach a live transfer account.");
        return;
      }
      if (
        !forceNew &&
        validTransfer &&
        validTransfer.planId === planId
      ) {
        setAskTransferError(null);
        return;
      }
      if (askFetchInFlightRef.current === planId && !forceNew) return;
      askFetchInFlightRef.current = planId;
      setLoadingTransfer(true);
      setAskTransferError(null);

      try {
        const res = await fetch("/api/payments/bank-transfer", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({ planId, forceNew }),
        });

        const data = (await res.json().catch(() => ({}))) as {
          transfer?: BankTransferSession;
          error?: string;
        };

        if (!res.ok || !data.transfer) {
          setAskTransferError(
            data.error ||
              "Could not prepare a transfer account yet. You can still send or retry."
          );
          return;
        }

        setActiveTransfer(data.transfer);
      } catch {
        setAskTransferError(
          "Could not reach server for a transfer account. Tap Retry or send as-is."
        );
      } finally {
        askFetchInFlightRef.current = null;
        setLoadingTransfer(false);
      }
    },
    [accessToken, validTransfer]
  );

  // Silently ensure an active transfer account when AskSponsorView opens (e.g. via ?ask=1)
  useEffect(() => {
    if (!askViewOpen || !session?.access_token) return;
    if (validTransfer && validTransfer.planId === selectedPlan) return;
    const raf = requestAnimationFrame(() => {
      void ensureTransferForAsk(selectedPlan, false);
    });
    return () => cancelAnimationFrame(raf);
  }, [askViewOpen, ensureTransferForAsk, selectedPlan, session?.access_token, validTransfer]);

  const handleCloseTransferView = () => {
    setTransferViewOpen(false);
    if (
      !isPremium &&
      validTransfer &&
      exitPromptedRef.current !== validTransfer.reference
    ) {
      exitPromptedRef.current = validTransfer.reference;
      setExitSheetOpen(true);
    }
  };

  const handleExitReason = (reason: CheckoutExitReason) => {
    setExitSheetOpen(false);
    track("checkout_exit_reason", {
      reason,
      planId: selectedPlan,
      reference: validTransfer?.reference || null,
    });
    switch (reason) {
      case "sponsor":
        handleOpenAskSponsor(false);
        break;
      case "card_ussd":
        void handlePayWithCardOrUssd();
        break;
      case "sending_soon":
        setStatusMessage({
          tone: "info",
          text: "No rush! Your Pro pass unlocks automatically the moment your transfer lands.",
        });
        break;
      case "price":
        if (selectedPlan !== "monthly") {
          setSelectedPlan("monthly");
        }
        setStatusMessage({
          tone: "info",
          text: "You can start with the 1-month pass anytime, or tap Ask someone to pay.",
        });
        break;
      case "not_now":
        break;
    }
  };

  const handleOpenAskSponsor = (fromTransfer: boolean) => {
    triggerHaptic("tap", hapticsOn);
    setAskReturnToTransfer(fromTransfer);
    setTransferViewOpen(false);
    setAskViewOpen(true);
    setAskTransferError(null);
  };

  const handleStartBankTransfer = async (forceNew = false) => {
    triggerHaptic("tap", hapticsOn);
    if (loadingTransfer || checkingOutCard || verifying) return;

    if (!session?.access_token) {
      setStatusMessage({
        tone: "error",
        text: "Please sign in first to purchase a pass.",
      });
      return;
    }

    if (!forceNew && validTransfer && validTransfer.planId === selectedPlan) {
      setStatusMessage(null);
      setTransferViewOpen(true);
      return;
    }

    setLoadingTransfer(true);
    setStatusMessage(null);

    try {
      const res = await fetch("/api/payments/bank-transfer", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ planId: selectedPlan, forceNew }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        transfer?: BankTransferSession;
        error?: string;
      };

      if (!res.ok || !data.transfer) {
        setStatusMessage({
          tone: "error",
          text:
            data.error ||
            "Could not create a transfer account. Try card or USSD instead.",
        });
        return;
      }

      setActiveTransfer(data.transfer);
      setTransferViewOpen(true);
    } catch {
      setStatusMessage({
        tone: "error",
        text: "Network error while starting bank transfer. Check your connection.",
      });
    } finally {
      setLoadingTransfer(false);
    }
  };

  const handlePayWithCardOrUssd = async () => {
    triggerHaptic("tap", hapticsOn);
    if (checkingOutCard || loadingTransfer || verifying) return;

    if (!session?.access_token) {
      setStatusMessage({
        tone: "error",
        text: "Please sign in first to purchase a pass.",
      });
      return;
    }

    const token = session.access_token;
    setCheckingOutCard(true);
    setStatusMessage(null);

    try {
      const res = await fetch("/api/payments/initialize", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ planId: selectedPlan }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        accessCode?: string | null;
        authorizationUrl?: string;
        reference?: string;
        error?: string;
      };

      if (!res.ok || (!data.accessCode && !data.authorizationUrl)) {
        setStatusMessage({
          tone: "error",
          text:
            data.error ||
            "Unable to start card checkout right now. Please try again.",
        });
        setCheckingOutCard(false);
        return;
      }

      if (data.accessCode) {
        const opened = await openPaystackInlineModal(data.accessCode, {
          onSuccess: (tx) => {
            setCheckingOutCard(false);
            setTransferViewOpen(false);
            const ref = tx?.reference || data.reference || "";
            if (ref) {
              void verifyReference(ref, token);
            }
          },
          onCancel: () => {
            setCheckingOutCard(false);
          },
          onError: (err) => {
            setCheckingOutCard(false);
            setStatusMessage({
              tone: "error",
              text:
                err?.message ||
                "Card checkout was interrupted. No charge was applied.",
            });
          },
        });

        if (opened) return;
      }

      if (data.authorizationUrl) {
        window.location.assign(data.authorizationUrl);
      } else {
        setCheckingOutCard(false);
      }
    } catch {
      setStatusMessage({
        tone: "error",
        text: "Network error while starting card checkout. Check your connection.",
      });
      setCheckingOutCard(false);
    }
  };

  const handleTransferConfirmed = useCallback(
    async (grantedUntil: string | null) => {
      await refreshProfile();
      setActiveTransfer(null);
      setTransferViewOpen(false);
      const until = formatPassDate(grantedUntil);
      setStatusMessage({
        tone: "success",
        text: until
          ? `Transfer received! Sability Pro is active until ${until}.`
          : "Transfer received! Sability Pro is now active on your account.",
      });
    },
    [refreshProfile]
  );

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
          setActiveTransfer(null);
          setTransferViewOpen(false);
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
  const canResumeSelected = Boolean(
    validTransfer && validTransfer.planId === selectedPlan
  );

  return (
    <AnimatePresence mode="wait" initial={false}>
      {askViewOpen ? (
        <AskSponsorView
          key={`ask-sponsor-${selectedPlan}`}
          planId={selectedPlan}
          transfer={validTransfer}
          loadingTransfer={loadingTransfer}
          transferError={askTransferError}
          studyContext={studyContext}
          hapticsOn={hapticsOn}
          onBack={() => {
            setAskViewOpen(false);
            if (askReturnToTransfer && activeTransfer) {
              setTransferViewOpen(true);
            }
          }}
          onRetryTransfer={() => void ensureTransferForAsk(selectedPlan, true)}
        />
      ) : transferViewOpen && activeTransfer && session?.access_token ? (
        <BankTransferView
          key={activeTransfer.reference}
          transfer={activeTransfer}
          accessToken={session.access_token}
          hapticsOn={hapticsOn}
          switchingToCard={checkingOutCard}
          regenerating={loadingTransfer}
          onClose={handleCloseTransferView}
          onConfirmed={handleTransferConfirmed}
          onRegenerate={() => void handleStartBankTransfer(true)}
          onUseCardInstead={() => void handlePayWithCardOrUssd()}
          onAskSponsor={() => {
            setSelectedPlan(activeTransfer.planId);
            handleOpenAskSponsor(true);
          }}
        />
      ) : (
        <motion.div
          key="plan-selector-view"
          initial={{ opacity: 0, y: 22 }}
          animate={leaving ? { opacity: 0, y: 20 } : { opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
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

          <main className="relative z-10 mx-auto w-full max-w-md flex-1 px-5 pt-6 pb-36">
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

            {/* Unexpired bank transfer resume banner */}
            {validTransfer && !isPremium && (
              <button
                type="button"
                onClick={() => {
                  triggerHaptic("tap", hapticsOn);
                  setSelectedPlan(validTransfer.planId);
                  setTransferViewOpen(true);
                }}
                data-squircle
                className="mt-5 flex w-full items-start gap-3 rounded-[18px] border border-accent/45 bg-accent-tint/55 p-3.5 text-left transition-transform active:scale-[0.99]"
              >
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent text-on-accent">
                  <HugeiconsIcon icon={BankIcon} size={16} strokeWidth={2.2} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-xs font-extrabold text-ink">
                    You started paying at{" "}
                    {formatClockTime(validTransfer.startedAt)}
                  </span>
                  <span className="mt-0.5 block text-[11px] leading-snug text-muted-ink">
                    Same account number ({validTransfer.accountNumber}) until{" "}
                    {formatClockTime(validTransfer.expiresAt)}. If you already
                    sent the money, Pro turns on when it arrives.
                  </span>
                </span>
              </button>
            )}

            <div className="mt-6">
              <h1 className="font-display text-[32px] font-extrabold tracking-tight text-ink">
                {isPremium ? "Pro pass active" : "Go Premium"}
              </h1>
              <p className="mt-1 text-sm text-muted-ink">
                {isPremium && profile?.plan_renews_at
                  ? `Valid until ${formatPassDate(profile.plan_renews_at)}. Buy another pass to extend.`
                  : "One-time pass with no auto-debit. Pay right here in the app."}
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
                    <HugeiconsIcon
                      icon={Tick02Icon}
                      size={13}
                      strokeWidth={2.5}
                    />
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
              Bank transfer from OPay, Kuda, GTB or any bank. Never auto-renews.
            </p>

            <button
              type="button"
              disabled={checkingOutCard || loadingTransfer || verifying}
              onClick={() => void handlePayWithCardOrUssd()}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-full border border-hairline bg-surface-raised py-3 text-xs font-extrabold text-ink transition-colors hover:bg-chip disabled:opacity-55"
            >
              {checkingOutCard ? (
                <HugeiconsIcon
                  icon={Loading03Icon}
                  size={15}
                  className="animate-spin"
                />
              ) : (
                <HugeiconsIcon icon={CreditCardIcon} size={15} />
              )}
              <span>
                {checkingOutCard
                  ? "Opening Paystack modal..."
                  : "Pay with card or USSD instead"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleOpenAskSponsor(false)}
              className="mt-2.5 flex w-full items-center justify-center rounded-full border border-hairline bg-surface py-3 text-xs font-bold text-muted-ink transition-colors hover:bg-chip hover:text-ink"
            >
              Ask a Parent or Sponsor on WhatsApp
            </button>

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
                disabled={loadingTransfer || checkingOutCard || verifying}
                onClick={() => void handleStartBankTransfer(false)}
                className="accent-transition flex w-full items-center justify-center gap-2 rounded-full bg-accent py-4 text-sm font-extrabold text-on-accent shadow-sm transition-opacity active:opacity-90 disabled:opacity-65"
              >
                {(loadingTransfer || verifying) && (
                  <HugeiconsIcon
                    icon={Loading03Icon}
                    size={17}
                    className="animate-spin"
                  />
                )}
                <span>
                  {verifying
                    ? "Confirming payment..."
                    : loadingTransfer
                      ? "Preparing transfer account..."
                      : canResumeSelected
                        ? `Continue paying ${formatNgn(activePlan.amountNgn)}`
                        : isPremium
                          ? `Extend pass · ${formatNgn(activePlan.amountNgn)}`
                          : `Pay ${formatNgn(activePlan.amountNgn)} by transfer`}
                </span>
              </button>
            </div>
          </footer>

          <CheckoutExitSheet
            open={exitSheetOpen}
            expiresClock={
              validTransfer ? formatClockTime(validTransfer.expiresAt) : ""
            }
            hapticsOn={hapticsOn}
            onPick={handleExitReason}
            onDismiss={() => setExitSheetOpen(false)}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
