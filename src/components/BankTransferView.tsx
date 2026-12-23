"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowLeft01Icon,
  Clock01Icon,
  Copy01Icon,
  InformationCircleIcon,
  Loading03Icon,
  SecurityLockIcon,
  Tick02Icon,
  WhatsappIcon,
} from "@hugeicons/core-free-icons";
import { formatNgn, type BankTransferSession } from "@/lib/billing";
import { buildWhatsAppTransferDetailsUrl } from "@/lib/brand";
import { triggerHaptic } from "@/lib/haptics";

interface BankTransferViewProps {
  transfer: BankTransferSession;
  accessToken: string;
  hapticsOn: boolean;
  switchingToCard: boolean;
  regenerating: boolean;
  onClose: () => void;
  onConfirmed: (grantedUntil: string | null) => Promise<void>;
  onRegenerate: () => void;
  onUseCardInstead: () => void;
}

function formatCountdown(secondsLeft: number): string {
  const clamped = Math.max(0, Math.floor(secondsLeft));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function formatClock(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

export function BankTransferView({
  transfer,
  accessToken,
  hapticsOn,
  switchingToCard,
  regenerating,
  onClose,
  onConfirmed,
  onRegenerate,
  onUseCardInstead,
}: BankTransferViewProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [copiedField, setCopiedField] = useState<"account" | "amount" | null>(
    null
  );
  const [checking, setChecking] = useState(false);
  const [statusNote, setStatusNote] = useState<{
    tone: "info" | "error";
    text: string;
  } | null>(null);

  const pollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const silentTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const confirmedRef = useRef(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const expiresMs = new Date(transfer.expiresAt).getTime();
  const secondsLeft = Number.isFinite(expiresMs)
    ? Math.max(0, Math.floor((expiresMs - nowMs) / 1000))
    : 0;
  const expired = secondsLeft <= 0;
  const isTestMode = transfer.bankName.toLowerCase().includes("test");

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    return () => {
      if (pollTimerRef.current) clearInterval(pollTimerRef.current);
      if (silentTimerRef.current) clearInterval(silentTimerRef.current);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const checkOnce = useCallback(async (): Promise<
    "success" | "failed" | "pending"
  > => {
    if (confirmedRef.current) return "success";
    try {
      const res = await fetch(
        `/api/payments/verify?reference=${encodeURIComponent(transfer.reference)}`,
        {
          method: "GET",
          headers: { Authorization: `Bearer ${accessToken}` },
          cache: "no-store",
        }
      );
      const data = (await res.json().catch(() => ({}))) as {
        status?: string;
        grantedUntil?: string | null;
      };
      if (data.status === "success" && !confirmedRef.current) {
        confirmedRef.current = true;
        if (pollTimerRef.current) clearInterval(pollTimerRef.current);
        if (silentTimerRef.current) clearInterval(silentTimerRef.current);
        triggerHaptic("correct", hapticsOn);
        await onConfirmed(data.grantedUntil ?? null);
        return "success";
      }
      if (data.status === "failed") {
        return "failed";
      }
      return "pending";
    } catch {
      return "pending";
    }
  }, [accessToken, hapticsOn, onConfirmed, transfer.reference]);

  // Silent background check every 12s and immediately when returning from bank app
  useEffect(() => {
    if (expired) return;
    silentTimerRef.current = setInterval(() => {
      void checkOnce();
    }, 12_000);

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        setNowMs(Date.now());
        void checkOnce();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      if (silentTimerRef.current) clearInterval(silentTimerRef.current);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [checkOnce, expired]);

  const handleCopy = async (field: "account" | "amount", value: string) => {
    triggerHaptic("tap", hapticsOn);
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopiedField(null), 1800);
    } catch {
      setStatusNote({
        tone: "info",
        text: `Copy manually: ${value}`,
      });
    }
  };

  const handleSentMoney = async () => {
    triggerHaptic("tap", hapticsOn);
    if (checking || confirmedRef.current) return;
    setChecking(true);
    setStatusNote({
      tone: "info",
      text: "Checking for your transfer...",
    });

    const first = await checkOnce();
    if (first === "success") return;
    if (first === "failed") {
      setChecking(false);
      setStatusNote({
        tone: "error",
        text: "Paystack could not confirm this transfer. Try generating a new account or pay with card.",
      });
      return;
    }

    let attempts = 1;
    if (pollTimerRef.current) clearInterval(pollTimerRef.current);
    pollTimerRef.current = setInterval(() => {
      void (async () => {
        attempts += 1;
        const result = await checkOnce();
        if (result === "success") return;
        if (result === "failed") {
          if (pollTimerRef.current) clearInterval(pollTimerRef.current);
          setChecking(false);
          setStatusNote({
            tone: "error",
            text: "This transfer was not confirmed. Try again or use card/USSD.",
          });
          return;
        }
        if (attempts >= 15) {
          if (pollTimerRef.current) clearInterval(pollTimerRef.current);
          setChecking(false);
          setStatusNote({
            tone: "info",
            text: "Still waiting on your bank. Keep studying, your Pro pass turns on automatically as soon as Paystack receives it.",
          });
        }
      })();
    }, 4000);
  };

  const shareUrl = buildWhatsAppTransferDetailsUrl({
    planLabel: `the ${transfer.planLabel} on Sability`,
    amountText: formatNgn(transfer.amountNgn),
    accountNumber: transfer.accountNumber,
    bankName: transfer.bankName,
    accountName: transfer.accountName,
    expiresTimeText: formatClock(transfer.expiresAt),
  });

  return (
    <motion.div
      key="bank-transfer-view"
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 16 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      className="relative flex min-h-[100dvh] flex-col overflow-hidden bg-paper text-ink"
    >
      <div
        className="pointer-events-none fixed -bottom-20 -right-14 h-[280px] w-[300px] rounded-full blur-[90px] opacity-55 accent-transition"
        style={{ background: "var(--accent-glow)" }}
        aria-hidden="true"
      />

      <main className="relative z-10 mx-auto w-full max-w-md flex-1 px-5 pt-6 pb-48">
        {/* Top bar */}
        <header className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              triggerHaptic("tap", hapticsOn);
              onClose();
            }}
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-hairline bg-surface-raised px-4 py-2 text-sm font-bold text-ink transition-transform active:scale-95"
          >
            <HugeiconsIcon icon={ArrowLeft01Icon} size={18} strokeWidth={2.1} />
            <span>Close</span>
          </button>

          <span className="text-[11px] font-extrabold tracking-widest text-muted-ink uppercase">
            Bank Transfer
          </span>
        </header>

        {/* Amount + timer */}
        <div className="mt-6 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="font-display font-numeric text-[36px] leading-none font-extrabold tracking-tight text-ink">
              {formatNgn(transfer.amountNgn)}
            </p>
            <p className="mt-2 text-xs font-medium text-muted-ink">
              One-time payment · {transfer.planLabel} ({transfer.durationDays}{" "}
              days)
            </p>
          </div>

          <span
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-extrabold tabular-nums ${
              expired
                ? "border-danger/40 bg-danger-tint text-danger"
                : "border-accent/45 bg-accent-tint/70 text-ink"
            }`}
          >
            <HugeiconsIcon icon={Clock01Icon} size={13} strokeWidth={2.2} />
            <span>
              {expired ? "Expired" : `${formatCountdown(secondsLeft)} left`}
            </span>
          </span>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-muted-ink">
          Transfer{" "}
          <strong className="font-extrabold text-ink">
            exactly {formatNgn(transfer.amountNgn)}
          </strong>{" "}
          to this temporary Paystack account from any Nigerian bank app.
        </p>

        {isTestMode && (
          <div
            data-squircle
            className="mt-3 rounded-[16px] border border-accent/40 bg-accent-tint/55 px-3.5 py-2.5 text-[11.5px] leading-snug font-semibold text-ink"
          >
            Test Mode account: do not send real money from your bank app. Tap
            &ldquo;Pay with card or USSD instead&rdquo; below to use Paystack&apos;s
            free 1-click test simulator.
          </div>
        )}

        {/* Account details card */}
        <div
          data-squircle
          className="mt-5 space-y-3 rounded-[22px] border border-hairline bg-surface-raised p-4"
        >
          <div
            data-squircle
            className="flex items-center justify-between gap-3 rounded-[16px] border border-hairline bg-paper p-3.5"
          >
            <div className="min-w-0">
              <p className="text-[10px] font-extrabold tracking-widest text-muted-ink uppercase">
                Account number
              </p>
              <p className="mt-1 font-display font-numeric text-[23px] leading-none font-extrabold tracking-wider text-ink">
                {transfer.accountNumber}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleCopy("account", transfer.accountNumber)}
              className="accent-transition inline-flex shrink-0 items-center gap-1.5 rounded-full bg-accent px-3.5 py-2 text-xs font-extrabold text-on-accent transition-transform active:scale-95"
            >
              <HugeiconsIcon
                icon={copiedField === "account" ? Tick02Icon : Copy01Icon}
                size={14}
                strokeWidth={2.4}
              />
              <span>{copiedField === "account" ? "Copied" : "Copy"}</span>
            </button>
          </div>

          <div className="divide-y divide-hairline px-1 text-sm">
            <div className="flex items-center justify-between gap-3 py-2.5">
              <span className="text-xs font-medium text-muted-ink">
                Bank name
              </span>
              <span className="inline-flex items-center gap-1.5 font-extrabold text-ink">
                <span
                  aria-hidden="true"
                  className="h-2 w-2 rounded-full bg-accent"
                />
                {transfer.bankName}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3 py-2.5">
              <span className="text-xs font-medium text-muted-ink">
                Account name
              </span>
              <span className="truncate font-extrabold text-ink">
                {transfer.accountName}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3 py-2.5">
              <span className="text-xs font-medium text-muted-ink">
                Exact amount
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="font-display font-extrabold tabular-nums text-ink">
                  {formatNgn(transfer.amountNgn)}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    void handleCopy("amount", String(transfer.amountNgn))
                  }
                  className="rounded-full border border-hairline bg-paper px-2.5 py-1 text-[11px] font-bold text-ink transition-colors hover:bg-chip active:scale-95"
                >
                  {copiedField === "amount" ? "Copied" : "Copy"}
                </button>
              </span>
            </div>
          </div>
        </div>

        {/* Info notice */}
        <div
          data-squircle
          className="mt-4 flex items-start gap-2.5 rounded-[16px] border border-hairline bg-surface px-3.5 py-3 text-xs leading-relaxed text-muted-ink"
        >
          <HugeiconsIcon
            icon={InformationCircleIcon}
            size={16}
            className="mt-0.5 shrink-0 text-accent"
          />
          <span>
            Send it in one transfer. Pro unlocks automatically, usually under a
            minute, even if you close this screen.
          </span>
        </div>

        {/* 3 quick steps */}
        <ol className="mt-4 space-y-2.5 text-xs text-muted-ink">
          <li className="flex items-center gap-2.5">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-chip text-[11px] font-extrabold text-ink">
              1
            </span>
            <span>
              Tap <strong className="text-ink">Copy</strong> above and open your
              bank app (OPay, PalmPay, Kuda, GTB, etc.).
            </span>
          </li>
          <li className="flex items-center gap-2.5">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-chip text-[11px] font-extrabold text-ink">
              2
            </span>
            <span>
              Select <strong className="text-ink">{transfer.bankName}</strong>{" "}
              and transfer{" "}
              <strong className="text-ink">
                {formatNgn(transfer.amountNgn)}
              </strong>
              .
            </span>
          </li>
          <li className="flex items-center gap-2.5">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-chip text-[11px] font-extrabold text-ink">
              3
            </span>
            <span>Pro turns on automatically as soon as it arrives.</span>
          </li>
        </ol>

        {statusNote && (
          <div
            role={statusNote.tone === "error" ? "alert" : "status"}
            className={`mt-4 flex items-center justify-center gap-2 rounded-[14px] border px-4 py-3 text-center text-xs font-semibold ${
              statusNote.tone === "error"
                ? "border-danger/35 bg-danger-tint text-danger"
                : "border-accent/40 bg-accent-tint/55 text-ink"
            }`}
          >
            {checking && (
              <HugeiconsIcon
                icon={Loading03Icon}
                size={15}
                className="shrink-0 animate-spin"
              />
            )}
            <span>{statusNote.text}</span>
          </div>
        )}
      </main>

      {/* Pinned action stack */}
      <footer className="fixed bottom-0 left-1/2 z-30 w-full max-w-md -translate-x-1/2 bg-gradient-to-t from-paper via-paper/95 to-transparent px-5 pt-4 pb-5">
        <div className="space-y-2">
          <div className="glass-light rounded-full p-1.5">
            {expired ? (
              <button
                type="button"
                disabled={regenerating}
                onClick={onRegenerate}
                className="accent-transition flex w-full items-center justify-center gap-2 rounded-full bg-accent py-3.5 text-sm font-extrabold text-on-accent shadow-sm disabled:opacity-65"
              >
                {regenerating && (
                  <HugeiconsIcon
                    icon={Loading03Icon}
                    size={16}
                    className="animate-spin"
                  />
                )}
                <span>
                  {regenerating
                    ? "Generating account..."
                    : "Generate new account number"}
                </span>
              </button>
            ) : (
              <button
                type="button"
                disabled={checking}
                onClick={() => void handleSentMoney()}
                className="accent-transition flex w-full items-center justify-center gap-2 rounded-full bg-accent py-3.5 text-sm font-extrabold text-on-accent shadow-sm disabled:opacity-75"
              >
                {checking && (
                  <HugeiconsIcon
                    icon={Loading03Icon}
                    size={16}
                    className="animate-spin"
                  />
                )}
                <span>
                  {checking
                    ? "Checking for your transfer..."
                    : "I've sent the money"}
                </span>
              </button>
            )}
          </div>

          <div className="flex items-center justify-center gap-4 pt-0.5 text-xs font-bold">
            <a
              href={shareUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-ink hover:opacity-75"
            >
              <HugeiconsIcon
                icon={WhatsappIcon}
                size={15}
                className="text-accent"
              />
              <span>Ask someone else to pay</span>
            </a>
            <span className="text-hairline">|</span>
            <button
              type="button"
              disabled={switchingToCard}
              onClick={onUseCardInstead}
              className="inline-flex items-center gap-1.5 text-muted-ink hover:text-ink disabled:opacity-50"
            >
              {switchingToCard && (
                <HugeiconsIcon
                  icon={Loading03Icon}
                  size={12}
                  className="animate-spin"
                />
              )}
              <span>Card / USSD</span>
            </button>
          </div>

          <p className="flex items-center justify-center gap-1.5 text-[11px] font-medium text-muted-ink">
            <HugeiconsIcon icon={SecurityLockIcon} size={12} />
            <span>Secured by Paystack</span>
          </p>
        </div>
      </footer>
    </motion.div>
  );
}
