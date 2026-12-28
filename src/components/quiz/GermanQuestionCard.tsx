"use client";

import { motion } from "framer-motion";
import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import { ChemText } from "@/components/ChemText";
import type { GermanQuestion } from "@/types/quiz";

interface GermanQuestionCardProps {
  question: GermanQuestion;
  value: string;
  isChecked: boolean;
  isCorrect: boolean;
  onChange: (val: string) => void;
  onSubmit: () => void;
}

export function GermanQuestionCard({
  question,
  value,
  isChecked,
  isCorrect,
  onChange,
  onSubmit,
}: GermanQuestionCardProps) {
  const isSimpleTheory = /^\[Simple Theory\]\s*/i.test(question.question);
  const trimmed = value.trim();
  const matchesCanonicalExactly =
    trimmed.toLowerCase() === question.correct.trim().toLowerCase();

  const alternateForms = (question.acceptedAnswers || [])
    .filter(
      (alt) => alt.trim().toLowerCase() !== question.correct.trim().toLowerCase()
    )
    .slice(0, 2);

  let boxClasses =
    "border-hairline bg-surface text-ink focus-within:border-ink/60";
  if (isChecked) {
    boxClasses = isCorrect
      ? "border-ink bg-accent-tint text-ink"
      : "border-danger bg-danger-tint text-danger";
  }

  const animateState =
    isChecked && !isCorrect
      ? { x: [0, -6, 6, -4, 4, 0] }
      : isChecked && isCorrect
        ? { scale: [1, 1.015, 1] }
        : { x: 0, scale: 1 };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span
          className={`inline-flex items-center rounded-full border px-3 py-1 text-[11px] font-bold text-ink ${
            isSimpleTheory
              ? "border-accent/35 bg-accent-tint"
              : "border-hairline bg-chip"
          }`}
        >
          {isSimpleTheory
            ? "Simple Theory · Short answer"
            : "German · Fill in the gap"}
        </span>
        {question.hint && (
          <span className="text-[11px] font-semibold text-muted-ink">
            Hint: {question.hint}
          </span>
        )}
      </div>

      <motion.div
        animate={animateState}
        transition={{ duration: isChecked && !isCorrect ? 0.3 : 0.2 }}
        className={`accent-transition flex items-center gap-2 rounded-[16px] border px-4 py-3 ${boxClasses}`}
      >
        <input
          type="text"
          value={value}
          disabled={isChecked}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && trimmed.length > 0) {
              e.preventDefault();
              onSubmit();
            }
          }}
          placeholder={
            isSimpleTheory
              ? "Type the key term or answer..."
              : "Type your exact answer..."
          }
          aria-label="Fill in the gap answer"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          className="min-w-0 flex-1 bg-transparent text-[16px] font-semibold leading-[1.4] text-ink placeholder:font-medium placeholder:text-muted-ink/70 focus:outline-none disabled:cursor-default"
        />

        {!isChecked && value.length > 0 && (
          <button
            type="button"
            onClick={() => onChange("")}
            aria-label="Clear answer"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-chip text-muted-ink transition-colors hover:text-ink"
          >
            <HugeiconsIcon icon={Cancel01Icon} size={14} />
          </button>
        )}

        {isChecked && isCorrect && (
          <span className="shrink-0 text-ink" aria-label="Correct answer">
            <HugeiconsIcon icon={Tick02Icon} size={19} />
          </span>
        )}

        {isChecked && !isCorrect && (
          <span className="shrink-0 text-danger" aria-label="Incorrect answer">
            <HugeiconsIcon icon={Cancel01Icon} size={19} />
          </span>
        )}
      </motion.div>

      {isChecked && isCorrect && (
        <div className="rounded-[14px] border border-ink/20 bg-surface px-3.5 py-2.5 text-xs font-semibold text-ink">
          <span className="font-extrabold">Correct.</span>{" "}
          {!matchesCanonicalExactly && (
            <span className="text-muted-ink">
              Canonical:{" "}
              <span className="font-bold text-ink">
                <ChemText text={question.correct} />
              </span>
            </span>
          )}
        </div>
      )}

      {isChecked && !isCorrect && (
        <div className="space-y-1 rounded-[14px] border border-hairline bg-surface px-3.5 py-3 text-xs text-ink">
          <p className="font-bold">
            Correct answer:{" "}
            <span className="text-ink underline decoration-ink/30 underline-offset-2">
              <ChemText text={question.correct} />
            </span>
          </p>
          {alternateForms.length > 0 && (
            <p className="text-[11px] font-medium text-muted-ink">
              Also accepted: {alternateForms.join(" / ")}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
