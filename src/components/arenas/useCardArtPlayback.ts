"use client";

import { useEffect, useRef, useState } from "react";

export type CardArtPhase = "idle" | "intro" | "gentle";

export function useCardArtPlayback(introDurationMs: number) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const startedRef = useRef(false);
  const [phase, setPhase] = useState<CardArtPhase>("idle");
  const [inView, setInView] = useState(false);
  const [docHidden, setDocHidden] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncMotion = () => setReducedMotion(mq.matches);
    const raf = requestAnimationFrame(syncMotion);
    if (typeof mq.addEventListener === "function") {
      mq.addEventListener("change", syncMotion);
    } else if (typeof mq.addListener === "function") {
      mq.addListener(syncMotion);
    }

    const syncVisibility = () => setDocHidden(document.hidden);
    document.addEventListener("visibilitychange", syncVisibility);

    return () => {
      cancelAnimationFrame(raf);
      if (typeof mq.removeEventListener === "function") {
        mq.removeEventListener("change", syncMotion);
      } else if (typeof mq.removeListener === "function") {
        mq.removeListener(syncMotion);
      }
      document.removeEventListener("visibilitychange", syncVisibility);
    };
  }, []);

  useEffect(() => {
    const node = containerRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;

    let introTimer: number | undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        const visible = entry.isIntersecting;
        setInView(visible);
        if (visible && !startedRef.current && !reducedMotion) {
          startedRef.current = true;
          setPhase("intro");
          introTimer = window.setTimeout(() => {
            setPhase("gentle");
          }, introDurationMs);
        }
      },
      { threshold: 0.25 }
    );

    observer.observe(node);
    return () => {
      observer.disconnect();
      if (introTimer !== undefined) window.clearTimeout(introTimer);
    };
  }, [introDurationMs, reducedMotion]);

  const effectivePhase: CardArtPhase = reducedMotion ? "idle" : phase;
  const isPaused = !inView || docHidden || reducedMotion;

  return {
    containerRef,
    phase: effectivePhase,
    isPaused,
    reducedMotion,
  };
}
