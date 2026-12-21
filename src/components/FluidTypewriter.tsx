"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";

interface FluidTypewriterProps {
  text: string;
  active?: boolean;
  className?: string;
  showCursor?: boolean;
  hideCursorOnComplete?: boolean;
  onComplete?: () => void;
}

const FEATHER_WINDOW = 11;
const BASE_CHARS_PER_SEC = 26;

function smoothstep(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

function getSpeedFactor(char: string, prevChar: string): number {
  if (char === "\n") return 0.28;
  if (prevChar === "." || prevChar === "!" || prevChar === "?") return 0.34;
  if (prevChar === "," || prevChar === ";" || prevChar === ":") return 0.52;
  if (char === " ") return 0.92;
  return 1;
}

export function GradientCaret({ idle = false }: { idle?: boolean }) {
  const prefersReducedMotion = Boolean(useReducedMotion());

  return (
    <span
      aria-hidden="true"
      className={
        idle && !prefersReducedMotion ? "ag-caret ag-caret-idle" : "ag-caret"
      }
    />
  );
}

export function FluidTypewriter({
  text,
  active = true,
  className = "",
  showCursor = true,
  hideCursorOnComplete = false,
  onComplete,
}: FluidTypewriterProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const targetProgress = text.length + FEATHER_WINDOW;
  const [progress, setProgress] = useState<number>(() =>
    prefersReducedMotion ? targetProgress : 0
  );
  const completedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    if (!active) return;
    if (prefersReducedMotion) {
      const rafId = requestAnimationFrame(() => {
        setProgress(targetProgress);
        if (!completedRef.current) {
          completedRef.current = true;
          onCompleteRef.current?.();
        }
      });
      return () => cancelAnimationFrame(rafId);
    }

    let rafId = 0;
    let lastTime = performance.now();
    let current = 0;
    completedRef.current = false;

    const step = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;

      const idx = Math.min(text.length - 1, Math.max(0, Math.floor(current)));
      const ch = text.charAt(idx);
      const prev = idx > 0 ? text.charAt(idx - 1) : "";
      const speed = BASE_CHARS_PER_SEC * getSpeedFactor(ch, prev);

      current = Math.min(targetProgress, current + dt * speed);
      setProgress(current);

      if (current < targetProgress) {
        rafId = requestAnimationFrame(step);
      } else if (!completedRef.current) {
        completedRef.current = true;
        onCompleteRef.current?.();
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [text, active, prefersReducedMotion, targetProgress]);

  const handleTapSkip = () => {
    if (progress >= targetProgress) return;
    setProgress(targetProgress);
    if (!completedRef.current) {
      completedRef.current = true;
      onCompleteRef.current?.();
    }
  };

  const isDone = progress >= targetProgress;
  const settledEnd = isDone
    ? text.length
    : Math.max(0, Math.floor(progress - FEATHER_WINDOW));
  const revealEnd = isDone
    ? text.length
    : Math.min(text.length, Math.ceil(progress));

  const settledText = text.slice(0, settledEnd);
  const edgeText = text.slice(settledEnd, revealEnd);

  return (
    <span
      onClick={handleTapSkip}
      className={`whitespace-pre-line ${className}`}
    >
      <span>{settledText}</span>
      {!isDone &&
        edgeText.split("").map((ch, idx) => {
          const charIndex = settledEnd + idx;
          const raw = (progress - charIndex) / FEATHER_WINDOW;
          const eased = smoothstep(raw);
          const blurPx = (1 - eased) * 2.2;

          return (
            <span
              key={charIndex}
              style={{
                opacity: eased,
                filter: blurPx > 0.08 ? `blur(${blurPx.toFixed(2)}px)` : undefined,
                willChange: "opacity, filter",
              }}
            >
              {ch}
            </span>
          );
        })}
      {showCursor && (!isDone || !hideCursorOnComplete) && (
        <GradientCaret idle={isDone} />
      )}
    </span>
  );
}
