"use client";

import { motion } from "framer-motion";
import { ChemText } from "@/components/ChemText";
import type { AiFeedbackResponse } from "@/types/quiz";

interface FeedbackSheetProps {
  feedback: AiFeedbackResponse | undefined;
  isLoading: boolean;
  isCorrect: boolean;
  onContinue: () => void;
}

export function FeedbackSheet({
  feedback,
  isLoading,
  isCorrect,
  onContinue,
}: FeedbackSheetProps) {
  return (
    <motion.div
      initial={{ y: 40, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: 40, opacity: 0 }}
      transition={{ type: "spring", stiffness: 300, damping: 30 }}
      className="fixed bottom-3 left-1/2 z-30 w-[calc(100%-1.5rem)] max-w-md -translate-x-1/2"
    >
      {/* Warm ambient glow behind glass sheet */}
      <div
        className="pointer-events-none absolute -inset-4 -z-10 rounded-[36px] blur-2xl opacity-70"
        style={{
          background: isCorrect
            ? "var(--accent-glow)"
            : "rgba(255, 106, 43, 0.34)",
        }}
        aria-hidden="true"
      />

      <div className="glass-sheet flex max-h-[48dvh] flex-col rounded-[26px] p-5">
        <div className="custom-scrollbar flex-1 overflow-y-auto pr-1">
          {isLoading && !feedback ? (
            <div className="flex items-center gap-2 py-4">
              <span className="h-2 w-2 animate-bounce rounded-full bg-ink [animation-delay:-0.2s]" />
              <span className="h-2 w-2 animate-bounce rounded-full bg-ink [animation-delay:-0.1s]" />
              <span className="h-2 w-2 animate-bounce rounded-full bg-ink" />
            </div>
          ) : (
            <div className="space-y-2.5">
              <h3 className="font-display text-[20px] font-extrabold leading-snug text-ink">
                {feedback?.opener ||
                  (isCorrect ? "omoooo, you got it sha 🌚" : "no nauuu 😭")}
              </h3>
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

        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          onClick={onContinue}
          className="accent-transition mt-4 w-full shrink-0 rounded-full bg-accent py-3.5 text-[15px] font-bold text-on-accent shadow-sm"
        >
          Continue
        </motion.button>
      </div>
    </motion.div>
  );
}
