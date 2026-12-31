"use client";

import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { StreakFlameIcon } from "@/components/StreakFlameIcon";
import { getNextMilestone, getStreakTier } from "@/lib/streaks";
import { triggerHaptic } from "@/lib/haptics";

interface StreakCelebrationModalProps {
  streakCount: number;
  longestStreak: number;
  isMilestone: boolean;
  studentName: string;
  school?: string | null;
  pidginMode?: boolean;
  hapticsEnabled?: boolean;
  onClose: () => void;
}

const SPARKS = [
  { x: -46, y: -24, s: 7, d: 0.05 },
  { x: 48, y: -28, s: 6, d: 0.1 },
  { x: -58, y: 12, s: 5, d: 0.15 },
  { x: 56, y: 16, s: 7, d: 0.18 },
  { x: -24, y: -48, s: 5, d: 0.08 },
  { x: 26, y: -44, s: 6, d: 0.12 },
] as const;

export function StreakCelebrationModal({
  streakCount,
  longestStreak,
  isMilestone,
  studentName,
  pidginMode = false,
  hapticsEnabled = true,
  onClose,
}: StreakCelebrationModalProps) {
  const tier = getStreakTier(streakCount, true);
  const nextMilestone = getNextMilestone(streakCount);
  const progressPct =
    nextMilestone > 0
      ? Math.max(8, Math.min(100, Math.round((streakCount / nextMilestone) * 100)))
      : 100;
  const firstName = studentName.trim().split(/\s+/)[0] || "Scholar";

  if (typeof document === "undefined") return null;

  const headline = isMilestone
    ? pidginMode
      ? `${streakCount} days straight, ${firstName}!`
      : `${streakCount}-day milestone unlocked!`
    : streakCount === 1
      ? pidginMode
        ? `Day 1 don start, ${firstName}!`
        : `You're on the board, ${firstName}!`
      : pidginMode
        ? `No gree for anybody, ${firstName}!`
        : `Momentum locked in, ${firstName}!`;

  const subtext = isMilestone
    ? `${tier.label} tier unlocked. Keep going to hit ${nextMilestone} days.`
    : `${Math.max(0, nextMilestone - streakCount)} ${
        nextMilestone - streakCount === 1 ? "day" : "days"
      } away from your next ${nextMilestone}-day milestone.`;

  return createPortal(
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-5 backdrop-blur-xs"
      >
        <motion.div
          initial={{ scale: 0.86, opacity: 0, y: 24 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.92, opacity: 0, y: 12 }}
          transition={{ type: "spring", stiffness: 360, damping: 26 }}
          onClick={(e) => e.stopPropagation()}
          role="dialog"
          aria-modal="true"
          aria-label="Streak celebration"
          data-squircle
          className="relative w-full max-w-[330px] overflow-hidden rounded-[30px] border border-hairline bg-surface-raised p-6 text-center text-ink shadow-2xl"
        >
          {/* Tier glow halo */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-16 left-1/2 h-48 w-48 -translate-x-1/2 rounded-full blur-3xl opacity-45"
            style={{ background: tier.accentHex }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-1.5"
            style={{ background: tier.accentHex }}
          />

          <div className="relative z-10 flex flex-col items-center">
            {/* Animated flame + radiating sparks */}
            <div className="relative mt-1 flex h-24 w-24 items-center justify-center">
              <motion.div
                initial={{ scale: 0.7, opacity: 0 }}
                animate={{ scale: [0.95, 1.12, 0.98], opacity: [0.22, 0.4, 0.22] }}
                transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
                className="absolute inset-0 rounded-full"
                style={{ background: tier.accentHex }}
              />
              {SPARKS.map((sp, i) => (
                <motion.span
                  key={i}
                  initial={{ scale: 0, x: 0, y: 0, opacity: 0 }}
                  animate={{
                    scale: [0, 1.15, 0],
                    x: sp.x,
                    y: sp.y,
                    opacity: [0, 1, 0],
                  }}
                  transition={{
                    duration: 0.9,
                    delay: sp.d,
                    ease: "easeOut",
                  }}
                  className="pointer-events-none absolute rounded-full"
                  style={{
                    width: sp.s,
                    height: sp.s,
                    background: tier.accentHex,
                  }}
                />
              ))}
              <motion.div
                initial={{ scale: 0.4, rotate: -14 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: "spring", stiffness: 420, damping: 16, delay: 0.04 }}
                className="relative flex h-20 w-20 items-center justify-center rounded-full border-2 bg-surface-raised shadow-md"
                style={{ borderColor: tier.accentHex }}
              >
                <StreakFlameIcon size={54} streakCount={streakCount} lit />
              </motion.div>
            </div>

            <div className="mt-3 flex items-center gap-2">
              <span
                className={`rounded-full px-3 py-1 text-[10px] font-extrabold tracking-wider uppercase ${tier.badgeBgClass}`}
              >
                {tier.label} tier
              </span>
              <span className="rounded-full border border-hairline bg-chip px-2.5 py-1 text-[10px] font-extrabold text-ink tabular-nums">
                Best: {longestStreak}d
              </span>
            </div>

            <motion.div
              initial={{ scale: 0.75, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 380, damping: 22, delay: 0.08 }}
              className="mt-3 flex items-baseline justify-center gap-1.5"
            >
              <span className="font-display text-[58px] leading-none font-extrabold tracking-tight text-ink tabular-nums">
                {streakCount}
              </span>
              <span className="font-display text-sm font-extrabold tracking-wider text-muted-ink uppercase">
                {streakCount === 1 ? "day" : "days"}
              </span>
            </motion.div>

            <h2 className="mt-1.5 font-display text-lg leading-snug font-extrabold text-ink">
              {headline}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-muted-ink">
              {subtext}
            </p>

            {/* Progress bar to next milestone */}
            <div className="mt-4 w-full rounded-[16px] border border-hairline bg-paper p-3 text-left">
              <div className="flex items-center justify-between text-[10.5px] font-extrabold">
                <span className="text-muted-ink uppercase tracking-wide">
                  Next milestone
                </span>
                <span className="text-ink tabular-nums">
                  {streakCount} / {nextMilestone} days
                </span>
              </div>
              <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-chip">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${progressPct}%` }}
                  transition={{ type: "spring", stiffness: 200, damping: 24, delay: 0.16 }}
                  className="h-full rounded-full"
                  style={{ background: tier.accentHex }}
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                triggerHaptic("tap", hapticsEnabled);
                onClose();
              }}
              className="accent-transition mt-5 w-full rounded-full bg-accent py-3.5 text-sm font-extrabold text-on-accent shadow-sm transition-transform active:scale-[0.98]"
            >
              {pidginMode ? "Make we continue!" : "Let's keep going"}
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>,
    document.body
  );
}
