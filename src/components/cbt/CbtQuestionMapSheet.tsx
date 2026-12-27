"use client";

import { createPortal } from "react-dom";
import { motion, useReducedMotion } from "framer-motion";
import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon, Flag02Icon } from "@hugeicons/core-free-icons";

export interface CbtMapSubject {
  code: string;
  label: string;
  total: number;
  answered: number;
  flagged: number;
}

export function CbtQuestionMapSheet({
  open,
  subjects,
  activeSubjectIdx,
  activeQIdx,
  answers,
  flagged,
  onSelectSubject,
  onJump,
  onSubmitPrompt,
  onClose,
}: {
  open: boolean;
  subjects: CbtMapSubject[];
  activeSubjectIdx: number;
  activeQIdx: number;
  answers: Record<string, number>;
  flagged: Record<string, boolean>;
  onSelectSubject: (subjectIdx: number) => void;
  onJump: (subjectIdx: number, qIdx: number) => void;
  onSubmitPrompt: () => void;
  onClose: () => void;
}) {
  const reduceMotion = useReducedMotion();
  if (!open || typeof document === "undefined") return null;

  const activeSub = subjects[activeSubjectIdx];
  if (!activeSub) return null;

  const totalQs = subjects.reduce((s, x) => s + x.total, 0);
  const totalAns = subjects.reduce((s, x) => s + x.answered, 0);
  const totalFlag = subjects.reduce((s, x) => s + x.flagged, 0);

  return createPortal(
    <motion.div
      initial={reduceMotion ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      onClick={onClose}
      className="fixed inset-0 z-[70] flex items-end justify-center bg-black/55 p-3 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-label="Question Map"
    >
      <motion.div
        initial={reduceMotion ? false : { y: 36, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        onClick={(e) => e.stopPropagation()}
        data-squircle
        className="max-h-[82dvh] w-full max-w-md space-y-3.5 overflow-y-auto rounded-[26px] border border-hairline bg-paper p-5 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-extrabold text-ink">
              Question Map
            </h2>
            <p className="mt-0.5 text-xs font-semibold text-muted-ink tabular-nums">
              {totalAns}/{totalQs} answered · {Math.max(0, totalQs - totalAns)} left
              {totalFlag > 0 ? ` · ${totalFlag} flagged` : ""}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close question map"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-chip text-ink"
          >
            <HugeiconsIcon icon={Cancel01Icon} size={16} />
          </button>
        </div>

        {/* Subject tabs inside map */}
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5">
          {subjects.map((sub, idx) => {
            const active = idx === activeSubjectIdx;
            return (
              <button
                key={sub.code}
                type="button"
                onClick={() => onSelectSubject(idx)}
                className={`shrink-0 rounded-full border px-3 py-1.5 text-[11px] font-extrabold tabular-nums transition-colors ${
                  active
                    ? "border-ink bg-ink text-paper"
                    : "border-hairline bg-surface-raised text-ink"
                }`}
              >
                {sub.code} {sub.answered}/{sub.total}
              </button>
            );
          })}
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-muted-ink">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-[4px] border border-accent bg-surface-raised ring-2 ring-accent/50" />
            Current
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-[4px] border border-emerald-500/50 bg-emerald-500/20" />
            Answered
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-[4px] border border-amber-500/55 bg-amber-500/20" />
            Flagged
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-[4px] border border-hairline bg-chip" />
            Unanswered
          </span>
        </div>

        {/* Grid for active subject */}
        <div className="custom-scrollbar grid max-h-[38dvh] grid-cols-5 gap-2 overflow-y-auto p-1 sm:grid-cols-6">
          {Array.from({ length: activeSub.total }, (_, qIdx) => {
            const key = `${activeSub.code}:${qIdx}`;
            const isAns = typeof answers[key] === "number";
            const isFlag = Boolean(flagged[key]);
            const isCurr = qIdx === activeQIdx;
            let tone = "border-hairline bg-chip text-muted-ink hover:text-ink";
            if (isFlag) {
              tone = "border-amber-500/60 bg-amber-500/20 text-amber-700 dark:text-amber-300";
            } else if (isAns) {
              tone = "border-emerald-500/45 bg-emerald-500/18 text-emerald-700 dark:text-emerald-300";
            }
            return (
              <button
                key={key}
                type="button"
                onClick={() => {
                  onJump(activeSubjectIdx, qIdx);
                  onClose();
                }}
                className={`relative flex h-10 items-center justify-center rounded-[12px] border text-xs font-extrabold tabular-nums transition-transform active:scale-95 ${tone} ${
                  isCurr ? "ring-2 ring-accent ring-offset-2 ring-offset-paper" : ""
                }`}
              >
                {qIdx + 1}
                {isFlag && (
                  <HugeiconsIcon
                    icon={Flag02Icon}
                    size={9}
                    className="absolute top-1 right-1 opacity-80"
                  />
                )}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => {
            onClose();
            onSubmitPrompt();
          }}
          className="accent-transition min-h-12 w-full rounded-full bg-accent text-sm font-extrabold text-on-accent active:scale-[0.98]"
        >
          Finish &amp; submit exam
        </button>
      </motion.div>
    </motion.div>,
    document.body
  );
}
