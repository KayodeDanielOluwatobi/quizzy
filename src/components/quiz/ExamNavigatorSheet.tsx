"use client";

import { useMemo } from "react";
import { motion } from "framer-motion";
import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon, Flag02Icon } from "@hugeicons/core-free-icons";
import type { UserAnswerValue } from "@/types/quiz";

interface ExamNavigatorSheetProps {
  totalQuestions: number;
  currentIdx: number;
  userAnswers: Record<number, UserAnswerValue>;
  flaggedMap: Record<number, boolean>;
  isFinalizing: boolean;
  onSelectQuestion: (idx: number) => void;
  onFinishExam: () => void;
  onClose: () => void;
}

function isQuestionAnswered(val: UserAnswerValue | undefined): boolean {
  if (!val) return false;
  if (typeof val === "string") return val.trim().length > 0;
  return Object.keys(val).length > 0;
}

export function ExamNavigatorSheet({
  totalQuestions,
  currentIdx,
  userAnswers,
  flaggedMap,
  isFinalizing,
  onSelectQuestion,
  onFinishExam,
  onClose,
}: ExamNavigatorSheetProps) {
  const { answeredCount, flaggedCount, unansweredCount } = useMemo(() => {
    let answered = 0;
    let flagged = 0;
    for (let i = 0; i < totalQuestions; i++) {
      if (isQuestionAnswered(userAnswers[i])) answered++;
      if (flaggedMap[i]) flagged++;
    }
    return {
      answeredCount: answered,
      flaggedCount: flagged,
      unansweredCount: Math.max(0, totalQuestions - answered),
    };
  }, [totalQuestions, userAnswers, flaggedMap]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Question navigator"
    >
      <motion.div
        initial={{ y: 40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 40, opacity: 0 }}
        transition={{ type: "spring", stiffness: 320, damping: 32 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-t-[28px] border-t border-hairline bg-surface-raised p-5 pb-7 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-extrabold text-ink">
              Question map
            </h2>
            <p className="mt-0.5 text-xs font-semibold text-muted-ink tabular-nums">
              {answeredCount}/{totalQuestions} answered · {unansweredCount}{" "}
              left{flaggedCount > 0 ? ` · ${flaggedCount} flagged` : ""}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close question map"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-hairline bg-surface text-ink transition-transform active:scale-95"
          >
            <HugeiconsIcon icon={Cancel01Icon} size={16} />
          </button>
        </div>

        {/* Color-coded legend */}
        <div className="mt-3.5 flex flex-wrap items-center gap-3 text-[11px] font-semibold text-muted-ink">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-[4px] border border-accent bg-surface-raised ring-2 ring-accent/50" />
            <span>Current</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-[4px] border border-emerald-500/45 bg-emerald-500/18" />
            <span>Answered</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-[4px] border border-amber-500/55 bg-amber-500/20" />
            <span>Flagged</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-[4px] border border-hairline bg-chip" />
            <span>Unanswered</span>
          </span>
        </div>

        {/* Question number grid */}
        <div className="custom-scrollbar mt-4 grid max-h-[44dvh] grid-cols-5 gap-2 overflow-y-auto py-1 pr-1 sm:grid-cols-6">
          {Array.from({ length: totalQuestions }, (_, idx) => {
            const answered = isQuestionAnswered(userAnswers[idx]);
            const flagged = Boolean(flaggedMap[idx]);
            const isCurrent = idx === currentIdx;

            let toneClass =
              "border-hairline bg-chip text-muted-ink hover:text-ink";
            if (flagged) {
              toneClass =
                "border-amber-500/55 bg-amber-500/20 text-amber-700 dark:text-amber-300";
            } else if (answered) {
              toneClass =
                "border-emerald-500/45 bg-emerald-500/18 text-emerald-700 dark:text-emerald-300";
            }

            return (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  onSelectQuestion(idx);
                  onClose();
                }}
                aria-label={`Jump to question ${idx + 1}${answered ? ", answered" : ""}${flagged ? ", flagged" : ""}`}
                className={`relative flex h-10 items-center justify-center rounded-[12px] border text-xs font-extrabold tabular-nums transition-transform active:scale-95 ${toneClass} ${
                  isCurrent
                    ? "ring-2 ring-accent ring-offset-2 ring-offset-surface-raised"
                    : ""
                }`}
              >
                <span>{idx + 1}</span>
                {flagged && answered && (
                  <span
                    aria-hidden="true"
                    className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-emerald-500"
                  />
                )}
                {flagged && !answered && (
                  <HugeiconsIcon
                    icon={Flag02Icon}
                    size={9}
                    className="absolute right-1 top-1 opacity-75"
                  />
                )}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          disabled={isFinalizing}
          onClick={onFinishExam}
          className="accent-transition mt-5 w-full rounded-full bg-accent py-3.5 text-sm font-extrabold text-on-accent shadow-sm transition-transform active:scale-[0.98] disabled:opacity-50"
        >
          {isFinalizing ? "Submitting exam..." : "Finish & submit exam"}
        </button>
      </motion.div>
    </motion.div>
  );
}
