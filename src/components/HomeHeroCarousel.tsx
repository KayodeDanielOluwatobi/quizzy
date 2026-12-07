"use client";

import { useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowDown01Icon,
  ArrowRight01Icon,
  Calendar03Icon,
  FireIcon,
  PencilEdit01Icon,
  Target02Icon,
  Tick02Icon,
} from "@hugeicons/core-free-icons";
import { DatePickerSheet } from "@/components/DatePickerSheet";
import { triggerHaptic } from "@/lib/haptics";
import type { CourseSummary } from "@/types/quiz";

interface ExamTarget {
  title: string;
  dateISO: string;
}

interface WeakTopicSummary {
  courseCode: string;
  sectionTitle: string;
  accuracy: number;
}

interface HomeHeroCarouselProps {
  userId: string;
  streakCount: number;
  dailyDone: number;
  dailyGoal: number;
  studiedDates: string[];
  defaultCourse: CourseSummary | null;
  weakestTopic: WeakTopicSummary | null;
  hapticsEnabled: boolean;
  onOpenCourse: (course: CourseSummary) => void;
  onDrillTopic: (courseCode: string, sectionTitle: string) => void;
}

const WEEKDAY_LETTERS = ["S", "M", "T", "W", "T", "F", "S"] as const;

export function toLocalDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function addDaysISO(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return toLocalDateKey(d);
}

function daysUntil(dateISO: string): number {
  const parts = dateISO.split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return 0;
  const target = new Date(parts[0], parts[1] - 1, parts[2]);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  target.setHours(0, 0, 0, 0);
  return Math.max(
    0,
    Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
  );
}

function formatTargetDate(dateISO: string): string {
  const parts = dateISO.split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return dateISO;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function readStoredExamTarget(key: string): ExamTarget | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ExamTarget>;
    if (parsed.title && parsed.dateISO) {
      return { title: parsed.title, dateISO: parsed.dateISO };
    }
  } catch {
    // Ignore malformed stored target
  }
  return null;
}

export function HomeHeroCarousel({
  userId,
  streakCount,
  dailyDone,
  dailyGoal,
  studiedDates,
  defaultCourse,
  weakestTopic,
  hapticsEnabled,
  onOpenCourse,
  onDrillTopic,
}: HomeHeroCarouselProps) {
  const storageKey = `quizzy_exam_target_${userId}`;
  const scrollerRef = useRef<HTMLDivElement | null>(null);

  const [activeSlide, setActiveSlide] = useState<0 | 1>(0);
  const [examTarget, setExamTarget] = useState<ExamTarget | null>(() =>
    readStoredExamTarget(storageKey)
  );
  const [editing, setEditing] = useState<boolean>(
    () => !readStoredExamTarget(storageKey)
  );
  const [draftTitle, setDraftTitle] = useState<string>(
    () =>
      readStoredExamTarget(storageKey)?.title ||
      (defaultCourse ? `${defaultCourse.code} Exam` : "Next Exam")
  );
  const [draftDate, setDraftDate] = useState<string>(
    () => readStoredExamTarget(storageKey)?.dateISO || addDaysISO(7)
  );
  const [datePickerOpen, setDatePickerOpen] = useState(false);

  const dailyPct = Math.min(
    100,
    Math.round((dailyDone / Math.max(1, dailyGoal)) * 100)
  );
  const remainingForGoal = Math.max(0, dailyGoal - dailyDone);

  // SVG progress ring geometry (r = 31 -> circumference ~= 194.78)
  const radius = 31;
  const circumference = 2 * Math.PI * radius;
  const visiblePct = dailyDone === 0 ? 8 : Math.max(10, dailyPct);
  const dashOffset = circumference - (visiblePct / 100) * circumference;

  const weekDays = useMemo(() => {
    const studiedSet = new Set(studiedDates);
    const todayKey = toLocalDateKey(new Date());
    const out: {
      dateKey: string;
      label: string;
      done: boolean;
      isToday: boolean;
    }[] = [];

    for (let offset = 6; offset >= 0; offset--) {
      const d = new Date();
      d.setDate(d.getDate() - offset);
      const dateKey = toLocalDateKey(d);
      const isToday = dateKey === todayKey;
      const done = studiedSet.has(dateKey) || (isToday && dailyDone > 0);
      out.push({
        dateKey,
        label: WEEKDAY_LETTERS[d.getDay()],
        done,
        isToday,
      });
    }
    return out;
  }, [studiedDates, dailyDone]);

  const scrollToSlide = (idx: 0 | 1) => {
    triggerHaptic("tap", hapticsEnabled);
    setActiveSlide(idx);
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollTo({
      left: idx * el.clientWidth,
      behavior: "smooth",
    });
  };

  const handleScroll = () => {
    const el = scrollerRef.current;
    if (!el || el.clientWidth === 0) return;
    const nextIdx = el.scrollLeft >= el.clientWidth * 0.5 ? 1 : 0;
    if (nextIdx !== activeSlide) {
      setActiveSlide(nextIdx);
    }
  };

  const saveExamTarget = (titleRaw: string, dateISO: string) => {
    const cleanTitle =
      titleRaw.trim() ||
      (defaultCourse ? `${defaultCourse.code} Exam` : "Next Exam");
    const cleanDate = dateISO || addDaysISO(7);
    const nextTarget: ExamTarget = { title: cleanTitle, dateISO: cleanDate };
    setExamTarget(nextTarget);
    setDraftTitle(cleanTitle);
    setDraftDate(cleanDate);
    setEditing(false);
    triggerHaptic("correct", hapticsEnabled);
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(storageKey, JSON.stringify(nextTarget));
      } catch {
        // Ignore storage quota errors
      }
    }
  };

  const daysLeft = examTarget ? daysUntil(examTarget.dateISO) : 0;
  const recommendedPace = examTarget
    ? Math.max(
        10,
        Math.ceil(
          (defaultCourse?.questionCount || 60) / Math.max(1, daysLeft || 1)
        )
      )
    : 10;

  return (
    <div className="space-y-2.5">
      <div
        ref={scrollerRef}
        onScroll={handleScroll}
        className="no-scrollbar flex w-full snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth"
      >
        {/* SLIDE 1: Streak Ring + 7-Day Checkmarks */}
        <section
          aria-label="Streak and daily progress"
          className="flex w-full shrink-0 snap-center flex-col justify-between rounded-[22px] bg-card-strong p-5 text-white shadow-sm"
        >
          <div className="flex items-center gap-4">
            {/* Circular accent progress ring around flame */}
            <div className="relative flex h-[76px] w-[76px] shrink-0 items-center justify-center">
              <svg
                className="h-full w-full -rotate-90"
                viewBox="0 0 80 80"
                aria-hidden="true"
              >
                <circle
                  cx="40"
                  cy="40"
                  r={radius}
                  fill="none"
                  stroke="rgba(255, 255, 255, 0.16)"
                  strokeWidth="6.5"
                />
                <motion.circle
                  cx="40"
                  cy="40"
                  r={radius}
                  fill="none"
                  stroke="var(--accent-on-dark)"
                  strokeWidth="6.5"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  initial={false}
                  animate={{ strokeDashoffset: dashOffset }}
                  transition={{ type: "spring", stiffness: 220, damping: 26 }}
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <HugeiconsIcon
                  icon={FireIcon}
                  size={25}
                  className="accent-transition"
                  style={{ color: "var(--accent-on-dark)" }}
                />
              </div>
            </div>

            <div className="min-w-0 flex-1">
              <p className="font-display text-[24px] font-extrabold leading-tight tracking-tight tabular-nums">
                {streakCount} {streakCount === 1 ? "day" : "day"} streak
              </p>
              <p className="mt-1 text-xs font-medium text-white/75">
                {remainingForGoal > 0
                  ? `${remainingForGoal} more question${remainingForGoal === 1 ? "" : "s"} to hit today's goal`
                  : "Daily goal complete. Streak locked in!"}
              </p>
            </div>
          </div>

          {/* Rolling 7-day checkmark row */}
          <div className="mt-5 grid grid-cols-7 gap-2">
            {weekDays.map((day) => (
              <div
                key={day.dateKey}
                className="flex flex-col items-center gap-1.5"
              >
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors ${
                    day.done
                      ? "accent-transition"
                      : day.isToday
                        ? "border bg-white/[0.08] text-white/35"
                        : "border border-white/15 bg-white/[0.06] text-white/25"
                  }`}
                  style={
                    day.done
                      ? {
                          backgroundColor: "var(--accent-on-dark)",
                          color: "var(--on-accent-dark)",
                        }
                      : day.isToday
                        ? { borderColor: "var(--accent-on-dark)" }
                        : undefined
                  }
                  aria-label={`${day.label}: ${day.done ? "studied" : "no study recorded"}`}
                >
                  <HugeiconsIcon
                    icon={Tick02Icon}
                    size={16}
                    strokeWidth={2.6}
                  />
                </div>
                <span
                  className={`text-[11px] font-bold ${
                    day.isToday ? "text-white" : "text-white/55"
                  }`}
                >
                  {day.label}
                </span>
              </div>
            ))}
          </div>

          <p className="mt-4 text-xs font-medium text-white/70">
            {dailyDone} of {dailyGoal} questions today.{" "}
            {remainingForGoal > 0
              ? "Keep going for bonus XP."
              : "Bonus XP unlocked!"}
          </p>
        </section>

        {/* SLIDE 2: Live Exam Countdown & Focus Sniper */}
        <section
          aria-label="Exam countdown and focus"
          className="flex w-full shrink-0 snap-center flex-col justify-between rounded-[22px] bg-card-strong p-5 text-white shadow-sm"
        >
          {editing || !examTarget ? (
            <div className="flex h-full flex-col justify-between space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10"
                    style={{ color: "var(--accent-on-dark)" }}
                  >
                    <HugeiconsIcon icon={Calendar03Icon} size={18} />
                  </div>
                  <div>
                    <p className="font-display text-base font-extrabold leading-tight">
                      Exam countdown
                    </p>
                    <p className="text-[11px] text-white/65">
                      Set your next test or incourse date
                    </p>
                  </div>
                </div>
                {examTarget && (
                  <button
                    type="button"
                    onClick={() => setEditing(false)}
                    className="text-xs font-bold text-white/65 hover:text-white"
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
                  className="w-full rounded-[12px] border border-white/15 bg-white/10 px-3 py-2 text-xs font-semibold text-white placeholder:text-white/45 focus:border-white/50 focus:outline-none"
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
                        className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition-colors ${
                          active
                            ? ""
                            : "bg-white/10 text-white/80 hover:bg-white/15"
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
                      setDatePickerOpen(true);
                    }}
                    aria-label="Choose exam date"
                    className="ml-auto inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 pl-3.5 pr-4 py-1.5 text-[11px] font-bold text-white transition-colors hover:bg-white/15"
                  >
                    <HugeiconsIcon
                      icon={Calendar03Icon}
                      size={13}
                      className="shrink-0"
                      style={{ color: "var(--accent-on-dark)" }}
                    />
                    <span>{formatTargetDate(draftDate)}</span>
                    <HugeiconsIcon
                      icon={ArrowDown01Icon}
                      size={13}
                      className="shrink-0 text-white/75"
                    />
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={() => saveExamTarget(draftTitle, draftDate)}
                className="accent-transition w-full rounded-full py-2.5 text-xs font-extrabold"
                style={{
                  backgroundColor: "var(--accent-on-dark)",
                  color: "var(--on-accent-dark)",
                }}
              >
                Save countdown
              </button>
            </div>
          ) : (
            <div className="flex h-full flex-col justify-between">
              <div className="flex items-center gap-4">
                <div
                  className="flex h-[76px] w-[76px] shrink-0 flex-col items-center justify-center rounded-full border-[5px] bg-white/5"
                  style={{ borderColor: "var(--accent-on-dark)" }}
                >
                  {daysLeft === 0 ? (
                    <span
                      className="font-display text-sm font-extrabold"
                      style={{ color: "var(--accent-on-dark)" }}
                    >
                      Today
                    </span>
                  ) : (
                    <>
                      <span className="font-display text-[22px] font-extrabold leading-none tabular-nums text-white">
                        {daysLeft}
                      </span>
                      <span className="mt-0.5 text-[10px] font-bold uppercase tracking-wide text-white/65">
                        {daysLeft === 1 ? "day" : "days"}
                      </span>
                    </>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-white/65">
                      Exam countdown · {formatTargetDate(examTarget.dateISO)}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic("tap", hapticsEnabled);
                        setDraftTitle(examTarget.title);
                        setDraftDate(examTarget.dateISO);
                        setEditing(true);
                      }}
                      className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold text-white/80 hover:bg-white/15"
                    >
                      <HugeiconsIcon icon={PencilEdit01Icon} size={11} />
                      <span>Edit</span>
                    </button>
                  </div>
                  <p className="mt-1 truncate font-display text-[20px] font-extrabold leading-tight">
                    {examTarget.title}
                  </p>
                  <p className="mt-1 text-xs font-medium text-white/75">
                    Pace: ~{recommendedPace} questions/day
                  </p>
                </div>
              </div>

              <div className="mt-5 space-y-2.5">
                {weakestTopic ? (
                  <button
                    type="button"
                    onClick={() =>
                      onDrillTopic(
                        weakestTopic.courseCode,
                        weakestTopic.sectionTitle
                      )
                    }
                    className="flex w-full items-center justify-between gap-2 rounded-[14px] border border-white/15 bg-white/8 px-3.5 py-2.5 text-left transition-colors hover:bg-white/12"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <HugeiconsIcon
                        icon={Target02Icon}
                        size={15}
                        className="shrink-0"
                        style={{ color: "var(--accent-on-dark)" }}
                      />
                      <span className="truncate text-xs font-semibold text-white">
                        Weakest: {weakestTopic.courseCode} ·{" "}
                        {weakestTopic.sectionTitle} ({weakestTopic.accuracy}%)
                      </span>
                    </div>
                    <span
                      className="inline-flex shrink-0 items-center gap-0.5 text-[11px] font-extrabold"
                      style={{ color: "var(--accent-on-dark)" }}
                    >
                      Drill
                      <HugeiconsIcon icon={ArrowRight01Icon} size={13} />
                    </span>
                  </button>
                ) : (
                  defaultCourse && (
                    <button
                      type="button"
                      onClick={() => onOpenCourse(defaultCourse)}
                      className="flex w-full items-center justify-between gap-2 rounded-[14px] border border-white/15 bg-white/8 px-3.5 py-2.5 text-left transition-colors hover:bg-white/12"
                    >
                      <span className="truncate text-xs font-semibold text-white">
                        Ready to drill {defaultCourse.code}?
                      </span>
                      <span
                        className="inline-flex shrink-0 items-center gap-0.5 text-[11px] font-extrabold"
                        style={{ color: "var(--accent-on-dark)" }}
                      >
                        Practice
                        <HugeiconsIcon icon={ArrowRight01Icon} size={13} />
                      </span>
                    </button>
                  )
                )}

                <p className="text-[11px] font-medium text-white/60">
                  {daysLeft === 0
                    ? "Exam day is here. Stay calm and trust your prep."
                    : "Stay consistent to beat the curve before exam day."}
                </p>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Pagination indicator pills */}
      <div className="flex items-center justify-center gap-2">
        <button
          type="button"
          onClick={() => scrollToSlide(0)}
          aria-label="Show streak card"
          className={`h-1.5 rounded-full transition-all ${
            activeSlide === 0
              ? "accent-transition w-5 bg-accent"
              : "w-1.5 bg-ink/20"
          }`}
        />
        <button
          type="button"
          onClick={() => scrollToSlide(1)}
          aria-label="Show exam countdown card"
          className={`h-1.5 rounded-full transition-all ${
            activeSlide === 1
              ? "accent-transition w-5 bg-accent"
              : "w-1.5 bg-ink/20"
          }`}
        />
      </div>

      <AnimatePresence>
        {datePickerOpen && (
          <DatePickerSheet
            value={draftDate}
            minDate={toLocalDateKey(new Date())}
            hapticsEnabled={hapticsEnabled}
            onSelect={(iso) => {
              setDraftDate(iso);
              setDatePickerOpen(false);
            }}
            onClose={() => setDatePickerOpen(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
