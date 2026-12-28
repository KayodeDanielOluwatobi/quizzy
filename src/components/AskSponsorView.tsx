"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowLeft01Icon,
  Copy01Icon,
  Loading03Icon,
  PencilEdit01Icon,
  Tick02Icon,
  TickDouble02Icon,
  WhatsappIcon,
} from "@hugeicons/core-free-icons";
import {
  BILLING_PLANS,
  formatNgn,
  type BankTransferSession,
  type BillingPlanId,
} from "@/lib/billing";
import {
  buildSponsorRequestMessage,
  SPONSOR_RECIPIENTS,
  type SponsorRecipientId,
} from "@/lib/brand";
import { triggerHaptic } from "@/lib/haptics";

interface AskSponsorViewProps {
  planId: BillingPlanId;
  transfer: BankTransferSession | null;
  loadingTransfer: boolean;
  transferError: string | null;
  studyContext: string;
  hapticsOn: boolean;
  onBack: () => void;
  onRetryTransfer: () => void;
}

function formatClock(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

function getDurationLabel(planId: BillingPlanId): string {
  if (planId === "monthly") return "1 month";
  if (planId === "quarterly") return "3 months";
  return "1 year";
}

export function AskSponsorView({
  planId,
  transfer,
  loadingTransfer,
  transferError,
  studyContext,
  hapticsOn,
  onBack,
  onRetryTransfer,
}: AskSponsorViewProps) {
  const [recipient, setRecipient] = useState<SponsorRecipientId>("mum");
  const [isEditing, setIsEditing] = useState(false);
  const [customDraft, setCustomDraft] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const plan = BILLING_PLANS[planId];
  const origin =
    typeof window !== "undefined" ? window.location.origin : "";
  const validTransfer =
    transfer && transfer.planId === planId ? transfer : null;
  const expiresClock = validTransfer ? formatClock(validTransfer.expiresAt) : "";
  const payUrl =
    validTransfer && origin ? `${origin}/pay/${validTransfer.reference}` : null;

  const generatedMessage = useMemo(
    () =>
      buildSponsorRequestMessage({
        recipient,
        studyContext,
        amountText: formatNgn(plan.amountNgn),
        durationLabel: getDurationLabel(planId),
        transfer: validTransfer
          ? {
              accountNumber: validTransfer.accountNumber,
              bankName: validTransfer.bankName,
              accountName: validTransfer.accountName,
              expiresClock,
            }
          : null,
        payUrl,
      }),
    [
      expiresClock,
      payUrl,
      plan.amountNgn,
      planId,
      recipient,
      studyContext,
      validTransfer,
    ]
  );

  const finalMessage = customDraft !== null ? customDraft : generatedMessage;
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(finalMessage)}`;

  const handleSelectRecipient = (next: SponsorRecipientId) => {
    triggerHaptic("tap", hapticsOn);
    setRecipient(next);
    setCustomDraft(null);
    setIsEditing(false);
  };

  const handleToggleCustomize = () => {
    triggerHaptic("tap", hapticsOn);
    if (isEditing) {
      setIsEditing(false);
      return;
    }
    if (customDraft === null) {
      setCustomDraft(generatedMessage);
    }
    setIsEditing(true);
  };

  const handleReset = () => {
    triggerHaptic("tap", hapticsOn);
    setCustomDraft(null);
    setIsEditing(false);
  };

  const handleCopy = async () => {
    triggerHaptic("tap", hapticsOn);
    try {
      await navigator.clipboard.writeText(finalMessage);
      setCopied(true);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked on insecure context
    }
  };

  return (
    <motion.div
      key="ask-sponsor-view"
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 14 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      className="relative flex min-h-[100dvh] flex-col overflow-hidden bg-paper text-ink"
    >
      <div
        className="pointer-events-none fixed -bottom-20 -right-14 h-[280px] w-[300px] rounded-full blur-[90px] opacity-55 accent-transition"
        style={{ background: "var(--accent-glow)" }}
        aria-hidden="true"
      />

      <main className="relative z-10 mx-auto w-full max-w-md flex-1 px-5 pt-6 pb-40">
        {/* Top bar */}
        <header className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              triggerHaptic("tap", hapticsOn);
              onBack();
            }}
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-hairline bg-surface-raised px-4 py-2 text-sm font-bold text-ink transition-transform active:scale-95"
          >
            <HugeiconsIcon icon={ArrowLeft01Icon} size={18} strokeWidth={2.1} />
            <span>Back</span>
          </button>

          <span className="text-[11px] font-extrabold tracking-widest text-muted-ink uppercase">
            Ask Someone to Pay
          </span>
        </header>

        <p className="mt-5 text-sm leading-relaxed text-muted-ink">
          Send them a temporary transfer account and payment link on WhatsApp.
          Once they pay {formatNgn(plan.amountNgn)}, Pro unlocks automatically
          in your app.
        </p>

        {/* Recipient chips */}
        <div className="mt-6">
          <p className="text-xs font-extrabold text-ink">Who are you asking?</p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {SPONSOR_RECIPIENTS.map((item) => {
              const active = recipient === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectRecipient(item.id)}
                  className={`relative rounded-full px-3.5 py-2 text-xs font-extrabold transition-colors ${
                    active
                      ? "text-on-accent"
                      : "border border-hairline bg-surface-raised text-ink hover:bg-chip"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="sponsor-recipient-pill"
                      transition={{
                        type: "spring",
                        stiffness: 420,
                        damping: 32,
                      }}
                      className="accent-transition absolute inset-0 rounded-full bg-accent"
                    />
                  )}
                  <span className="relative z-10">{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Live WhatsApp preview */}
        <div className="mt-6">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-extrabold text-ink">They will receive</p>
            <div className="flex items-center gap-2">
              {customDraft !== null && (
                <button
                  type="button"
                  onClick={handleReset}
                  className="text-[11px] font-bold text-muted-ink hover:text-ink"
                >
                  Reset
                </button>
              )}
              <button
                type="button"
                onClick={handleToggleCustomize}
                className="inline-flex items-center gap-1 rounded-full border border-hairline bg-surface-raised px-2.5 py-1 text-[11px] font-bold text-ink transition-colors hover:bg-chip"
              >
                <HugeiconsIcon icon={PencilEdit01Icon} size={12} />
                <span>{isEditing ? "Done" : "Customize"}</span>
              </button>
            </div>
          </div>

          <div
            data-squircle
            className="mt-2.5 overflow-hidden rounded-[22px] border border-hairline bg-[#EFEAE2]/75 p-3.5 dark:bg-[#0B141A]/85"
          >
            {isEditing ? (
              <textarea
                value={finalMessage}
                onChange={(e) => setCustomDraft(e.target.value)}
                rows={10}
                className="w-full resize-none rounded-[16px] bg-[#D9FDD3] p-3.5 text-[13px] leading-relaxed text-[#111B21] outline-none ring-2 ring-[#25D366]/60 dark:bg-[#005C4B] dark:text-[#E9EDEF]"
              />
            ) : (
              <div className="relative ml-auto max-w-[96%] rounded-[16px] rounded-tr-[4px] bg-[#D9FDD3] px-3.5 py-3 text-[13px] leading-relaxed break-words [overflow-wrap:anywhere] whitespace-pre-wrap text-[#111B21] shadow-xs dark:bg-[#005C4B] dark:text-[#E9EDEF]">
                <span>{finalMessage}</span>
                <span className="mt-1.5 flex items-center justify-end gap-1 text-[10px] font-medium text-[#667781] dark:text-[#99BEB7]">
                  <span>now</span>
                  <HugeiconsIcon
                    icon={TickDouble02Icon}
                    size={13}
                    className="text-[#53BDEB]"
                  />
                </span>
              </div>
            )}
          </div>

          {loadingTransfer && !validTransfer && (
            <p className="mt-2.5 flex items-center gap-1.5 text-[11px] font-semibold text-muted-ink">
              <HugeiconsIcon
                icon={Loading03Icon}
                size={13}
                className="animate-spin text-accent"
              />
              <span>Preparing temporary account and payment link...</span>
            </p>
          )}

          {transferError && !validTransfer && !loadingTransfer && (
            <div className="mt-2.5 flex items-center justify-between gap-2 rounded-[14px] border border-danger/30 bg-danger-tint px-3 py-2 text-[11px] font-semibold text-danger">
              <span>{transferError}</span>
              <button
                type="button"
                onClick={onRetryTransfer}
                className="shrink-0 underline"
              >
                Retry
              </button>
            </div>
          )}

          <p className="mt-2.5 text-[11px] leading-relaxed text-muted-ink">
            {validTransfer && expiresClock
              ? `Account number works until ${expiresClock} for this one-time payment. If it expires, they can generate a fresh one or pay by card using the link.`
              : "You can send the message now or wait a second for your live transfer account number to attach."}
          </p>
        </div>
      </main>

      {/* Pinned WhatsApp action footer */}
      <footer className="fixed bottom-0 left-1/2 z-30 w-full max-w-md -translate-x-1/2 bg-gradient-to-t from-paper via-paper/95 to-transparent px-5 pt-4 pb-5">
        <div className="space-y-2">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => triggerHaptic("tap", hapticsOn)}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#25D366] py-3.5 text-sm font-extrabold text-[#0B141A] shadow-sm transition-transform active:scale-[0.99]"
          >
            <HugeiconsIcon icon={WhatsappIcon} size={18} strokeWidth={2.2} />
            <span>Send on WhatsApp</span>
          </a>

          <button
            type="button"
            onClick={() => void handleCopy()}
            className="flex w-full items-center justify-center gap-1.5 py-2 text-xs font-bold text-muted-ink transition-colors hover:text-ink"
          >
            <HugeiconsIcon
              icon={copied ? Tick02Icon : Copy01Icon}
              size={14}
              strokeWidth={2.2}
            />
            <span>{copied ? "Copied message!" : "Copy message instead"}</span>
          </button>
        </div>
      </footer>
    </motion.div>
  );
}
