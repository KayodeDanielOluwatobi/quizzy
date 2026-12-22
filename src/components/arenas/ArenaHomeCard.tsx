"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight01Icon } from "@hugeicons/core-free-icons";

// Teasers only. Live questions come from the arena rooms.
const TEASERS = [
  { question: "Powerhouse of the cell?", options: ["Nucleus", "Mitochondria", "Ribosome", "Golgi body"], answer: 1 },
  { question: "SI unit of force?", options: ["Joule", "Watt", "Newton", "Pascal"], answer: 2 },
  { question: "Plural of 'criterion'?", options: ["Criteria", "Criterions", "Criterias", "Criterion"], answer: 0 },
];

const THINK_MS = 2800;
const REVEAL_MS = 1800;

export function ArenaHomeCard({ username, onPlay }: { username?: string | null; onPlay: () => void }) {
  const reduceMotion = useReducedMotion();
  const [{ index, revealed }, setStep] = useState({ index: 0, revealed: false });
  const teaser = TEASERS[index];

  useEffect(() => {
    if (reduceMotion) return;
    const id = setTimeout(
      () => setStep(revealed ? { index: (index + 1) % TEASERS.length, revealed: false } : { index, revealed: true }),
      revealed ? REVEAL_MS : THINK_MS
    );
    return () => clearTimeout(id);
  }, [index, revealed, reduceMotion]);

  return (
    <motion.button
      type="button"
      onClick={onPlay}
      whileTap={reduceMotion ? undefined : { scale: 0.975 }}
      transition={{ type: "spring", stiffness: 320, damping: 24 }}
      aria-label="Play Quiz Arenas. Race other students to answer first and win 10 points and XP."
      className="accent-transition relative block w-full overflow-hidden rounded-[26px] bg-accent p-4 text-left text-on-accent"
    >
      <span className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-2 rounded-full bg-paper px-3 py-1 text-[11px] font-extrabold text-ink">
          <span aria-hidden="true" className="h-2 w-2 rounded-full bg-accent motion-safe:animate-pulse" />
          Live quiz race
        </span>
        <span className="font-display text-xs font-extrabold tabular-nums">+10 XP a win</span>
      </span>

      <span className="mt-3 block text-balance font-display text-[26px] leading-[1.1] font-extrabold tracking-tight">
        Think you&apos;re fast? Prove it.
      </span>
      <span className="mt-1 block text-xs font-semibold">First correct answer takes the round.</span>

      <span aria-hidden="true" className="mt-3 block rounded-2xl bg-paper p-3 text-ink">
        <span className="block h-1.5 overflow-hidden rounded-full bg-chip">
          <motion.span
            key={index}
            initial={{ scaleX: 1 }}
            animate={{ scaleX: reduceMotion ? 0.65 : 0 }}
            transition={{ duration: reduceMotion ? 0 : THINK_MS / 1000, ease: "linear" }}
            className="block h-full origin-left rounded-full bg-accent"
          />
        </span>
        <span className="mt-2 block font-display text-[15px] font-bold">{teaser.question}</span>
        <span className="mt-2 grid grid-cols-2 gap-1.5">
          {teaser.options.map((option, i) => {
            const right = revealed && i === teaser.answer;
            return (
              <span
                key={option}
                className={`flex min-w-0 items-center gap-1.5 rounded-xl border border-b-[3px] px-2 py-1.5 text-xs font-bold transition-colors ${
                  right ? "border-accent bg-accent text-on-accent" : "border-hairline bg-surface-raised"
                }`}
              >
                <span className="font-display font-extrabold">{right ? "✓" : "ABCD"[i]}</span>
                <span className="truncate">{option}</span>
              </span>
            );
          })}
        </span>
      </span>

      <span className="mt-3 flex min-h-12 items-center justify-between gap-3 rounded-full bg-paper py-1.5 pr-1.5 pl-5 text-ink">
        <span className="min-w-0 truncate text-sm font-extrabold">
          {username ? `Play as @${username}` : "Claim @handle and play"}
        </span>
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent text-on-accent">
          <HugeiconsIcon icon={ArrowRight01Icon} size={18} />
        </span>
      </span>
    </motion.button>
  );
}
