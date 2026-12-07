"use client";

import { motion } from "framer-motion";
import { HugeiconsIcon } from "@hugeicons/react";
import { Tick02Icon, Cancel01Icon } from "@hugeicons/core-free-icons";
import { ChemText } from "@/components/ChemText";

interface OptionCardProps {
  letter: string;
  text: string;
  isSelected: boolean;
  isCorrectOpt: boolean;
  isChecked: boolean;
  onSelect: () => void;
}

export function OptionCard({
  letter,
  text,
  isSelected,
  isCorrectOpt,
  isChecked,
  onSelect,
}: OptionCardProps) {
  const isLong = text.length > 140;

  let cardClasses = "border-hairline bg-surface text-ink";
  let badgeClasses = "border-ink/20 bg-paper text-ink";

  if (isChecked) {
    if (isCorrectOpt) {
      cardClasses = "border-ink bg-accent-tint text-ink";
      badgeClasses = "border-ink bg-ink text-white";
    } else if (isSelected && !isCorrectOpt) {
      cardClasses = "border-danger bg-danger-tint text-danger";
      badgeClasses = "border-danger bg-danger text-white";
    } else {
      cardClasses = "border-hairline bg-surface/65 text-muted-ink opacity-70";
    }
  } else if (isSelected) {
    cardClasses = "border-ink bg-accent-tint text-ink";
    badgeClasses = "border-ink bg-ink text-white";
  }

  const animateState =
    isChecked && isSelected && !isCorrectOpt
      ? { x: [0, -6, 6, -4, 4, 0] }
      : isChecked && isCorrectOpt
        ? { scale: [1, 1.02, 1] }
        : { x: 0, scale: 1 };

  const animateDuration =
    isChecked && isSelected && !isCorrectOpt ? 0.3 : 0.2;

  return (
    <motion.button
      type="button"
      disabled={isChecked}
      onClick={onSelect}
      whileTap={isChecked ? undefined : { scale: 0.97 }}
      animate={animateState}
      transition={{ duration: animateDuration }}
      className={`accent-transition flex min-h-[56px] w-full items-start justify-between gap-3 rounded-[16px] border px-4 py-3.5 text-left ${cardClasses}`}
    >
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <span
          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-extrabold leading-none transition-colors ${badgeClasses}`}
        >
          {letter}
        </span>
        <span
          className={`min-w-0 flex-1 font-medium leading-[1.4] break-words ${
            isLong ? "pt-[3.5px] text-[15px]" : "pt-[3px] text-[16px]"
          }`}
        >
          <ChemText text={text} />
        </span>
      </div>

      {isChecked && isCorrectOpt && (
        <span className="mt-[5px] shrink-0 text-ink" aria-label="Correct option">
          <HugeiconsIcon icon={Tick02Icon} size={18} />
        </span>
      )}
      {isChecked && isSelected && !isCorrectOpt && (
        <span className="mt-[5px] shrink-0 text-danger" aria-label="Wrong option">
          <HugeiconsIcon icon={Cancel01Icon} size={18} />
        </span>
      )}
    </motion.button>
  );
}
