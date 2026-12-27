"use client";

import { useEffect, useRef } from "react";
import { useReducedMotion } from "framer-motion";
import { triggerHaptic } from "@/lib/haptics";

export function EdgeTimerRing({
  active,
  progressPct,
  secondsLeft,
  hapticsEnabled = false,
}: {
  active: boolean;
  progressPct: number;
  secondsLeft: number | null;
  hapticsEnabled?: boolean;
}) {
  const reduceMotion = useReducedMotion();
  const lastHapticSecRef = useRef<number | null>(null);

  useEffect(() => {
    if (!active || secondsLeft == null) {
      lastHapticSecRef.current = null;
      return;
    }
    if (secondsLeft > 0 && secondsLeft <= 5 && lastHapticSecRef.current !== secondsLeft) {
      lastHapticSecRef.current = secondsLeft;
      triggerHaptic("tap", hapticsEnabled);
    }
  }, [active, secondsLeft, hapticsEnabled]);

  if (!active || secondsLeft == null) return null;

  const clamped = Math.max(0, Math.min(100, progressPct));
  const isRed = secondsLeft <= 5;
  const isAmber = !isRed && secondsLeft <= 10;
  const strokeColor = isRed ? "#EF4444" : isAmber ? "#F59E0B" : "var(--accent)";
  const perimeter = 400;
  const dashOffset = perimeter * (1 - clamped / 100);

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 z-30 ${
        isRed && !reduceMotion ? "animate-pulse" : ""
      }`}
    >
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="h-full w-full"
      >
        <rect
          x="0.5"
          y="0.5"
          width="99"
          height="99"
          rx="2"
          ry="2"
          fill="none"
          stroke={strokeColor}
          strokeWidth="1.2"
          strokeDasharray={perimeter}
          strokeDashoffset={dashOffset}
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          style={{
            transition: reduceMotion
              ? "stroke 200ms ease"
              : "stroke-dashoffset 180ms linear, stroke 250ms ease",
            opacity: isRed ? 0.95 : 0.85,
          }}
        />
      </svg>
    </div>
  );
}
