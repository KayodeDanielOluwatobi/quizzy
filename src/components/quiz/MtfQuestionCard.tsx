"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import { Tick02Icon, Cancel01Icon } from "@hugeicons/core-free-icons";
import { ChemText } from "@/components/ChemText";
import type { MtfAnswerMap, MtfQuestion } from "@/types/quiz";

interface MtfQuestionCardProps {
  question: MtfQuestion;
  selectedAnswer: MtfAnswerMap | undefined;
  isChecked: boolean;
  onSelect: (stmtIdx: number, val: "T" | "F") => void;
}

export function MtfQuestionCard({
  question,
  selectedAnswer,
  isChecked,
  onSelect,
}: MtfQuestionCardProps) {
  const picks = selectedAnswer || {};

  return (
    <div className="space-y-2.5">
      {question.options.map((stmt, idx) => {
        const userPick = picks[idx];
        const correctVal = question.correct[idx];
        const isRight = userPick === correctVal;
        const isSkipped = !userPick;

        let rowClass = "border-hairline bg-surface";
        if (isChecked) {
          if (isRight) rowClass = "border-ink bg-accent-tint";
          else if (isSkipped) rowClass = "border-hairline bg-chip/55";
          else rowClass = "border-danger bg-danger-tint";
        }

        return (
          <div
            key={idx}
            className={`flex flex-col gap-3 rounded-[16px] border p-3.5 transition-colors sm:flex-row sm:items-center sm:justify-between ${rowClass}`}
          >
            <div className="flex min-w-0 flex-1 items-start gap-2.5">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-chip text-[11px] font-extrabold leading-none text-ink">
                {String.fromCharCode(65 + idx)}
              </span>
              <div className="min-w-0 flex-1 space-y-1">
                <p className="pt-[1.5px] text-[15px] font-medium leading-[1.4] text-ink break-words">
                  <ChemText text={stmt} />
                </p>
                {isChecked && (
                  <p className="text-[11px] font-bold">
                    {isRight ? (
                      <span className="inline-flex items-center gap-1 text-ink">
                        <HugeiconsIcon icon={Tick02Icon} size={13} /> Right (+0.2)
                      </span>
                    ) : isSkipped ? (
                      <span className="text-muted-ink">
                        Skipped (0.0) · Correct:{" "}
                        {correctVal === "T" ? "True" : "False"}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-danger">
                        <HugeiconsIcon icon={Cancel01Icon} size={13} /> Wrong
                        (-0.2) · Correct: {correctVal === "T" ? "True" : "False"}
                      </span>
                    )}
                  </p>
                )}
              </div>
            </div>

            <div className="flex shrink-0 gap-1.5 self-end sm:self-center rounded-full bg-paper p-1 border border-hairline">
              {(["T", "F"] as const).map((val) => {
                const active = userPick === val;
                let btnClass = "text-muted-ink hover:text-ink";
                if (isChecked) {
                  if (active && isRight) btnClass = "bg-ink text-white";
                  else if (active && !isRight) btnClass = "bg-danger text-white";
                  else if (val === correctVal)
                    btnClass = "bg-ink/15 text-ink font-extrabold";
                } else if (active) {
                  btnClass = "bg-ink text-white";
                }

                return (
                  <button
                    key={val}
                    type="button"
                    disabled={isChecked}
                    onClick={() => onSelect(idx, val)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-all active:scale-95 ${btnClass}`}
                  >
                    {val === "T" ? "True" : "False"}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
