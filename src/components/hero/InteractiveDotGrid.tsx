"use client";

import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
} from "react";

export interface InteractiveDotGridHandle {
  move: (clientX: number, clientY: number) => void;
  leave: () => void;
}

interface DotParticle {
  homeX: number;
  homeY: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  seedAngle: number;
}

const GRID_SPACING = 16;
const POINTER_RADIUS = 76;

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export const InteractiveDotGrid = forwardRef<InteractiveDotGridHandle>(
  function InteractiveDotGrid(_props, ref) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const startLoopRef = useRef<(() => void) | null>(null);

    const stateRef = useRef<{
      dots: DotParticle[];
      width: number;
      height: number;
      reducedMotion: boolean;
      pointer: {
        active: boolean;
        x: number;
        y: number;
        vx: number;
        vy: number;
        glowAlpha: number;
      };
    }>({
      dots: [],
      width: 0,
      height: 0,
      reducedMotion: false,
      pointer: {
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        glowAlpha: 0,
      },
    });

    useImperativeHandle(
      ref,
      () => ({
        move(clientX: number, clientY: number) {
          const canvas = canvasRef.current;
          const st = stateRef.current;
          if (!canvas || st.reducedMotion) return;
          const rect = canvas.getBoundingClientRect();
          const x = clientX - rect.left;
          const y = clientY - rect.top;

          if (st.pointer.active) {
            st.pointer.vx = x - st.pointer.x;
            st.pointer.vy = y - st.pointer.y;
          } else {
            st.pointer.vx = 0;
            st.pointer.vy = 0;
          }

          st.pointer.x = x;
          st.pointer.y = y;
          st.pointer.active = true;
          startLoopRef.current?.();
        },
        leave() {
          const st = stateRef.current;
          st.pointer.active = false;
          if (!st.reducedMotion) {
            startLoopRef.current?.();
          }
        },
      }),
      []
    );

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const st = stateRef.current;
      const media = window.matchMedia("(prefers-reduced-motion: reduce)");
      st.reducedMotion = media.matches;

      let rafId = 0;
      let running = false;
      let lastTime = 0;
      let dotRgb = "255, 255, 255";

      const syncDotColor = () => {
        const raw = getComputedStyle(document.documentElement)
          .getPropertyValue("--hero-dot-rgb")
          .trim();
        dotRgb = raw || "255, 255, 255";
      };
      syncDotColor();

      const rebuildDots = (width: number, height: number) => {
        if (width <= 0 || height <= 0) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const cols = Math.max(1, Math.floor((width - 16) / GRID_SPACING) + 1);
        const rows = Math.max(1, Math.floor((height - 16) / GRID_SPACING) + 1);
        const offsetX = (width - (cols - 1) * GRID_SPACING) / 2;
        const offsetY = (height - (rows - 1) * GRID_SPACING) / 2;

        const nextDots: DotParticle[] = [];
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const homeX = offsetX + c * GRID_SPACING;
            const homeY = offsetY + r * GRID_SPACING;
            nextDots.push({
              homeX,
              homeY,
              x: homeX,
              y: homeY,
              vx: 0,
              vy: 0,
              seedAngle: ((r * 13 + c * 7) % 12) * (Math.PI / 6),
            });
          }
        }
        st.width = width;
        st.height = height;
        st.dots = nextDots;
      };

      const renderFrame = (drawGlow: boolean) => {
        const { width, height, dots, pointer } = st;
        if (width <= 0 || height <= 0) return;
        ctx.clearRect(0, 0, width, height);

        for (let i = 0; i < dots.length; i++) {
          const dot = dots[i];
          let light = 0;
          if (drawGlow) {
            let prox = 0;
            if (pointer.glowAlpha > 0.005) {
              const pDist = Math.hypot(dot.x - pointer.x, dot.y - pointer.y);
              if (pDist < POINTER_RADIUS) {
                prox =
                  Math.pow(1 - pDist / POINTER_RADIUS, 1.8) *
                  pointer.glowAlpha;
              }
            }
            const dispEnergy = Math.min(
              1,
              Math.hypot(dot.x - dot.homeX, dot.y - dot.homeY) / 10
            );
            light = Math.min(1, Math.max(prox, dispEnergy * 0.65));
          }

          const alpha = 0.075 + light * 0.28;
          const radius = 0.8 + light * 0.25;

          ctx.fillStyle = `rgba(${dotRgb}, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(dot.x, dot.y, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      };

      const drawStatic = () => {
        for (let i = 0; i < st.dots.length; i++) {
          const dot = st.dots[i];
          dot.x = dot.homeX;
          dot.y = dot.homeY;
          dot.vx = 0;
          dot.vy = 0;
        }
        st.pointer.glowAlpha = 0;
        renderFrame(false);
      };

      const step = (now: number) => {
        if (!running) return;
        const dt = lastTime === 0 ? 1 : clamp((now - lastTime) / 16.667, 0.25, 2);
        lastTime = now;

        const { pointer, dots } = st;

        // Smooth proximity illumination fade
        const targetGlow = pointer.active ? 1 : 0;
        pointer.glowAlpha +=
          (targetGlow - pointer.glowAlpha) * (1 - Math.pow(0.84, dt));

        const pvxClamped = clamp(pointer.vx, -12, 12);
        const pvyClamped = clamp(pointer.vy, -12, 12);
        const damp = Math.pow(0.72, dt);
        let maxMotion = 0;

        for (let i = 0; i < dots.length; i++) {
          const dot = dots[i];

          // Subtle pointer parting + gentle elastic cursor-drag pull
          if (pointer.active) {
            const dx = dot.x - pointer.x;
            const dy = dot.y - pointer.y;
            const dist = Math.hypot(dx, dy);
            if (dist < POINTER_RADIUS) {
              const f = Math.pow(1 - dist / POINTER_RADIUS, 2);
              const nx = dist > 0.5 ? dx / dist : Math.cos(dot.seedAngle);
              const ny = dist > 0.5 ? dy / dist : Math.sin(dot.seedAngle);

              dot.vx += (nx * f * 0.62 + pvxClamped * f * 0.06) * dt;
              dot.vy += (ny * f * 0.62 + pvyClamped * f * 0.06) * dt;
            }
          }

          // Tightly damped spring return (minimal wobble)
          dot.vx += (dot.homeX - dot.x) * 0.095 * dt;
          dot.vy += (dot.homeY - dot.y) * 0.095 * dt;
          dot.vx *= damp;
          dot.vy *= damp;
          dot.x += dot.vx * dt;
          dot.y += dot.vy * dt;

          const motion =
            Math.abs(dot.x - dot.homeX) +
            Math.abs(dot.y - dot.homeY) +
            Math.abs(dot.vx) +
            Math.abs(dot.vy);
          if (motion > maxMotion) {
            maxMotion = motion;
          }
        }

        const velDecay = Math.pow(0.72, dt);
        pointer.vx *= velDecay;
        pointer.vy *= velDecay;

        renderFrame(true);

        if (!pointer.active && pointer.glowAlpha < 0.01 && maxMotion < 0.02) {
          running = false;
          rafId = 0;
          drawStatic();
          return;
        }

        rafId = requestAnimationFrame(step);
      };

      const startLoop = () => {
        if (st.reducedMotion || running) return;
        running = true;
        lastTime = 0;
        rafId = requestAnimationFrame(step);
      };
      startLoopRef.current = startLoop;

      const handleMediaChange = (e: MediaQueryListEvent) => {
        st.reducedMotion = e.matches;
        if (e.matches && running) {
          running = false;
          cancelAnimationFrame(rafId);
          rafId = 0;
          drawStatic();
        }
      };
      media.addEventListener("change", handleMediaChange);

      const syncSize = () => {
        const rect = canvas.getBoundingClientRect();
        rebuildDots(rect.width, rect.height);
        if (!running) {
          renderFrame(false);
        }
      };

      syncSize();
      const ro = new ResizeObserver(syncSize);
      ro.observe(canvas);

      const mo = new MutationObserver(() => {
        syncDotColor();
        if (!running) {
          renderFrame(false);
        }
      });
      mo.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["data-theme", "data-accent"],
      });

      return () => {
        running = false;
        if (rafId) cancelAnimationFrame(rafId);
        ro.disconnect();
        mo.disconnect();
        media.removeEventListener("change", handleMediaChange);
        startLoopRef.current = null;
      };
    }, []);

    return (
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="hero-dot-grid-vignette pointer-events-none absolute inset-0 h-full w-full"
      />
    );
  }
);

InteractiveDotGrid.displayName = "InteractiveDotGrid";
