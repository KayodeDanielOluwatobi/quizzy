"use client";

import { useReducedMotion } from "framer-motion";
import { HugeiconsIcon } from "@hugeicons/react";
import { Fire02Icon, Fire03Icon, FireIcon } from "@hugeicons/core-free-icons";
import { getStreakTier } from "@/lib/streaks";

interface StreakFlameIconProps {
  size?: number;
  className?: string;
  animated?: boolean;
  streakCount?: number;
  lit?: boolean;
}

const ICON_MAP = {
  fire1: FireIcon,
  fire2: Fire02Icon,
  fire3: Fire03Icon,
} as const;

export function StreakFlameIcon({
  size = 18,
  className = "",
  animated = true,
  streakCount = 7,
  lit = true,
}: StreakFlameIconProps) {
  const prefersReducedMotion = useReducedMotion();
  const tier = getStreakTier(streakCount, lit);
  const canAnimate = animated && !prefersReducedMotion && tier.id !== "unlit";
  const IconData = ICON_MAP[tier.iconVariant];

  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center select-none transition-opacity duration-300 ${
        tier.id === "unlit" ? "opacity-60" : ""
      } ${canAnimate ? "animate-sability-flame" : ""} ${className}`}
      style={{
        color: tier.strokeColor,
        filter: tier.glowColor
          ? `drop-shadow(0 0 6px ${tier.glowColor})`
          : undefined,
      }}
    >
      <HugeiconsIcon
        icon={IconData}
        size={size}
        strokeWidth={tier.strokeWidth}
      />
    </span>
  );
}
