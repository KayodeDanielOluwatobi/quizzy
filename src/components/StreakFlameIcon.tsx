"use client";

import { useReducedMotion } from "framer-motion";
import { getStreakTier } from "@/lib/streaks";

interface StreakFlameIconProps {
  size?: number;
  className?: string;
  animated?: boolean;
  streakCount?: number;
  lit?: boolean;
}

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
  const useFrameAnim = canAnimate && Boolean(tier.animIconSrc);
  const src = useFrameAnim && tier.animIconSrc ? tier.animIconSrc : tier.iconSrc;
  const animClass = canAnimate
    ? useFrameAnim
      ? tier.animRotateClass || ""
      : "animate-sability-flame"
    : "";

  return (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img
      src={src}
      alt=""
      aria-hidden="true"
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className={`inline-block shrink-0 object-contain select-none transition-opacity duration-300 ${animClass} ${tier.filterClass} ${className}`}
    />
  );
}
