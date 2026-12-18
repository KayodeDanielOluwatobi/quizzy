"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

interface FluidTypewriterProps {
  text: string;
  active?: boolean;
  className?: string;
  showCursor?: boolean;
  hideCursorOnComplete?: boolean;
  onComplete?: () => void;
}

function getCharDelayMs(char: string, prevChar: string): number {
  if (char === "\n") return 190;
  if (prevChar === "." || prevChar === "!" || prevChar === "?") return 210;
  if (prevChar === "," || prevChar === ";" || prevChar === ":") return 110;
  if (char === " ") return 22;
  return 16;
}

export function GradientCaret({ idle = false }: { idle?: boolean }) {
  const prefersReducedMotion = Boolean(useReducedMotion());

  return (
    <motion.span
      aria-hidden="true"
      className="relative ml-0.5 inline-block h-[1.12em] w-[3px] align-[-0.14em]"
      animate={
        idle && !prefersReducedMotion
          ? { opacity: [1, 0.35, 1] }
          : { opacity: 1 }
      }
      transition={
        idle && !prefersReducedMotion
          ? { duration: 1.1, repeat: Infinity, ease: "easeInOut" }
          : { duration: 0.15 }
      }
    >
      {/* Feathered coral-gold bottom tail glow */}
      <span
        className="pointer-events-none absolute -bottom-1 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full blur-[3px]"
        style={{
          background:
            "radial-gradient(circle, rgba(255,122,138,0.68) 0%, rgba(249,212,92,0.35) 55%, rgba(255,122,138,0) 100%)",
        }}
      />
      {/* Tapered vertical rainbow caret */}
      <span
        className="block h-full w-full rounded-t-full"
        style={{
          clipPath: "polygon(0% 0%, 100% 0%, 72% 100%, 28% 100%)",
          background:
            "linear-gradient(180deg, #5A9BFF 0%, #58B8FF 40%, #5CD68D 66%, #F9D45C 84%, rgba(255, 122, 138, 0.88) 100%)",
        }}
      />
    </motion.span>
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
  const [visibleCount, setVisibleCount] = useState<number>(() =>
    prefersReducedMotion ? text.length : 0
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
        setVisibleCount(text.length);
        if (!completedRef.current) {
          completedRef.current = true;
          onCompleteRef.current?.();
        }
      });
      return () => cancelAnimationFrame(rafId);
    }

    let rafId = 0;
    let lastTime = performance.now();
    let accumulator = 0;
    let current = 0;
    completedRef.current = false;

    const step = (now: number) => {
      const dt = Math.min(48, now - lastTime);
      lastTime = now;
      accumulator += dt;

      while (current < text.length) {
        const ch = text.charAt(current);
        const prev = current > 0 ? text.charAt(current - 1) : "";
        const needed = getCharDelayMs(ch, prev);
        if (accumulator < needed) break;
        accumulator -= needed;
        current += 1;
      }

      setVisibleCount(current);

      if (current < text.length) {
        rafId = requestAnimationFrame(step);
      } else if (!completedRef.current) {
        completedRef.current = true;
        onCompleteRef.current?.();
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [text, active, prefersReducedMotion]);

  const handleTapSkip = () => {
    if (visibleCount >= text.length) return;
    setVisibleCount(text.length);
    if (!completedRef.current) {
      completedRef.current = true;
      onCompleteRef.current?.();
    }
  };

  const isDone = visibleCount >= text.length;
  const shown = text.slice(0, visibleCount);
  // Split last 3 characters so incoming letters glide in softly like liquid ink
  const tailLen = isDone || prefersReducedMotion ? 0 : Math.min(3, shown.length);
  const settledText = shown.slice(0, shown.length - tailLen);
  const flowingTail = shown.slice(shown.length - tailLen);

  return (
    <span
      onClick={handleTapSkip}
      className={`whitespace-pre-line ${className}`}
    >
      <span>{settledText}</span>
      {flowingTail.split("").map((ch, idx) => {
        const depth = tailLen - idx;
        const opacity = depth === 1 ? 0.68 : depth === 2 ? 0.86 : 0.96;
        return (
          <span
            key={`${visibleCount - tailLen + idx}`}
            style={{
              opacity,
              transition: "opacity 90ms ease-out",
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
