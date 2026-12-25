"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { getSvgPath } from "figma-squircle";
import {
  animate,
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowDown01Icon,
  ArrowRight01Icon,
  BookOpen01Icon,
  Calendar03Icon,
  Cancel01Icon,
  Tick02Icon,
} from "@hugeicons/core-free-icons";
import { ChemText } from "@/components/ChemText";
import { StreakFlameIcon } from "@/components/StreakFlameIcon";
import {
  InteractiveDotGrid,
  type InteractiveDotGridHandle,
} from "@/components/hero/InteractiveDotGrid";
import { triggerHaptic } from "@/lib/haptics";
import type { CourseSummary, QuestionSource } from "@/types/quiz";

export interface ExamTarget {
  title: string;
  dateISO: string;
}

export interface DailyWarmupQuestion {
  courseCode: string;
  courseTitle: string;
  sectionTitle: string;
  questionIndex: number;
  question: string;
  choices: string[];
  correct: string;
  allOptions: string[];
  explanation?: string;
  sources?: QuestionSource[];
}

export type HeroSlideId = "streak" | "warmup" | "exam" | "readiness";

export interface WeekDayStatus {
  dateKey: string;
  label: string;
  shortName: string;
  done: boolean;
  isToday: boolean;
}

/* -------------------------------------------------------------------------- */
/* Shared Smoked-Glass Hardware Shell                                         */
/* -------------------------------------------------------------------------- */

export function AnimatedNumber({ value }: { value: number }) {
  const [display, setDisplay] = useState(0);
  const fromRef = useRef(0);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const from = fromRef.current;

    if (reduce || from === value) {
      const id = requestAnimationFrame(() => {
        fromRef.current = value;
        setDisplay(value);
      });
      return () => cancelAnimationFrame(id);
    }

    const duration = 620;
    const start = performance.now();
    let raf = 0;

    const step = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      const next = Math.round(from + (value - from) * eased);
      fromRef.current = next;
      setDisplay(next);
      if (p < 1) raf = requestAnimationFrame(step);
    };

    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value]);

  return <span className="tabular-nums">{display}</span>;
}

function CrossfadeNumber({
  value,
  reducedMotion = false,
}: {
  value: number;
  reducedMotion?: boolean;
}) {
  return (
    <span className="relative inline-grid tabular-nums">
      <AnimatePresence mode="popLayout" initial={!reducedMotion}>
        <motion.span
          key={value}
          className="[grid-area:1/1]"
          initial={reducedMotion ? false : { opacity: 0, filter: "blur(3px)" }}
          animate={{ opacity: 1, filter: "blur(0px)" }}
          exit={reducedMotion ? undefined : { opacity: 0, filter: "blur(3px)" }}
          transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

type HeroMeshVariant = "streak" | "exam" | "warmup" | "readiness";

function CardMeshBackdrop({
  variant,
  meshColor,
}: {
  variant: HeroMeshVariant;
  meshColor: string;
}) {
  return (
    <div className="pointer-events-none absolute -inset-16 blur-[56px] saturate-[1.18] will-change-transform">
      {variant === "streak" && (
        <>
          <div
            className="hero-mesh-drift-a pointer-events-none absolute top-[6%] right-[4%] h-[58%] w-[52%] rounded-full"
            style={{
              backgroundColor: meshColor,
              opacity: "var(--hero-mesh-primary-opacity)",
            }}
          />
          <div
            className="hero-mesh-drift-b pointer-events-none absolute right-[16%] bottom-[2%] h-[52%] w-[48%] rounded-full"
            style={{
              backgroundColor: "var(--hero-mesh-secondary)",
              opacity: "var(--hero-mesh-secondary-opacity)",
            }}
          />
          <div
            className="hero-mesh-drift-void pointer-events-none absolute top-[14%] left-[-4%] h-[72%] w-[58%] rounded-full"
            style={{ backgroundColor: "#000000" }}
          />
        </>
      )}

      {variant === "exam" && (
        <>
          <div
            className="hero-mesh-drift-a pointer-events-none absolute top-[4%] left-[26%] h-[46%] w-[42%] rounded-full"
            style={{
              backgroundColor: meshColor,
              opacity: "var(--hero-mesh-exam-opacity)",
            }}
          />
          <div
            className="hero-mesh-drift-b pointer-events-none absolute top-[12%] right-[18%] h-[42%] w-[38%] rounded-full"
            style={{
              backgroundColor: "var(--hero-mesh-secondary)",
              opacity: "calc(var(--hero-mesh-exam-opacity) * 0.72)",
            }}
          />
          <div
            className="hero-mesh-drift-void pointer-events-none absolute bottom-[-8%] left-[-6%] h-[68%] w-[72%] rounded-full"
            style={{ backgroundColor: "#000000" }}
          />
        </>
      )}

      {variant === "warmup" && (
        <>
          <div
            className="hero-mesh-drift-a pointer-events-none absolute top-[-4%] right-[-2%] h-[46%] w-[44%] rounded-full"
            style={{
              backgroundColor: meshColor,
              opacity: "var(--hero-mesh-warmup-peak)",
            }}
          />
          <div
            className="hero-mesh-drift-b pointer-events-none absolute top-[8%] right-[14%] h-[42%] w-[40%] rounded-full"
            style={{
              backgroundColor: "var(--hero-mesh-secondary)",
              opacity: "var(--hero-mesh-warmup-mid)",
            }}
          />
          <div
            className="hero-mesh-drift-void pointer-events-none absolute bottom-[-10%] left-[-8%] h-[76%] w-[84%] rounded-full"
            style={{ backgroundColor: "#000000" }}
          />
        </>
      )}

      {variant === "readiness" && (
        <>
          <div
            className="hero-mesh-drift-a pointer-events-none absolute top-[20%] left-[-6%] h-[46%] w-[38%] rounded-full"
            style={{
              backgroundColor: meshColor,
              opacity: "calc(var(--hero-mesh-primary-opacity) * 0.56)",
            }}
          />
          <div
            className="hero-mesh-drift-b pointer-events-none absolute top-[-6%] left-[14%] h-[38%] w-[36%] rounded-full"
            style={{
              backgroundColor: "var(--hero-mesh-secondary)",
              opacity: "calc(var(--hero-mesh-secondary-opacity) * 0.52)",
            }}
          />
          <div
            className="hero-mesh-drift-void pointer-events-none absolute right-[-8%] bottom-[-10%] h-[82%] w-[76%] rounded-full"
            style={{ backgroundColor: "#000000" }}
          />
        </>
      )}
    </div>
  );
}

function GlassCardShell({
  ariaLabel,
  meshVariant,
  ambientLayer,
  ambientX,
  rimAccentColor = "var(--accent-on-dark)",
  bottomRimColor,
  children,
}: {
  ariaLabel: string;
  meshVariant: HeroMeshVariant;
  ambientLayer?: React.ReactNode;
  ambientX?: MotionValue<number>;
  rimAccentColor?: string;
  bottomRimColor?: string;
  children: React.ReactNode;
}) {
  const dotGridRef = useRef<InteractiveDotGridHandle | null>(null);
  const cardRef = useRef<HTMLElement | null>(null);
  const rimGradId = `squircle-rim-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const [cardSize, setCardSize] = useState<{ w: number; h: number }>({
    w: 0,
    h: 0,
  });

  useEffect(() => {
    const el = cardRef.current;
    if (!el) return;
    const sync = () => {
      const w = Math.round(el.clientWidth);
      const h = Math.round(el.clientHeight);
      if (w > 0 && h > 0) {
        setCardSize((prev) => (prev.w === w && prev.h === h ? prev : { w, h }));
      }
    };
    sync();
    const ro = new ResizeObserver(sync);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const { clipPathD, strokePathD } = useMemo(() => {
    if (cardSize.w <= 0 || cardSize.h <= 0) {
      return { clipPathD: "", strokePathD: "" };
    }
    const strokeInset = 1.25;
    const clipPathD = getSvgPath({
      width: cardSize.w,
      height: cardSize.h,
      cornerRadius: 30,
      cornerSmoothing: 0.78,
    })
      .replace(/\s+/g, " ")
      .trim();
    const strokePathD = getSvgPath({
      width: Math.max(1, cardSize.w - strokeInset),
      height: Math.max(1, cardSize.h - strokeInset),
      cornerRadius: 29.4,
      cornerSmoothing: 0.78,
    })
      .replace(/\s+/g, " ")
      .trim();
    return { clipPathD, strokePathD };
  }, [cardSize.w, cardSize.h]);

  return (
    <section
      ref={cardRef}
      aria-label={ariaLabel}
      onPointerEnter={(e) => {
        if (e.pointerType !== "touch") dotGridRef.current?.move(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (e.pointerType !== "touch") dotGridRef.current?.move(e.clientX, e.clientY);
      }}
      onPointerLeave={(e) => {
        if (e.pointerType !== "touch") dotGridRef.current?.leave();
      }}
      onTouchStart={(e) => {
        const t = e.touches[0];
        if (t) dotGridRef.current?.move(t.clientX, t.clientY);
      }}
      onTouchMove={(e) => {
        const t = e.touches[0];
        if (t) dotGridRef.current?.move(t.clientX, t.clientY);
      }}
      onTouchEnd={() => dotGridRef.current?.leave()}
      onTouchCancel={() => dotGridRef.current?.leave()}
      className="relative isolate flex h-full min-h-[192px] w-full flex-col justify-between overflow-hidden rounded-[30px] px-4 py-3.5 text-white [transform:translateZ(0)]"
      style={{
        background: "#000000",
        clipPath: clipPathD ? `path('${clipPathD}')` : undefined,
        boxShadow: bottomRimColor
          ? `inset 0 -2px 10px -4px color-mix(in srgb, ${bottomRimColor} 38%, transparent)`
          : undefined,
      }}
    >
      {/* Slowly drifting pure-black (#000000) OLED mesh gradient + parallax */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[30px]"
        style={ambientX ? { x: ambientX } : undefined}
      >
        <CardMeshBackdrop variant={meshVariant} meshColor={rimAccentColor} />
        {ambientLayer}
      </motion.div>

      {/* Interactive spring dot-matrix canvas layered cleanly over mesh */}
      <InteractiveDotGrid ref={dotGridRef} />

      {/* Physical 1px specular glass border following exact iOS squircle curve */}
      {strokePathD ? (
        <svg
          aria-hidden="true"
          width={cardSize.w}
          height={cardSize.h}
          viewBox={`0 0 ${cardSize.w} ${cardSize.h}`}
          className="pointer-events-none absolute inset-0 z-20 h-full w-full"
        >
          <defs>
            <linearGradient id={rimGradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.52" />
              <stop offset="32%" stopColor="#FFFFFF" stopOpacity="0.14" />
              <stop offset="68%" stopColor="#FFFFFF" stopOpacity="0.06" />
              <stop offset="100%" stopColor={rimAccentColor} stopOpacity="0.72" />
            </linearGradient>
          </defs>
          <path
            d={strokePathD}
            transform="translate(0.625, 0.625)"
            fill="none"
            stroke={`url(#${rimGradId})`}
            strokeWidth="1.25"
          />
        </svg>
      ) : (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 rounded-[30px] p-[1px]"
          style={{
            background: `linear-gradient(142deg, rgba(255,255,255,0.52) 0%, rgba(255,255,255,0.14) 32%, rgba(255,255,255,0.06) 68%, color-mix(in srgb, ${rimAccentColor} 65%, rgba(255,255,255,0.22)) 100%)`,
            WebkitMask:
              "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
            WebkitMaskComposite: "xor",
            maskComposite: "exclude",
          }}
        />
      )}

      {bottomRimColor && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-4 bottom-0 z-10 h-3.5 rounded-full opacity-14 blur-lg"
            style={{ backgroundColor: bottomRimColor }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-[1.5px]"
            style={{
              background: `linear-gradient(90deg, color-mix(in srgb, ${bottomRimColor} 8%, transparent), color-mix(in srgb, ${bottomRimColor} 65%, transparent), color-mix(in srgb, ${bottomRimColor} 8%, transparent))`,
            }}
          />
        </>
      )}

      <div className="relative z-10 flex flex-1 flex-col justify-between gap-1.5">
        {children}
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 1. STREAK: Smoked glass, glow bar + dial ticks, dark-to-neon gradient days */
/* -------------------------------------------------------------------------- */

export function StreakHeroCard({
  streakCount,
  dailyDone,
  dailyGoal,
  weekDays,
  isEveningIdle,
  hapticsEnabled,
  isActive = true,
  ambientX,
  priorityBadge,
}: {
  streakCount: number;
  dailyDone: number;
  dailyGoal: number;
  weekDays: WeekDayStatus[];
  isEveningIdle: boolean;
  hapticsEnabled: boolean;
  isActive?: boolean;
  ambientX?: MotionValue<number>;
  priorityBadge?: string;
}) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [inspectedDay, setInspectedDay] = useState<WeekDayStatus | null>(null);
  const inspectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (inspectTimerRef.current) clearTimeout(inspectTimerRef.current);
    };
  }, []);

  const handleInspectDay = (day: WeekDayStatus) => {
    triggerHaptic("tap", hapticsEnabled);
    if (inspectTimerRef.current) clearTimeout(inspectTimerRef.current);
    setInspectedDay(day);
    inspectTimerRef.current = setTimeout(() => {
      setInspectedDay(null);
    }, 2000);
  };

  const litOrderByIdx = useMemo(() => {
    let order = 0;
    return weekDays.map((d) => (d.done ? order++ : -1));
  }, [weekDays]);

  const goalPct = Math.min(
    100,
    Math.round((dailyDone / Math.max(1, dailyGoal)) * 100)
  );
  const goalComplete = dailyDone >= dailyGoal;
  const barWidthPct = dailyDone === 0 ? 0 : Math.max(16, goalPct);

  const status = goalComplete
    ? "Goal locked"
    : streakCount === 0
      ? "Fresh start"
      : isEveningIdle
        ? "At risk"
        : "On fire";

  return (
    <GlassCardShell
      ariaLabel="Study streak and daily progress"
      meshVariant="streak"
      ambientX={ambientX}
    >
      {/* Header row */}
      <div className="flex items-center justify-between gap-3">
        <span className="inline-flex items-center gap-2.5 text-[15px] font-bold text-white">
          <StreakFlameIcon
            size={22}
            streakCount={streakCount}
            lit={dailyDone > 0}
            onDark
          />
          <span className="leading-none">
            {priorityBadge || "Study streak"}
          </span>
        </span>
        <span
          className="rounded-full border-[1.5px] px-3.5 py-0.5 text-[12px] font-bold"
          style={{
            borderColor:
              "color-mix(in srgb, var(--accent-on-dark) 75%, transparent)",
            color: "#FFFFFF",
            backgroundColor:
              "color-mix(in srgb, var(--accent-on-dark) 8%, transparent)",
          }}
        >
          {status}
        </span>
      </div>

      {/* Numeral + right-aligned daily count + progress bar + locked weekday tiles */}
      <div className="space-y-4.5 pb-1">
        <div className="space-y-1.5">
          <div className="flex items-baseline justify-between gap-2">
            <p className="flex items-baseline gap-2 font-display leading-none tracking-tight text-white">
              <span className="font-numeric text-[70px] leading-[0.88] font-bold">
                <CrossfadeNumber
                  value={streakCount}
                  reducedMotion={prefersReducedMotion}
                />
              </span>
              <span className="text-[34px] leading-none font-medium text-white/90">
                {streakCount === 1 ? "day" : "days"}
              </span>
            </p>
            <AnimatePresence mode="wait" initial={false}>
              <motion.p
                key={inspectedDay ? inspectedDay.dateKey : "daily-default"}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, y: -4 }}
                transition={{ duration: 0.15 }}
                className="shrink-0 text-right text-[13px] font-semibold tabular-nums text-white/75"
                style={
                  inspectedDay?.done
                    ? { color: "var(--accent-on-dark)" }
                    : undefined
                }
              >
                {inspectedDay
                  ? `${inspectedDay.isToday ? "Today" : inspectedDay.shortName} · ${inspectedDay.done
                    ? "Studied"
                    : inspectedDay.isToday
                      ? "Not yet"
                      : "Missed"
                  }`
                  : (
                    <>
                      <CrossfadeNumber
                        value={dailyDone}
                        reducedMotion={prefersReducedMotion}
                      />{" "}
                      / {dailyGoal} today
                    </>
                  )}
              </motion.p>
            </AnimatePresence>
          </div>

          {/* Layered watch ticks + crisp pill progress bar */}
          <div className="relative flex h-2.5 w-full items-center">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 flex items-center justify-between px-[1px]"
            >
              {Array.from({ length: 18 }).map((_, idx) => (
                <span
                  key={idx}
                  className="h-2.5 w-[2px] shrink-0 rounded-full bg-white/25"
                />
              ))}
            </div>

            {barWidthPct > 0 && (
              <motion.div
                initial={
                  prefersReducedMotion
                    ? { width: `${barWidthPct}%`, opacity: 1 }
                    : { width: "0%", opacity: 0.7 }
                }
                animate={{ width: `${barWidthPct}%`, opacity: 1 }}
                transition={
                  prefersReducedMotion
                    ? { duration: 0 }
                    : {
                      width: { duration: 1.0, ease: [0.16, 1, 0.3, 1] },
                      opacity: { duration: 0.3, ease: "easeOut" },
                    }
                }
                className="relative z-10 h-2.5 overflow-hidden rounded-full"
                style={{
                  backgroundColor: "var(--accent-on-dark)",
                }}
              >
                {!prefersReducedMotion && (
                  <motion.span
                    aria-hidden="true"
                    initial={{ x: "-100%" }}
                    animate={{ x: "220%" }}
                    transition={{
                      duration: 1.35,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="pointer-events-none absolute inset-y-0 w-1/2 rounded-full bg-gradient-to-r from-transparent via-white/25 to-transparent"
                  />
                )}
              </motion.div>
            )}
          </div>
        </div>

        {/* 7 rounded-square flat-accent weekday tiles */}
        <div className="grid grid-cols-7 gap-3">
          {weekDays.map((day, idx) => {
            const litOrder = litOrderByIdx[idx] ?? -1;
            const isInspected = inspectedDay?.dateKey === day.dateKey;
            return (
              <motion.button
                key={day.dateKey}
                type="button"
                onClick={() => handleInspectDay(day)}
                whileTap={prefersReducedMotion ? undefined : { scale: 0.92 }}
                initial={day.done && !prefersReducedMotion ? { scale: 0.91 } : false}
                animate={
                  day.done && isActive && !prefersReducedMotion
                    ? { scale: [0.91, 1.045, 1] }
                    : { scale: 1 }
                }
                transition={{
                  duration: 0.42,
                  delay: litOrder >= 0 ? litOrder * 0.055 : 0,
                  ease: [0.22, 1, 0.36, 1],
                }}
                data-squircle="0.78"
                aria-label={`${day.shortName}: ${day.done ? "studied" : "no study recorded"}`}
                aria-pressed={isInspected}
                className={`flex aspect-square w-full items-center justify-center rounded-[29%] text-[13px] font-extrabold transition-colors ${
                  day.done
                    ? isInspected
                      ? "border-[1.5px] border-white/85"
                      : "border border-white/20"
                    : day.isToday
                      ? isInspected
                        ? "border-[1.5px] border-white/85 bg-white/[0.08] text-white"
                        : "border border-white/35 bg-white/[0.08] text-white"
                      : isInspected
                        ? "border-[1.5px] border-white/75 bg-white/[0.05] text-white/65"
                        : "border border-white/14 bg-white/[0.05] text-white/65"
                }`}
                style={
                  day.done
                    ? {
                        backgroundColor: "var(--accent-on-dark)",
                        color: "var(--on-accent-dark)",
                      }
                    : undefined
                }
              >
                {day.label}
              </motion.button>
            );
          })}
        </div>
      </div>
    </GlassCardShell>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. EXAM COUNTDOWN: Large glowing horseshoe arc + radiant orb + bottom bar  */
/* -------------------------------------------------------------------------- */

function polarToCartesian(cx: number, cy: number, r: number, deg: number) {
  const rad = (deg * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeClockwiseArc(
  cx: number,
  cy: number,
  r: number,
  startDeg: number,
  endDeg: number
) {
  const start = polarToCartesian(cx, cy, r, startDeg);
  const end = polarToCartesian(cx, cy, r, endDeg);
  const largeArc = endDeg - startDeg > 180 ? 1 : 0;
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

export function ExamWarRoomCard({
  examTarget,
  editing,
  draftTitle,
  draftDate,
  daysLeft,
  recommendedPace,
  courseCoveragePct,
  defaultCourse,
  hapticsEnabled,
  isActive = true,
  visitCount = 0,
  ambientX,
  priorityBadge,
  addDaysISO,
  formatTargetDate,
  setDraftTitle,
  setDraftDate,
  setEditing,
  onOpenDatePicker,
  onOpenCalendarSheet,
  onSaveTarget,
  onLaunchQuickDrill,
  onOpenCourse,
}: {
  examTarget: ExamTarget | null;
  editing: boolean;
  draftTitle: string;
  draftDate: string;
  daysLeft: number;
  recommendedPace: number;
  courseCoveragePct: number;
  defaultCourse: CourseSummary | null;
  hapticsEnabled: boolean;
  isActive?: boolean;
  visitCount?: number;
  ambientX?: MotionValue<number>;
  priorityBadge?: string;
  addDaysISO: (days: number) => string;
  formatTargetDate: (dateISO: string) => string;
  setDraftTitle: (val: string) => void;
  setDraftDate: (val: string) => void;
  setEditing: (val: boolean) => void;
  onOpenDatePicker: () => void;
  onOpenCalendarSheet: () => void;
  onSaveTarget: (title: string, dateISO: string) => void;
  onLaunchQuickDrill: (course: CourseSummary) => void;
  onOpenCourse: (course: CourseSummary) => void;
}) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const isUrgent = Boolean(examTarget && daysLeft <= 3);
  const dialColor = isUrgent ? "#FF7A59" : "var(--accent-on-dark)";

  const arcPct = examTarget
    ? Math.max(16, Math.min(100, courseCoveragePct || 38))
    : 58;
  const cx = 140;
  const cy = 96;
  const arcR = 84;
  const tickOuterR = 71.5;
  const tickInnerR = 65.5;
  const tickMajorInnerR = 63.5;
  const startDeg = 150;
  const sweepTotal = 240;
  const endDeg = startDeg + sweepTotal;
  const activeEndDeg = startDeg + (sweepTotal * arcPct) / 100;
  const tickCount = 21;

  const sweepProgress = useMotionValue(1);
  const tipX = useTransform(sweepProgress, (p) =>
    polarToCartesian(cx, cy, arcR, startDeg + (activeEndDeg - startDeg) * p).x
  );
  const tipY = useTransform(sweepProgress, (p) =>
    polarToCartesian(cx, cy, arcR, startDeg + (activeEndDeg - startDeg) * p).y
  );
  const arcOpacity = useTransform(sweepProgress, [0, 0.04], [0, 1]);

  useEffect(() => {
    if (editing) return;
    if (prefersReducedMotion) {
      sweepProgress.set(1);
      return;
    }
    if (!isActive) return;
    sweepProgress.set(0);
    const controls = animate(sweepProgress, 1, {
      duration: 0.85,
      ease: [0.22, 1, 0.36, 1],
    });
    return () => controls.stop();
  }, [isActive, visitCount, arcPct, editing, prefersReducedMotion, sweepProgress]);

  return (
    <GlassCardShell
      ariaLabel="Exam countdown dial"
      meshVariant="exam"
      ambientX={ambientX}
      rimAccentColor={dialColor}
    >
      {editing ? (
        <>
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-display text-[19px] leading-tight font-extrabold text-white">
                Set your exam date
              </p>
              <p className="mt-0.5 text-[12px] text-white/60">
                Lock in a target and track your daily pace.
              </p>
            </div>
            {examTarget && (
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="text-xs font-bold text-white/70 hover:text-white"
              >
                Cancel
              </button>
            )}
          </div>

          <div className="space-y-2.5">
            <input
              type="text"
              value={draftTitle}
              onChange={(e) => setDraftTitle(e.target.value)}
              maxLength={36}
              placeholder="e.g. BCH 301 Exam"
              aria-label="Exam title"
              className="w-full rounded-[12px] border border-white/15 bg-white/[0.07] px-3 py-2.5 text-[13px] font-semibold text-white placeholder:text-white/40 focus:border-white/45 focus:outline-none"
            />

            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { label: "3d", days: 3 },
                { label: "1 wk", days: 7 },
                { label: "2 wks", days: 14 },
                { label: "1 mo", days: 30 },
              ].map((preset) => {
                const presetIso = addDaysISO(preset.days);
                const active = draftDate === presetIso;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      triggerHaptic("tap", hapticsEnabled);
                      setDraftDate(presetIso);
                    }}
                    className={`rounded-full px-3 py-1.5 text-[11px] font-bold transition-colors ${active ? "" : "bg-white/10 text-white/80 hover:bg-white/15"
                      }`}
                    style={
                      active
                        ? {
                          backgroundColor: "var(--accent-on-dark)",
                          color: "var(--on-accent-dark)",
                        }
                        : undefined
                    }
                  >
                    {preset.label}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => {
                  triggerHaptic("tap", hapticsEnabled);
                  onOpenDatePicker();
                }}
                aria-label="Choose exam date"
                className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-white/20 py-1.5 pr-2.5 pl-3 text-[11px] font-bold text-white transition-colors hover:bg-white/10"
              >
                <HugeiconsIcon
                  icon={Calendar03Icon}
                  size={13}
                  style={{ color: "var(--accent-on-dark)" }}
                />
                <span>{formatTargetDate(draftDate)}</span>
                <HugeiconsIcon
                  icon={ArrowDown01Icon}
                  size={12}
                  className="text-white/70"
                />
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onSaveTarget(draftTitle, draftDate)}
            className="w-full rounded-full py-2.5 text-[13px] font-extrabold"
            style={{
              backgroundColor: "var(--accent-on-dark)",
              color: "var(--on-accent-dark)",
            }}
          >
            Save countdown
          </button>
        </>
      ) : (
        <>
          {/* Quiet top corners matching Neon Study Dashboard Cards */}
          <div className="flex items-center justify-between gap-2 text-[14px] font-semibold">
            <span className="truncate text-white/90">
              {priorityBadge ||
                (examTarget ? formatTargetDate(examTarget.dateISO) : "Next exam")}
            </span>
            <div className="flex shrink-0 items-center gap-2.5">
              {examTarget && (
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic("tap", hapticsEnabled);
                    onOpenCalendarSheet();
                  }}
                  aria-label="Add exam to calendar and set reminders"
                  className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/[0.08] px-2.5 py-1 text-[11px] font-bold text-white/90 transition-colors hover:bg-white/[0.15]"
                >
                  <HugeiconsIcon
                    icon={Calendar03Icon}
                    size={12}
                    className="text-white"
                  />
                  <span>Remind</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  triggerHaptic("tap", hapticsEnabled);
                  if (examTarget) {
                    setDraftTitle(examTarget.title);
                    setDraftDate(examTarget.dateISO);
                  }
                  setEditing(true);
                }}
                aria-label="Edit exam date"
                className="text-white/85 transition-colors hover:text-white"
              >
                {examTarget ? "Edit" : "Set date"}
              </button>
            </div>
          </div>

          {/* Center prominent glowing horseshoe arc dial */}
          <div className="relative mx-auto -mt-1 flex w-full max-w-[224px] flex-col items-center">
            <svg
              viewBox="0 0 280 156"
              className="h-[124px] w-[224px] overflow-visible"
              aria-hidden="true"
            >
              {/* Crisp radial watch-dial tick lines */}
              {Array.from({ length: tickCount }).map((_, idx) => {
                const deg = startDeg + (sweepTotal * idx) / (tickCount - 1);
                const isMajor = idx % 5 === 0;
                const outer = polarToCartesian(cx, cy, tickOuterR, deg);
                const inner = polarToCartesian(
                  cx,
                  cy,
                  isMajor ? tickMajorInnerR : tickInnerR,
                  deg
                );
                return (
                  <line
                    key={idx}
                    x1={outer.x}
                    y1={outer.y}
                    x2={inner.x}
                    y2={inner.y}
                    stroke={
                      isMajor ? "rgba(255,255,255,0.72)" : "rgba(255,255,255,0.34)"
                    }
                    strokeWidth={isMajor ? "2" : "1.4"}
                    strokeLinecap="round"
                  />
                );
              })}

              {/* Dark unlit track */}
              <path
                d={describeClockwiseArc(cx, cy, arcR, startDeg, endDeg)}
                fill="none"
                stroke="rgba(255,255,255,0.11)"
                strokeWidth="10.5"
                strokeLinecap="round"
              />

              {/* Active illuminated arc */}
              <motion.path
                d={describeClockwiseArc(cx, cy, arcR, startDeg, activeEndDeg)}
                fill="none"
                stroke={dialColor}
                strokeWidth="10.5"
                strokeLinecap="round"
                style={{
                  pathLength: sweepProgress,
                  opacity: arcOpacity,
                  filter: `drop-shadow(0 0 11px ${dialColor})`,
                }}
              />

              {/* Intense multi-ring leading-edge glowing orb riding the arc tip */}
              <motion.g style={{ x: tipX, y: tipY, opacity: arcOpacity }}>
                <motion.circle
                  cx={0}
                  cy={0}
                  r="14"
                  fill={dialColor}
                  animate={
                    prefersReducedMotion || !isActive
                      ? { scale: 1, opacity: 0.34 }
                      : {
                        scale: isUrgent ? [1, 1.32, 1] : [1, 1.24, 1],
                        opacity: isUrgent ? [0.3, 0.62, 0.3] : [0.26, 0.48, 0.26],
                      }
                  }
                  transition={
                    prefersReducedMotion || !isActive
                      ? { duration: 0.2 }
                      : {
                        duration: isUrgent ? 1.5 : 2.8,
                        repeat: Infinity,
                        ease: "easeInOut",
                      }
                  }
                />
                <circle cx={0} cy={0} r="8.5" fill={dialColor} opacity="0.68" />
                <circle cx={0} cy={0} r="5.2" fill="#FFFFFF" />
              </motion.g>
            </svg>

            <div className="pointer-events-none absolute top-[46px] flex flex-col items-center text-center">
              <span
                className="font-display font-numeric text-[38px] leading-[0.88] font-extrabold tracking-tight"
                style={{
                  color: dialColor,
                  textShadow: `0 0 28px color-mix(in srgb, ${dialColor} 48%, transparent)`,
                }}
              >
                {!examTarget ? (
                  "--"
                ) : daysLeft === 0 ? (
                  "0"
                ) : (
                  <AnimatedNumber value={daysLeft} />
                )}
              </span>
              <span className="mt-1 text-[11px] font-normal tracking-normal text-white/65">
                {!examTarget
                  ? "no date set"
                  : daysLeft === 0
                    ? "exam day"
                    : daysLeft === 1
                      ? "day left"
                      : "days left"}
              </span>
            </div>
          </div>

          {/* Bottom row: practiced mini progress bar + glowing CTA */}
          <div className="flex items-end justify-between gap-3">
            <div className="w-[138px] space-y-1.5">
              <p className="text-[13px] font-medium tabular-nums text-white/75">
                <span className="font-extrabold text-white">
                  {courseCoveragePct}%
                </span>{" "}
                practiced
              </p>
              <div className="h-[9px] w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${Math.max(10, courseCoveragePct)}%`,
                    backgroundColor: dialColor,
                    boxShadow: `0 0 12px ${dialColor}`,
                  }}
                />
              </div>
            </div>

            {!examTarget ? (
              <button
                type="button"
                onClick={() => {
                  triggerHaptic("tap", hapticsEnabled);
                  setEditing(true);
                }}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-[12.5px] font-extrabold transition-transform active:scale-95"
                style={{
                  backgroundColor: dialColor,
                  color: "var(--on-accent-dark)",
                }}
              >
                <span>Set date</span>
                <HugeiconsIcon icon={ArrowRight01Icon} size={14} />
              </button>
            ) : defaultCourse ? (
              <button
                type="button"
                onClick={() => onLaunchQuickDrill(defaultCourse)}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-[12.5px] font-extrabold transition-transform active:scale-95"
                style={{
                  backgroundColor: dialColor,
                  color: isUrgent ? "#0B0C0E" : "var(--on-accent-dark)",
                }}
              >
                <span>Drill {recommendedPace} Qs</span>
                <HugeiconsIcon icon={ArrowRight01Icon} size={14} />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => defaultCourse && onOpenCourse(defaultCourse)}
                className="rounded-full bg-white/10 px-4 py-2 text-[13px] font-bold text-white"
              >
                Choose course
              </button>
            )}
          </div>
        </>
      )}
    </GlassCardShell>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. WARMUP: Smoked glass + top-right aurora + stars + glowing bottom edge   */
/* -------------------------------------------------------------------------- */

interface WarmupAnswerState {
  questionKey: string;
  picked: string;
  isCorrect: boolean;
}

const STAR_GLINTS = [
  { top: 56, right: 34, size: 15, opacity: 0.95 },
  { top: 78, right: 16, size: 12, opacity: 0.85 },
];

export function WarmupHeroCard({
  userId,
  todayKey,
  warmupQuestion,
  defaultCourse,
  hapticsEnabled,
  ambientX,
  onAnswerWarmup,
  onStudyTopic,
  onOpenCourse,
}: {
  userId: string;
  todayKey: string;
  warmupQuestion: DailyWarmupQuestion | null;
  defaultCourse: CourseSummary | null;
  hapticsEnabled: boolean;
  ambientX?: MotionValue<number>;
  onAnswerWarmup: (q: DailyWarmupQuestion, isCorrect: boolean, chosenAnswer: string) => void;
  onStudyTopic: (q: DailyWarmupQuestion) => void;
  onOpenCourse: (course: CourseSummary) => void;
}) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const storageKey = `quizzy_warmup_v2_${userId}_${todayKey}`;
  const currentQuestionKey = warmupQuestion
    ? `${warmupQuestion.courseCode}::${warmupQuestion.sectionTitle}::${warmupQuestion.questionIndex}`
    : "";

  const [xpPopTick, setXpPopTick] = useState(0);
  const [answered, setAnswered] = useState<WarmupAnswerState | null>(() => {
    if (typeof window === "undefined") return null;
    try {
      const raw = localStorage.getItem(storageKey);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as Partial<WarmupAnswerState>;
      if (
        parsed.picked &&
        typeof parsed.isCorrect === "boolean" &&
        parsed.questionKey
      ) {
        return parsed as WarmupAnswerState;
      }
    } catch {
      // Ignore malformed stored warmup
    }
    return null;
  });

  const resolved =
    answered && currentQuestionKey && answered.questionKey === currentQuestionKey
      ? answered
      : null;

  const handlePick = (choice: string) => {
    if (!warmupQuestion || resolved) return;
    const isCorrect = choice === warmupQuestion.correct;
    triggerHaptic(isCorrect ? "correct" : "wrong", hapticsEnabled);
    const next: WarmupAnswerState = {
      questionKey: currentQuestionKey,
      picked: choice,
      isCorrect,
    };
    setAnswered(next);
    setXpPopTick((t) => t + 1);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
    onAnswerWarmup(warmupQuestion, isCorrect, choice);
  };

  return (
    <GlassCardShell
      ariaLabel="Daily brain warmup"
      meshVariant="warmup"
      ambientX={ambientX}
      bottomRimColor="var(--accent-on-dark)"
      ambientLayer={
        <>
          {STAR_GLINTS.map((star, idx) => (
            <motion.svg
              key={idx}
              aria-hidden="true"
              viewBox="0 0 24 24"
              width={star.size}
              height={star.size}
              className="pointer-events-none absolute text-white"
              animate={
                prefersReducedMotion
                  ? undefined
                  : idx === 0
                    ? {
                      scale: [0.92, 1.12, 0.92],
                      opacity: [0.68, 1, 0.68],
                      rotate: [-4, 6, -4],
                    }
                    : {
                      scale: [0.88, 1.15, 0.88],
                      opacity: [0.55, 0.95, 0.55],
                      rotate: [5, -6, 5],
                    }
              }
              transition={
                prefersReducedMotion
                  ? undefined
                  : {
                    duration: idx === 0 ? 3.4 : 2.9,
                    repeat: Infinity,
                    ease: "easeInOut",
                    delay: idx === 0 ? 0 : 1.35,
                  }
              }
              style={{
                top: star.top,
                right: star.right,
                opacity: prefersReducedMotion ? star.opacity : undefined,
                filter:
                  "drop-shadow(0 0 6px var(--accent-on-dark)) drop-shadow(0 0 2px rgba(255,255,255,0.9))",
              }}
            >
              <path
                d="M12 0L14.2 9.8L24 12L14.2 14.2L12 24L9.8 14.2L0 12L9.8 9.8L12 0Z"
                fill="currentColor"
              />
            </motion.svg>
          ))}
        </>
      }
    >
      {/* Clean top bar without zap icon */}
      <div className="flex items-center justify-between gap-2">
        <p className="truncate text-[14px] font-bold text-white">
          Daily warmup
          {warmupQuestion && (
            <span className="font-medium text-white/70">
              {" "}
              · {warmupQuestion.courseCode}
            </span>
          )}
        </p>

        <motion.span
          key={xpPopTick}
          initial={
            xpPopTick > 0 && !prefersReducedMotion ? { scale: 0.86 } : false
          }
          animate={
            xpPopTick > 0 && !prefersReducedMotion
              ? { scale: [0.86, 1.18, 0.97, 1] }
              : { scale: 1 }
          }
          transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
          className="shrink-0 rounded-full border-[1.5px] px-3 py-0.5 text-[11px] font-extrabold backdrop-blur-xs"
          style={{
            borderColor:
              "color-mix(in srgb, var(--accent-on-dark) 75%, transparent)",
            color: "#FFFFFF",
            backgroundColor: "rgba(9, 10, 12, 0.58)",
          }}
        >
          +10 XP
        </motion.span>
      </div>

      {!warmupQuestion ? (
        <div className="my-auto space-y-3">
          <p className="font-display text-[17px] leading-snug font-bold text-white">
            Your quick daily question arrives once your courses load.
          </p>
          {defaultCourse && (
            <button
              type="button"
              onClick={() => onOpenCourse(defaultCourse)}
              className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-extrabold"
              style={{
                backgroundColor: "var(--accent-on-dark)",
                color: "var(--on-accent-dark)",
              }}
            >
              <span>Practice {defaultCourse.code}</span>
              <HugeiconsIcon icon={ArrowRight01Icon} size={13} />
            </button>
          )}
        </div>
      ) : (
        <>
          <AnimatePresence mode="wait" initial={false}>
            <motion.p
              key={resolved ? "result" : "prompt"}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16 }}
              className="line-clamp-2 pr-10 font-display text-[14.5px] leading-snug font-bold text-white"
            >
              {resolved ? (
                resolved.isCorrect ? (
                  "Spot on. +10 XP added to your daily count."
                ) : (
                  "Good try. +3 XP logged for today."
                )
              ) : (
                <ChemText text={warmupQuestion.question} />
              )}
            </motion.p>
          </AnimatePresence>

          <div className="space-y-1.5 pb-0.5">
            {warmupQuestion.choices.map((choice, idx) => {
              const isPicked = resolved?.picked === choice;
              const isAnswer = choice === warmupQuestion.correct;
              const showRight = Boolean(resolved && isAnswer);
              const showWrong = Boolean(resolved && isPicked && !isAnswer);
              const isIdle = !resolved;

              return (
                <motion.button
                  key={`${idx}-${choice}`}
                  type="button"
                  disabled={Boolean(resolved)}
                  onClick={() => handlePick(choice)}
                  whileTap={
                    isIdle && !prefersReducedMotion
                      ? { scale: 0.975 }
                      : undefined
                  }
                  animate={
                    (showRight || showWrong) &&
                      xpPopTick > 0 &&
                      !prefersReducedMotion
                      ? { scale: [0.975, 1.015, 1] }
                      : { scale: 1 }
                  }
                  transition={{ type: "spring", stiffness: 420, damping: 26 }}
                  className={`flex min-h-[38px] w-full items-center gap-2.5 rounded-[13px] border px-3 py-1.5 text-left backdrop-blur-md transition-colors ${showRight
                    ? "border-emerald-400/60 bg-emerald-400/15"
                    : showWrong
                      ? "border-rose-400/60 bg-rose-400/15"
                      : resolved
                        ? "border-white/10 bg-white/[0.04] opacity-55"
                        : "border-white/[0.17] hover:border-white/25"
                    }`}
                  style={
                    isIdle
                      ? {
                        background:
                          "linear-gradient(180deg, rgba(255,255,255,0.075) 0%, rgba(11,12,15,0.72) 100%)",
                        boxShadow:
                          "inset 0 1px 0 rgba(255,255,255,0.20), inset 0 -1px 0 rgba(255,255,255,0.05)",
                      }
                      : undefined
                  }
                >
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-[7px] text-[11px] font-bold ${showRight
                      ? "bg-emerald-400 text-[#0B0C0E]"
                      : showWrong
                        ? "bg-rose-400 text-[#0B0C0E]"
                        : "border border-white/16 bg-white/[0.08] text-white/90 shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]"
                      }`}
                  >
                    {showRight ? (
                      <motion.span
                        initial={
                          prefersReducedMotion
                            ? false
                            : { scale: 0.5, opacity: 0 }
                        }
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{
                          type: "spring",
                          stiffness: 480,
                          damping: 24,
                        }}
                      >
                        <HugeiconsIcon icon={Tick02Icon} size={12} strokeWidth={3} />
                      </motion.span>
                    ) : showWrong ? (
                      <motion.span
                        initial={
                          prefersReducedMotion
                            ? false
                            : { scale: 0.5, opacity: 0 }
                        }
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{
                          type: "spring",
                          stiffness: 480,
                          damping: 24,
                        }}
                      >
                        <HugeiconsIcon icon={Cancel01Icon} size={12} strokeWidth={3} />
                      </motion.span>
                    ) : (
                      String.fromCharCode(65 + idx)
                    )}
                  </span>
                  <span className="line-clamp-2 flex-1 text-[12.5px] leading-snug font-semibold text-white/95">
                    <ChemText text={choice} />
                  </span>
                </motion.button>
              );
            })}

            {resolved && (
              <button
                type="button"
                onClick={() => onStudyTopic(warmupQuestion)}
                className="inline-flex items-center gap-1.5 pt-0.5 text-[12px] font-bold"
                style={{ color: "var(--accent-on-dark)" }}
              >
                <HugeiconsIcon icon={BookOpen01Icon} size={13} />
                <span>Study this topic</span>
                <HugeiconsIcon icon={ArrowRight01Icon} size={12} />
              </button>
            )}
          </div>
        </>
      )}
    </GlassCardShell>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. READINESS: Smoked glass + glowing 3 concentric rings + capsule rows     */
/* -------------------------------------------------------------------------- */

export function ReadinessIndexCard({
  avgAccuracy,
  courseCoveragePct,
  weekDays,
  hapticsEnabled,
  visitCount = 0,
  ambientX,
  onViewProgress,
}: {
  avgAccuracy: number;
  courseCoveragePct: number;
  weekDays: WeekDayStatus[];
  hapticsEnabled: boolean;
  visitCount?: number;
  ambientX?: MotionValue<number>;
  onViewProgress: () => void;
}) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const glowFilterId = `readiness-glow-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const [spotlightLabel, setSpotlightLabel] = useState<string | null>(null);
  const spotlightTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (spotlightTimerRef.current) clearTimeout(spotlightTimerRef.current);
    };
  }, []);

  const handleSpotlight = (label: string) => {
    triggerHaptic("tap", hapticsEnabled);
    if (spotlightTimerRef.current) clearTimeout(spotlightTimerRef.current);
    if (spotlightLabel === label) {
      setSpotlightLabel(null);
      return;
    }
    setSpotlightLabel(label);
    spotlightTimerRef.current = setTimeout(() => {
      setSpotlightLabel(null);
    }, 1800);
  };

  const daysStudied = weekDays.filter((d) => d.done).length;
  const rhythmPct = Math.round((daysStudied / 7) * 100);
  const score = Math.min(
    100,
    Math.round(avgAccuracy * 0.5 + courseCoveragePct * 0.35 + rhythmPct * 0.15)
  );

  const badge =
    score >= 80
      ? "First Class Pace"
      : score >= 65
        ? "2:1 Lock-In"
        : score >= 45
          ? "Building Steam"
          : score > 0
            ? "Warm-Up Mode"
            : "Wake Up Abeg";

  const ringSpecs = [
    {
      label: "Accuracy",
      pct: avgAccuracy,
      r: 65,
      color: "var(--accent-on-dark)",
      glow: true,
      duration: 0.85,
    },
    {
      label: "Coverage",
      pct: courseCoveragePct,
      r: 52,
      color: "rgba(255,255,255,0.88)",
      glow: false,
      duration: 0.9,
    },
    {
      label: "7d Rhythm",
      pct: rhythmPct,
      r: 39,
      color: "rgba(255,255,255,0.45)",
      glow: false,
      duration: 0.95,
    },
  ];

  return (
    <GlassCardShell
      ariaLabel="Exam readiness index"
      meshVariant="readiness"
      ambientX={ambientX}
    >
      {/* Top header row */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-[14px] font-bold text-white">Exam readiness</span>
        <span
          className="inline-flex items-center gap-1.5 rounded-full border-[1.5px] px-2.5 py-0.5 text-[11px] font-bold"
          style={{
            borderColor:
              "color-mix(in srgb, var(--accent-on-dark) 75%, transparent)",
            color: "#FFFFFF",
            backgroundColor:
              "color-mix(in srgb, var(--accent-on-dark) 8%, transparent)",
          }}
        >
          <svg
            width="10"
            height="10"
            viewBox="0 0 10 10"
            fill="currentColor"
            aria-hidden="true"
          >
            <rect x="0.5" y="6" width="2" height="3.5" rx="0.6" />
            <rect x="4" y="3.5" width="2" height="6" rx="0.6" />
            <rect x="7.5" y="1" width="2" height="8.5" rx="0.6" />
          </svg>
          <span className="text-white">{badge}</span>
        </span>
      </div>

      {/* Centered gauge + spacious capsule stack */}
      <div className="flex flex-1 items-center gap-3.5">
        <div className="relative h-[122px] w-[122px] shrink-0">
          <svg
            viewBox="0 0 146 146"
            className="h-full w-full -rotate-90 overflow-visible"
            aria-hidden="true"
          >
            <defs>
              <filter
                id={glowFilterId}
                filterUnits="userSpaceOnUse"
                x="-40"
                y="-40"
                width="226"
                height="226"
              >
                <feGaussianBlur
                  in="SourceGraphic"
                  stdDeviation="4.5"
                  result="blur"
                />
                <feComponentTransfer in="blur" result="softBlur">
                  <feFuncA type="linear" slope="0.55" />
                </feComponentTransfer>
                <feMerge>
                  <feMergeNode in="softBlur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>
            {ringSpecs.map((ring, idx) => {
              const circ = 2 * Math.PI * ring.r;
              const target = circ * (1 - Math.max(6, ring.pct) / 100);
              const isSpotlit = spotlightLabel === ring.label;
              const isDimmed = spotlightLabel !== null && !isSpotlit;
              return (
                <motion.g
                  key={ring.label}
                  animate={{ opacity: isDimmed ? 0.22 : 1 }}
                  transition={{ duration: 0.24 }}
                >
                  <circle
                    cx="73"
                    cy="73"
                    r={ring.r}
                    fill="none"
                    stroke="rgba(255,255,255,0.10)"
                    strokeWidth="6.5"
                  />
                  <motion.circle
                    key={`${ring.label}-${visitCount}`}
                    cx="73"
                    cy="73"
                    r={ring.r}
                    fill="none"
                    stroke={ring.color}
                    strokeWidth="6.5"
                    strokeLinecap="round"
                    strokeDasharray={circ}
                    initial={prefersReducedMotion ? false : { strokeDashoffset: circ }}
                    animate={{
                      strokeDashoffset: target,
                      strokeWidth: isSpotlit ? 7.5 : 6.5,
                    }}
                    transition={{
                      strokeDashoffset: {
                        duration: ring.duration,
                        delay: prefersReducedMotion ? 0 : idx * 0.1,
                        ease: [0.22, 1, 0.36, 1],
                      },
                      strokeWidth: { duration: 0.2 },
                    }}
                    filter={
                      ring.glow || isSpotlit ? `url(#${glowFilterId})` : undefined
                    }
                  />
                </motion.g>
              );
            })}
          </svg>
          <div className="pointer-events-none absolute inset-0 flex translate-y-[1px] flex-col items-center justify-center text-center">
            <span
              className={`block h-[0.75em] font-display font-numeric leading-none font-bold tracking-normal text-white ${
                score >= 100 ? "text-[20px]" : "text-[26px]"
              }`}
            >
              <AnimatedNumber value={score} />
            </span>
            <span className="mt-[3px] block text-[7.5px] leading-none font-semibold tracking-normal text-white/50">
              of 100
            </span>
          </div>
        </div>

        <div className="min-w-0 flex-1 space-y-1.5">
          {ringSpecs.map((m) => {
            const isSpotlit = spotlightLabel === m.label;
            const isDimmed = spotlightLabel !== null && !isSpotlit;
            return (
              <motion.button
                key={m.label}
                type="button"
                onClick={() => handleSpotlight(m.label)}
                whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
                aria-pressed={isSpotlit}
                className={`flex w-full items-center justify-between gap-2 rounded-full border px-3 py-1.5 text-left text-[12px] transition-colors ${isSpotlit
                  ? "border-white/32 bg-white/[0.12]"
                  : isDimmed
                    ? "border-white/10 bg-white/[0.04] opacity-50"
                    : "border-white/12 bg-white/[0.06] hover:border-white/22"
                  }`}
              >
                <span className="inline-flex items-center gap-2 font-medium text-white/80">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: m.color }}
                  />
                  {m.label}
                </span>
                <span className="font-bold tabular-nums text-white">
                  {m.pct}%
                </span>
              </motion.button>
            );
          })}
        </div>
      </div>

      <button
        type="button"
        onClick={onViewProgress}
        className="flex w-full items-center justify-center gap-2 rounded-full border border-white/14 bg-white/[0.07] py-2 text-[12.5px] font-bold text-white transition-colors hover:bg-white/[0.12]"
      >
        <span>See full progress</span>
        <HugeiconsIcon icon={ArrowRight01Icon} size={15} />
      </button>
    </GlassCardShell>
  );
}
