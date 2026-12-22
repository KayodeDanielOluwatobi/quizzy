"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowLeft01Icon, BookOpen01Icon } from "@hugeicons/core-free-icons";
import { ChemText } from "@/components/ChemText";
import type { AiFeedbackResponse } from "@/types/quiz";

interface FeedbackSheetProps {
  feedback: AiFeedbackResponse | undefined;
  isLoading: boolean;
  isCorrect: boolean;
  onContinue: () => void;
  onPrev?: () => void;
  canGoPrev?: boolean;
  onStudyTopic?: () => void;
}

export function FeedbackSheet({
  feedback,
  isLoading,
  isCorrect,
  onContinue,
  onPrev,
  canGoPrev = false,
  onStudyTopic,
}: FeedbackSheetProps) {
  const [showDebug, setShowDebug] = useState(false);
  const lastTapRef = useRef(0);

  useEffect(() => {
    if (!showDebug) return;
    const id = setTimeout(() => setShowDebug(false), 2400);
    return () => clearTimeout(id);
  }, [showDebug]);

  const resolvedProvider =
    feedback?.provider ??
    (feedback?.source === "companion-fallback" ? "fallback" : undefined);

  const dotColorClass =
    resolvedProvider === "groq"
      ? "bg-emerald-500"
      : resolvedProvider === "gemini"
        ? "bg-blue-500"
        : "bg-muted-ink/70";

  const handleOpenerTap = () => {
    const now = Date.now();
    if (now - lastTapRef.current <= 320) {
      setShowDebug((prev) => !prev);
      lastTapRef.current = 0;
    } else {
      lastTapRef.current = now;
    }
  };

  return (
    <motion.div
      initial={{ y: 40, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: 40, opacity: 0 }}
      transition={{ type: "spring", stiffness: 300, damping: 30 }}
      className="fixed bottom-3 left-1/2 z-30 w-[calc(100%-1.5rem)] max-w-md -translate-x-1/2"
    >
      {/* Subtle ambient glow behind glass sheet */}
      <div
        className="feedback-sheet-glow pointer-events-none absolute -inset-2 -z-10 rounded-[32px] blur-xl"
        style={{
          background: isCorrect
            ? "var(--accent-glow)"
            : "rgba(255, 106, 43, 0.22)",
        }}
        aria-hidden="true"
      />

      <div className="glass-sheet relative flex max-h-[48dvh] flex-col rounded-[26px] p-5">
        {!isLoading && feedback && resolvedProvider && (
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute top-3.5 right-4 h-1 w-1 rounded-full opacity-40 ${dotColorClass}`}
          />
        )}

        <div className="custom-scrollbar flex-1 overflow-y-auto pr-1">
          {isLoading && !feedback ? (
            <div className="flex items-center gap-2 py-4">
              <span className="h-2 w-2 animate-bounce rounded-full bg-ink [animation-delay:-0.2s]" />
              <span className="h-2 w-2 animate-bounce rounded-full bg-ink [animation-delay:-0.1s]" />
              <span className="h-2 w-2 animate-bounce rounded-full bg-ink" />
            </div>
          ) : (
            <div className="space-y-2.5">
              <h3
                onClick={handleOpenerTap}
                className="font-display cursor-default select-none text-[20px] font-extrabold leading-snug text-ink"
              >
                {feedback?.opener ||
                  (isCorrect ? "omoooo, you got it sha 🌚" : "no nauuu 😭")}
              </h3>
              <AnimatePresence>
                {showDebug && resolvedProvider && (
                  <motion.div
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    className="inline-flex items-center gap-1.5 rounded-full bg-chip px-2.5 py-0.5 text-[10px] font-bold text-muted-ink tabular-nums"
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${dotColorClass}`} />
                    <span>
                      {resolvedProvider}
                      {typeof feedback?.latencyMs === "number"
                        ? ` · ${feedback.latencyMs}ms`
                        : ""}
                    </span>
                  </motion.div>
                )}
              </AnimatePresence>
              <p className="text-[15px] leading-relaxed text-ink/85">
                <ChemText text={feedback?.feedback || ""} />
              </p>
              {feedback?.keyTakeaway && (
                <p className="pt-0.5 text-[14px] font-bold leading-snug text-ink">
                  Key takeaway: <ChemText text={feedback.keyTakeaway} />
                </p>
              )}
            </div>
          )}
        </div>

        <div className="mt-4 flex shrink-0 items-center gap-2.5">
          {onPrev && (
            <button
              type="button"
              disabled={!canGoPrev}
              onClick={onPrev}
              aria-label="Previous question"
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-hairline bg-surface-raised text-ink transition-transform active:scale-95 disabled:opacity-40"
            >
              <HugeiconsIcon icon={ArrowLeft01Icon} size={18} />
            </button>
          )}

          {onStudyTopic && (
            <button
              type="button"
              onClick={onStudyTopic}
              className="inline-flex items-center justify-center gap-1.5 rounded-full border border-hairline bg-surface-raised px-4 py-3.5 text-sm font-bold text-ink transition-transform active:scale-95"
            >
              <HugeiconsIcon
                icon={BookOpen01Icon}
                size={16}
                className="text-accent"
              />
              <span>Study</span>
            </button>
          )}

          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={onContinue}
            className="accent-transition flex-1 rounded-full bg-accent py-3.5 text-[15px] font-bold text-on-accent shadow-sm"
          >
            Continue
          </motion.button>
        </div>
      </div>
    </motion.div>
  );
}
