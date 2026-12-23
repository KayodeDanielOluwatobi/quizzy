"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { HugeiconsIcon } from "@hugeicons/react";
import { Loading03Icon, Share01Icon } from "@hugeicons/core-free-icons";
import { StreakFlameIcon } from "@/components/StreakFlameIcon";
import { getNextMilestone, getStreakTier } from "@/lib/streaks";
import { shareStreakCard } from "@/lib/shareStreakImage";
import { track } from "@/lib/telemetry";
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

export function StreakCelebrationModal({
  streakCount,
  longestStreak,
  isMilestone,
  studentName,
  school,
  pidginMode = false,
  hapticsEnabled = true,
  onClose,
}: StreakCelebrationModalProps) {
  const [sharing, setSharing] = useState(false);
  const tier = getStreakTier(streakCount, true);
  const nextMilestone = getNextMilestone(streakCount);

  if (typeof document === "undefined") return null;

  const headline = isMilestone
    ? pidginMode
      ? `${streakCount} days straight! You too sharp`
      : `${streakCount}-day streak milestone!`
    : streakCount === 1
      ? pidginMode
        ? "Flame don light today!"
        : "Today's flame is lit!"
      : pidginMode
        ? "Streak still dey burn!"
        : "Streak extended!";

  const subtext = isMilestone
    ? `You unlocked ${tier.label} energy. Next milestone: ${nextMilestone} days.`
    : `Keep showing up daily. Personal best: ${longestStreak} ${
        longestStreak === 1 ? "day" : "days"
      }.`;

  const handleShare = async () => {
    triggerHaptic("tap", hapticsEnabled);
    setSharing(true);
    const res = await shareStreakCard({
      studentName,
      streakCount,
      longestStreak,
      school,
    });
    setSharing(false);
    if (res === "shared" || res === "downloaded") {
      track("streak_shared", {
        streak_count: streakCount,
        tier: tier.id,
        method: res,
      });
    }
  };

  return createPortal(
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 z-[70] flex items-center justify-center bg-black/55 p-5 backdrop-blur-xs"
      >
        <motion.div
          initial={{ scale: 0.88, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.92, opacity: 0, y: 12 }}
          transition={{ type: "spring", stiffness: 360, damping: 28 }}
          onClick={(e) => e.stopPropagation()}
          role="dialog"
          aria-modal="true"
          aria-label="Streak celebration"
          data-squircle className="relative w-full max-w-xs overflow-hidden rounded-[28px] border border-hairline bg-surface-raised p-6 text-center text-ink shadow-2xl"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-12 left-1/2 h-40 w-40 -translate-x-1/2 rounded-full blur-3xl opacity-35"
            style={{ background: tier.accentHex }}
          />

          <div className="relative z-10 flex flex-col items-center">
            <motion.div
              initial={{ scale: 0.5, rotate: -10 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: "spring", stiffness: 400, damping: 18, delay: 0.05 }}
              className="flex h-20 w-20 items-center justify-center"
            >
              <StreakFlameIcon size={58} streakCount={streakCount} lit />
            </motion.div>

            <span
              className={`mt-2 rounded-full px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider ${tier.badgeBgClass}`}
            >
              {tier.label} tier
            </span>

            <p className="mt-2 font-display text-5xl font-extrabold tabular-nums text-ink">
              {streakCount}
            </p>
            <h2 className="mt-1 font-display text-lg font-extrabold text-ink">
              {headline}
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-muted-ink">
              {subtext}
            </p>

            <div className="mt-5 flex w-full flex-col gap-2">
              <button
                type="button"
                disabled={sharing}
                onClick={handleShare}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-ink py-3 text-xs font-extrabold text-paper transition-opacity disabled:opacity-60"
              >
                <HugeiconsIcon
                  icon={sharing ? Loading03Icon : Share01Icon}
                  size={15}
                  className={sharing ? "animate-spin" : undefined}
                />
                <span>{sharing ? "Preparing card..." : "Share streak"}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic("tap", hapticsEnabled);
                  onClose();
                }}
                className="w-full rounded-full bg-chip py-3 text-xs font-bold text-ink transition-colors hover:bg-ink/10"
              >
                Keep going
              </button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>,
    document.body
  );
}
