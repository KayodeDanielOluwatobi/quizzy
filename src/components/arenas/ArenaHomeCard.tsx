"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight01Icon } from "@hugeicons/core-free-icons";

interface ArenaTeaser {
  question: string;
  options: [string, string, string, string];
  answer: number;
}

interface ArenaCardPreset {
  badge: string;
  headline: string;
  subline: string;
  teasers: ArenaTeaser[];
}

// Teasers only. Live questions come from the arena rooms.
const SECONDARY_PRESET: ArenaCardPreset = {
  badge: "Live quiz race",
  headline: "Think you're fast? Prove it.",
  subline: "First correct answer takes the round.",
  teasers: [
    { question: "Powerhouse of the cell?", options: ["Nucleus", "Mitochondria", "Ribosome", "Golgi body"], answer: 1 },
    { question: "SI unit of force?", options: ["Joule", "Watt", "Newton", "Pascal"], answer: 2 },
    { question: "Plural of 'criterion'?", options: ["Criteria", "Criterions", "Criterias", "Criterion"], answer: 0 },
  ],
};

const MED_BIO_PRESET: ArenaCardPreset = {
  badge: "Live med & bio race",
  headline: "Think you're sharp? Prove it.",
  subline: "Race coursemates on live campus drills.",
  teasers: [
    { question: "Rate-limiting enzyme of glycolysis?", options: ["Hexokinase", "PFK-1", "Pyruvate kinase", "Aldolase"], answer: 1 },
    { question: "Primary pacemaker of the heart?", options: ["AV node", "Bundle of His", "SA node", "Purkinje fibers"], answer: 2 },
    { question: "Where does the urea cycle start?", options: ["Mitochondria", "Ribosome", "Golgi body", "Lysosome"], answer: 0 },
  ],
};

const ENG_TECH_PRESET: ArenaCardPreset = {
  badge: "Live eng & tech race",
  headline: "Think you're fast? Prove it.",
  subline: "Race campus rivals on live speed drills.",
  teasers: [
    { question: "SI unit of electrical inductance?", options: ["Farad", "Tesla", "Henry", "Weber"], answer: 2 },
    { question: "Time complexity of binary search?", options: ["O(n)", "O(log n)", "O(n²)", "O(1)"], answer: 1 },
    { question: "Stress divided by strain gives?", options: ["Young's modulus", "Shear force", "Torque", "Impulse"], answer: 0 },
  ],
};

const CAMPUS_GENERAL_PRESET: ArenaCardPreset = {
  badge: "Live campus race",
  headline: "Think you're sharp? Prove it.",
  subline: "First coursemate to answer takes the round.",
  teasers: [
    { question: "Nigeria's central banking body?", options: ["SEC", "CBN", "NDIC", "FIRS"], answer: 1 },
    { question: "Opportunity cost means?", options: ["Total cost", "Fixed cost", "Next best forgone", "Marginal cost"], answer: 2 },
    { question: "Author of 'Things Fall Apart'?", options: ["Chinua Achebe", "Wole Soyinka", "Cyprian Ekwensi", "Ben Okri"], answer: 0 },
  ],
};

const APTITUDE_PRESET: ArenaCardPreset = {
  badge: "Live aptitude race",
  headline: "Think you're sharp? Prove it.",
  subline: "First right answer takes the round.",
  teasers: [
    { question: "Next number: 2, 6, 18, 54, ...?", options: ["108", "144", "162", "180"], answer: 2 },
    { question: "Odd one out?", options: ["Cube", "Sphere", "Circle", "Cylinder"], answer: 2 },
    { question: "Nigeria's central banking body?", options: ["SEC", "CBN", "NDIC", "FIRS"], answer: 1 },
  ],
};

const MED_BIO_RE = /med|nurs|anat|physio|biochem|pharm|microbio|bio|dent|optom|radio|health|vet|botan|zool/i;
const ENG_TECH_RE = /eng|comp|soft|cyber|data|info|elec|mech|civil|petrol|metal|phys|math|stat|arch|surv|geol|min|indus|tech|chem/i;

function getArenaCardPreset(
  studyTrack?: string | null,
  department?: string | null
): ArenaCardPreset {
  if (studyTrack === "secondary") return SECONDARY_PRESET;
  if (studyTrack === "scholarship") return APTITUDE_PRESET;
  const dept = (department || "").trim();
  if (MED_BIO_RE.test(dept)) return MED_BIO_PRESET;
  if (ENG_TECH_RE.test(dept)) return ENG_TECH_PRESET;
  return CAMPUS_GENERAL_PRESET;
}

const THINK_MS = 2800;
const REVEAL_MS = 1800;

export function ArenaHomeCard({
  username,
  studyTrack,
  department,
  onPlay,
}: {
  username?: string | null;
  studyTrack?: string | null;
  department?: string | null;
  onPlay: () => void;
}) {
  const reduceMotion = useReducedMotion();
  const preset = getArenaCardPreset(studyTrack, department);
  const [{ index, revealed }, setStep] = useState({ index: 0, revealed: false });
  const safeIndex = index % preset.teasers.length;
  const teaser = preset.teasers[safeIndex];

  useEffect(() => {
    if (reduceMotion) return;
    const id = setTimeout(
      () =>
        setStep(
          revealed
            ? { index: (safeIndex + 1) % preset.teasers.length, revealed: false }
            : { index: safeIndex, revealed: true }
        ),
      revealed ? REVEAL_MS : THINK_MS
    );
    return () => clearTimeout(id);
  }, [safeIndex, revealed, reduceMotion, preset.teasers.length]);

  return (
    <motion.button
      type="button"
      onClick={onPlay}
      whileTap={reduceMotion ? undefined : { scale: 0.975 }}
      transition={{ type: "spring", stiffness: 320, damping: 24 }}
      aria-label="Play Quiz Arenas. Race other students to answer first and win 10 points and XP."
      data-squircle className="accent-transition relative block w-full overflow-hidden rounded-[26px] bg-accent p-4 text-left text-on-accent"
    >
      <span className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-2 rounded-full bg-paper px-3 py-1 text-[11px] font-extrabold text-ink">
          <span aria-hidden="true" className="h-2 w-2 rounded-full bg-accent motion-safe:animate-pulse" />
          {preset.badge}
        </span>
        <span className="font-display text-xs font-extrabold tabular-nums">+10 XP a win</span>
      </span>

      <span className="mt-3 block text-balance font-display text-[26px] leading-[1.1] font-extrabold tracking-tight">
        {preset.headline}
      </span>
      <span className="mt-1 block text-xs font-semibold">{preset.subline}</span>

      <span aria-hidden="true" className="mt-3 block rounded-2xl bg-paper p-3 text-ink">
        <span className="block h-1.5 overflow-hidden rounded-full bg-chip">
          <motion.span
            key={`${preset.badge}-${safeIndex}`}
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
