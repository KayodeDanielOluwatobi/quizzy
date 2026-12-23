"use client";

import { motion, useReducedMotion } from "framer-motion";
import { HugeiconsIcon } from "@hugeicons/react";
import { Loading03Icon, Timer01Icon } from "@hugeicons/core-free-icons";
import { ChemText } from "@/components/ChemText";
import { LETTERS, type ArenaRound } from "./types";

interface QuestionCardProps {
  round: ArenaRound;
  roundNumber: number | null;
  msLeft: number;
  sending: boolean;
  pickedIndex: number | null;
  wrongPicks: number[];
  winner: { handle: string; mine: boolean } | null;
  /** Board view or open keyboard: keep the clock, drop the bulk. */
  compact: boolean;
  onPick: (index: number) => void;
  onExpand?: () => void;
}

export function QuestionCard({
  round, roundNumber, msLeft, sending, pickedIndex, wrongPicks, winner, compact, onPick, onExpand,
}: QuestionCardProps) {
  const reduceMotion = useReducedMotion();
  const total = Math.max(1, Date.parse(round.ends_at) - Date.parse(round.starts_at));
  const fraction = Math.min(1, Math.max(0, msLeft / total));
  const seconds = Math.ceil(msLeft / 1000);
  const timedOut = seconds <= 0;
  const urgent = !timedOut && seconds < 5;
  const options = round.mode === "mcq" ? (round.options ?? []).slice(0, 4) : [];
  // Two columns only when every option is short enough to sit side by side.
  const twoColumns = options.every((o) => o.length <= 18);

  return (
    <motion.section
      aria-label="Live question"
      animate={urgent && !reduceMotion ? { scale: [1, 1.008, 1] } : { scale: 1 }}
      transition={urgent ? { duration: 1, repeat: Infinity } : { duration: 0.2 }}
      data-squircle className={`overflow-hidden rounded-[22px] border-2 bg-surface-raised ${urgent ? "border-danger" : "border-accent/45"}`}
    >
      {winner && (
        <motion.p
          initial={reduceMotion ? false : { y: -16, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="bg-accent px-3.5 py-1.5 text-center text-xs font-extrabold break-all text-on-accent"
        >
          {winner.mine ? "🏆 You got it first! +10 pts" : `🏆 ${winner.handle} got it first. This one is new!`}
        </motion.p>
      )}

      <div className="flex items-center justify-between gap-3 px-3.5 pt-3">
        <p className="text-[11px] font-extrabold text-muted-ink">
          <span className="arena-accent-ink">{round.mode === "mcq" ? "Speed MCQ" : "Fast-Type"}</span>
          {roundNumber ? <span className="tabular-nums"> · Question {roundNumber}</span> : null}
        </p>
        <p role="timer" aria-label={`${seconds} seconds left`} className={`flex items-center gap-1 font-display text-xl leading-none font-extrabold tabular-nums ${urgent ? "text-danger" : "text-ink"}`}>
          <HugeiconsIcon icon={Timer01Icon} size={16} />
          {Math.max(0, seconds)}s
        </p>
      </div>

      <div className="mx-3.5 mt-2 h-2 overflow-hidden rounded-full bg-chip">
        <div
          className={`h-full origin-left rounded-full transition-transform duration-200 ease-linear ${urgent ? "bg-danger" : "bg-accent"}`}
          style={{ transform: `scaleX(${fraction})` }}
        />
      </div>

      {compact && onExpand ? (
        <button type="button" onClick={onExpand} className="flex min-h-11 w-full items-center justify-between gap-3 px-3.5 py-2 text-left">
          <span className="arena-chem line-clamp-2 text-xs font-bold"><ChemText text={round.question_text} /></span>
          <span className="arena-accent-ink shrink-0 text-xs font-extrabold">Answer</span>
        </button>
      ) : (
        <div className="px-3.5 pt-2.5 pb-3.5">
          <p className={`arena-chem font-display leading-snug font-bold ${compact ? "text-sm" : "text-[17px]"}`}>
            <ChemText text={round.question_text} />
          </p>

          {options.length > 0 && (
            <div className={`mt-3 grid gap-2 ${twoColumns ? "grid-cols-2" : "grid-cols-1"}`}>
              {options.map((option, index) => {
                const picked = pickedIndex === index;
                const wrong = wrongPicks.includes(index);
                return (
                  <button
                    key={`${round.id}-${index}`}
                    type="button"
                    disabled={sending || timedOut || wrong}
                    // Keeps the keyboard open so the layout does not jump mid-tap.
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => onPick(index)}
                    className={`flex min-h-12 min-w-0 items-center gap-2 rounded-2xl border border-b-4 px-2.5 py-1.5 text-left text-sm font-bold transition-[transform,border-color] active:translate-y-0.5 active:border-b-2 ${
                      wrong ? "border-danger bg-danger-tint" : picked ? "border-accent bg-accent-tint" : "border-hairline bg-paper hover:border-accent"
                    } ${timedOut ? "opacity-50" : ""}`}
                  >
                    <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-display text-xs font-extrabold ${wrong ? "bg-danger text-paper" : "bg-accent text-on-accent"}`}>
                      {picked && sending ? <HugeiconsIcon icon={Loading03Icon} size={14} className="animate-spin" /> : LETTERS[index]}
                    </span>
                    <span className="arena-chem min-w-0 flex-1 leading-snug">
                      <ChemText text={option} />
                      {wrong && <span className="block text-[11px] text-danger">Not this one</span>}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {timedOut && (
            <p role="status" className="mt-2.5 text-center text-xs font-bold text-muted-ink">
              Time is up. Loading the next round…
            </p>
          )}
        </div>
      )}
    </motion.section>
  );
}
