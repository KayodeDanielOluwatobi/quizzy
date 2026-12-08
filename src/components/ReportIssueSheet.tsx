"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { motion } from "framer-motion";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Cancel01Icon,
  Flag02Icon,
  Loading03Icon,
} from "@hugeicons/core-free-icons";
import { supabase } from "@/lib/supabase";
import { triggerHaptic } from "@/lib/haptics";

interface ReportIssueSheetProps {
  userId: string;
  userEmail: string | null;
  pageContext: string;
  hapticsEnabled: boolean;
  onClose: () => void;
  onSubmitted: () => void;
}

const CATEGORIES = [
  "Wrong answer / typo",
  "App bug",
  "Missing course",
  "Suggestion",
] as const;

export function ReportIssueSheet({
  userId,
  userEmail,
  pageContext,
  hapticsEnabled,
  onClose,
  onSubmitted,
}: ReportIssueSheetProps) {
  const [category, setCategory] = useState<string>(CATEGORIES[0]);
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (typeof document === "undefined") return null;

  const trimmed = message.trim();
  const canSubmit = trimmed.length >= 6 && !sending;

  const handleSubmit = async () => {
    if (!canSubmit) return;
    triggerHaptic("tap", hapticsEnabled);
    setSending(true);
    setErrorMsg(null);

    try {
      const { error } = await supabase.from("issue_reports").insert({
        user_id: userId,
        user_email: userEmail,
        category,
        message: trimmed.slice(0, 800),
        page_context: pageContext,
      });

      if (error) {
        setErrorMsg("Could not send report right now. Please try again.");
        setSending(false);
        return;
      }

      triggerHaptic("correct", hapticsEnabled);
      onSubmitted();
    } catch {
      setErrorMsg("Network error while sending report.");
      setSending(false);
    }
  };

  return createPortal(
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={sending ? undefined : onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
    >
      <motion.div
        initial={{ y: 20, opacity: 0, scale: 0.97 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        exit={{ y: 16, opacity: 0, scale: 0.97 }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="report-issue-title"
        className="w-full max-w-sm rounded-[26px] border border-hairline bg-surface-raised p-5 text-ink shadow-xl"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-accent-tint text-accent">
              <HugeiconsIcon icon={Flag02Icon} size={17} />
            </span>
            <div>
              <h2
                id="report-issue-title"
                className="font-display text-lg font-extrabold text-ink"
              >
                Report an issue
              </h2>
              <p className="text-[11px] text-muted-ink">
                Flag bugs, wrong questions, or ideas
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={sending}
            onClick={onClose}
            aria-label="Close"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-chip text-ink"
          >
            <HugeiconsIcon icon={Cancel01Icon} size={16} />
          </button>
        </div>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  triggerHaptic("tap", hapticsEnabled);
                  setCategory(cat);
                }}
                className={`rounded-full px-3 py-1.5 text-[11px] font-bold transition-colors ${
                  active
                    ? "bg-ink text-paper"
                    : "bg-chip text-ink hover:bg-ink/10"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <div className="mt-3.5">
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            maxLength={800}
            rows={4}
            placeholder="Tell us what happened (e.g. course code, question topic, or screen)..."
            className="w-full resize-none rounded-[14px] border border-hairline bg-paper px-3.5 py-3 text-xs font-medium leading-relaxed text-ink placeholder:text-muted-ink focus:border-ink focus:outline-none"
          />
          <p className="mt-1 text-right text-[10px] tabular-nums text-muted-ink">
            {trimmed.length}/800
          </p>
        </div>

        {errorMsg && (
          <p className="mt-2 rounded-[12px] bg-danger-tint px-3 py-2 text-xs font-semibold text-danger">
            {errorMsg}
          </p>
        )}

        <button
          type="button"
          disabled={!canSubmit}
          onClick={handleSubmit}
          className="accent-transition mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-accent py-3.5 text-sm font-extrabold text-on-accent shadow-xs transition-opacity disabled:opacity-45"
        >
          {sending && (
            <HugeiconsIcon
              icon={Loading03Icon}
              size={16}
              className="animate-spin"
            />
          )}
          <span>Send report</span>
        </button>
      </motion.div>
    </motion.div>,
    document.body
  );
}
