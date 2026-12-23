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
  onDark?: boolean;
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
  onDark = false,
}: StreakFlameIconProps) {
  const prefersReducedMotion = useReducedMotion();
  const tier = getStreakTier(streakCount, lit);
  const canAnimate = animated && !prefersReducedMotion && tier.id !== "unlit";
  const IconData = ICON_MAP[tier.iconVariant];
  const strokeColor =
    onDark && tier.id === "spark"
      ? "var(--streak-flame-on-dark)"
      : onDark && tier.id === "unlit"
        ? "rgba(255, 255, 255, 0.55)"
        : tier.strokeColor;
  const glowColor =
    onDark && tier.id === "spark"
      ? "color-mix(in srgb, var(--streak-flame-on-dark) 48%, transparent)"
      : tier.glowColor;

  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center select-none transition-opacity duration-300 ${
        tier.id === "unlit" ? "opacity-60" : ""
      } ${canAnimate ? "animate-sability-flame" : ""} ${className}`}
      style={{
        color: strokeColor,
        filter: glowColor
          ? `drop-shadow(0 0 6px ${glowColor})`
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
