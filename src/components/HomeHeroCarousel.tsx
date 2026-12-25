"use client";

import { useMemo, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { DatePickerSheet } from "@/components/DatePickerSheet";
import { ExamCalendarSheet } from "@/components/ExamCalendarSheet";
import {
  ExamWarRoomCard,
  ReadinessIndexCard,
  StreakHeroCard,
  WarmupHeroCard,
  type DailyWarmupQuestion,
  type ExamTarget,
  type HeroSlideId,
  type WeekDayStatus,
} from "@/components/hero/HeroSlideCards";
import { triggerHaptic } from "@/lib/haptics";
import type { CourseSummary } from "@/types/quiz";

export type { DailyWarmupQuestion };

interface HomeHeroCarouselProps {
  userId: string;
  streakCount: number;
  dailyDone: number;
  dailyGoal: number;
  studiedDates: string[];
  defaultCourse: CourseSummary | null;
  courseCoveragePct: number;
  avgAccuracy: number;
  warmupQuestion: DailyWarmupQuestion | null;
  hapticsEnabled: boolean;
  onOpenCourse: (course: CourseSummary) => void;
  onLaunchQuickDrill: (course: CourseSummary) => void;
  onAnswerWarmup: (q: DailyWarmupQuestion, isCorrect: boolean, chosenAnswer: string) => void;
  onStudyTopic: (
    courseCode: string,
    sectionTitle: string,
    warmupCtx?: DailyWarmupQuestion
  ) => void;
  onViewProgress: () => void;
}

const WEEKDAY_LETTERS = ["S", "M", "T", "W", "T", "F", "S"] as const;
const WEEKDAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

const SLIDE_LABELS: Record<HeroSlideId, string> = {
  streak: "Show streak and momentum card",
  warmup: "Show 60-second brain warmup card",
  exam: "Show exam war-room countdown card",
  readiness: "Show exam readiness index card",
};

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

function CarouselSlideFrame({
  index,
  slideProgress,
  reducedMotion,
  children,
}: {
  index: number;
  slideProgress: MotionValue<number>;
  reducedMotion: boolean;
  children: (ambientX: MotionValue<number>) => React.ReactNode;
}) {
  const delta = useTransform(slideProgress, (p) => p - index);
  const scale = useTransform(
    delta,
    [-1, 0, 1],
    reducedMotion ? [1, 1, 1] : [0.965, 1, 0.965]
  );
  const opacity = useTransform(
    delta,
    [-1, 0, 1],
    reducedMotion ? [1, 1, 1] : [0.78, 1, 0.78]
  );
  const rotateY = useTransform(
    delta,
    [-1, 0, 1],
    reducedMotion ? [0, 0, 0] : [2, 0, -2]
  );
  const ambientX = useTransform(
    delta,
    [-1, 0, 1],
    reducedMotion ? [0, 0, 0] : [-14, 0, 14]
  );

  return (
    <div
      className="flex w-full shrink-0 snap-center"
      style={{ perspective: 900 }}
    >
      <motion.div
        className="flex w-full will-change-transform"
        style={{ scale, opacity, rotateY, transformOrigin: "center center" }}
      >
        {children(ambientX)}
      </motion.div>
    </div>
  );
}

function CarouselPaginationDot({
  index,
  slideProgress,
  label,
  onClick,
}: {
  index: number;
  slideProgress: MotionValue<number>;
  label: string;
  onClick: () => void;
}) {
  const distance = useTransform(slideProgress, (p) =>
    Math.min(1, Math.abs(p - index))
  );
  const width = useTransform(distance, [0, 1], [24, 6]);
  const accentOpacity = useTransform(distance, [0, 0.75, 1], [1, 0.25, 0]);

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="py-1 focus:outline-none"
    >
      <motion.span
        className="relative block h-1.5 overflow-hidden rounded-full bg-ink/20"
        style={{ width }}
      >
        <motion.span
          aria-hidden="true"
          className="accent-transition absolute inset-0 rounded-full bg-accent"
          style={{ opacity: accentOpacity }}
        />
      </motion.span>
    </button>
  );
}

export function HomeHeroCarousel({
  userId,
  streakCount,
  dailyDone,
  dailyGoal,
  studiedDates,
  defaultCourse,
  courseCoveragePct,
  avgAccuracy,
  warmupQuestion,
  hapticsEnabled,
  onOpenCourse,
  onLaunchQuickDrill,
  onAnswerWarmup,
  onStudyTopic,
  onViewProgress,
}: HomeHeroCarouselProps) {
  const storageKey = `quizzy_exam_target_${userId}`;
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const prefersReducedMotion = Boolean(useReducedMotion());
  const { scrollXProgress } = useScroll({ container: scrollerRef });

  const [todayKey] = useState(() => toLocalDateKey(new Date()));
  const [currentHour] = useState(() => new Date().getHours());
  const [activeSlide, setActiveSlide] = useState(0);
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
  const [calendarSheetOpen, setCalendarSheetOpen] = useState(false);
  const [calendarSheetJustSaved, setCalendarSheetJustSaved] = useState(false);

  // Lock initial context-based slide priority on mount so cards stay stable while user interacts
  const [priorityMode] = useState<"exam_soon" | "protect_streak" | "default">(() => {
    const storedTarget = readStoredExamTarget(storageKey);
    if (storedTarget && daysUntil(storedTarget.dateISO) <= 5) {
      return "exam_soon";
    }
    if (dailyDone === 0 && new Date().getHours() >= 19) {
      return "protect_streak";
    }
    return "default";
  });

  const weekDays = useMemo<WeekDayStatus[]>(() => {
    const studiedSet = new Set(studiedDates);
    const out: WeekDayStatus[] = [];

    for (let offset = 6; offset >= 0; offset--) {
      const d = new Date();
      d.setDate(d.getDate() - offset);
      const dateKey = toLocalDateKey(d);
      const isToday = dateKey === todayKey;
      const done = studiedSet.has(dateKey) || (isToday && dailyDone > 0);
      out.push({
        dateKey,
        label: WEEKDAY_LETTERS[d.getDay()],
        shortName: WEEKDAY_SHORT[d.getDay()],
        done,
        isToday,
      });
    }
    return out;
  }, [studiedDates, dailyDone, todayKey]);

  const orderedSlides = useMemo<HeroSlideId[]>(() => {
    const base: HeroSlideId[] = ["streak", "exam", "warmup", "readiness"];

    let lead: HeroSlideId = "streak";
    if (priorityMode === "exam_soon") {
      lead = "exam";
    } else if (priorityMode === "protect_streak") {
      lead = "streak";
    }

    return [lead, ...base.filter((id) => id !== lead)];
  }, [priorityMode]);

  const maxSlideIndex = Math.max(1, orderedSlides.length - 1);
  const slideProgress = useTransform(scrollXProgress, (p) => p * maxSlideIndex);

  const [slideVisits, setSlideVisits] = useState<Record<HeroSlideId, number>>(
    () => ({
      streak: orderedSlides[0] === "streak" ? 1 : 0,
      exam: orderedSlides[0] === "exam" ? 1 : 0,
      warmup: orderedSlides[0] === "warmup" ? 1 : 0,
      readiness: orderedSlides[0] === "readiness" ? 1 : 0,
    })
  );

  const activateSlide = (idx: number) => {
    if (idx === activeSlide) return;
    setActiveSlide(idx);
    const slideId = orderedSlides[idx];
    if (slideId) {
      setSlideVisits((prev) => ({
        ...prev,
        [slideId]: (prev[slideId] ?? 0) + 1,
      }));
    }
  };

  const scrollToSlide = (idx: number) => {
    triggerHaptic("tap", hapticsEnabled);
    activateSlide(idx);
    const container = scrollerRef.current;
    if (!container) return;
    const child = container.children[idx] as HTMLElement | undefined;
    if (!child) return;
    const targetLeft =
      child.offsetLeft - (container.clientWidth - child.offsetWidth) / 2;
    container.scrollTo({
      left: Math.max(0, targetLeft),
      behavior: "smooth",
    });
  };

  const handleScroll = () => {
    const container = scrollerRef.current;
    if (!container) return;
    const viewportCenter = container.scrollLeft + container.clientWidth / 2;
    let closestIdx = 0;
    let smallestDistance = Infinity;

    for (let i = 0; i < container.children.length; i++) {
      const child = container.children[i] as HTMLElement;
      const childCenter = child.offsetLeft + child.offsetWidth / 2;
      const distance = Math.abs(childCenter - viewportCenter);
      if (distance < smallestDistance) {
        smallestDistance = distance;
        closestIdx = i;
      }
    }

    if (closestIdx !== activeSlide) {
      activateSlide(closestIdx);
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
    setCalendarSheetJustSaved(true);
    setCalendarSheetOpen(true);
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

  const isEveningIdle = dailyDone === 0 && currentHour >= 19;

  return (
    <div className="space-y-2.5">
      <div
        ref={scrollerRef}
        onScroll={handleScroll}
        className="no-scrollbar relative flex w-full snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth"
      >
        {orderedSlides.map((slideId, idx) => (
          <CarouselSlideFrame
            key={slideId}
            index={idx}
            slideProgress={slideProgress}
            reducedMotion={prefersReducedMotion}
          >
            {(ambientX) => (
              <>
                {slideId === "streak" && (
                  <StreakHeroCard
                    streakCount={streakCount}
                    dailyDone={dailyDone}
                    dailyGoal={dailyGoal}
                    weekDays={weekDays}
                    isEveningIdle={isEveningIdle}
                    hapticsEnabled={hapticsEnabled}
                    isActive={idx === activeSlide}
                    ambientX={ambientX}
                    priorityBadge={
                      priorityMode === "protect_streak"
                        ? "Protect your streak"
                        : undefined
                    }
                  />
                )}

                {slideId === "warmup" && (
                  <WarmupHeroCard
                    userId={userId}
                    todayKey={todayKey}
                    warmupQuestion={warmupQuestion}
                    defaultCourse={defaultCourse}
                    hapticsEnabled={hapticsEnabled}
                    ambientX={ambientX}
                    onAnswerWarmup={onAnswerWarmup}
                    onStudyTopic={(q) =>
                      onStudyTopic(q.courseCode, q.sectionTitle, q)
                    }
                    onOpenCourse={onOpenCourse}
                  />
                )}

                {slideId === "exam" && (
                  <ExamWarRoomCard
                    examTarget={examTarget}
                    editing={editing}
                    draftTitle={draftTitle}
                    draftDate={draftDate}
                    daysLeft={daysLeft}
                    recommendedPace={recommendedPace}
                    courseCoveragePct={courseCoveragePct}
                    defaultCourse={defaultCourse}
                    hapticsEnabled={hapticsEnabled}
                    isActive={idx === activeSlide}
                    visitCount={slideVisits.exam}
                    ambientX={ambientX}
                    priorityBadge={
                      priorityMode === "exam_soon" ? "Exam soon" : undefined
                    }
                    addDaysISO={addDaysISO}
                    formatTargetDate={formatTargetDate}
                    setDraftTitle={setDraftTitle}
                    setDraftDate={setDraftDate}
                    setEditing={setEditing}
                    onOpenDatePicker={() => setDatePickerOpen(true)}
                    onOpenCalendarSheet={() => {
                      setCalendarSheetJustSaved(false);
                      setCalendarSheetOpen(true);
                    }}
                    onSaveTarget={saveExamTarget}
                    onLaunchQuickDrill={onLaunchQuickDrill}
                    onOpenCourse={onOpenCourse}
                  />
                )}

                {slideId === "readiness" && (
                  <ReadinessIndexCard
                    avgAccuracy={avgAccuracy}
                    courseCoveragePct={courseCoveragePct}
                    weekDays={weekDays}
                    hapticsEnabled={hapticsEnabled}
                    visitCount={slideVisits.readiness}
                    ambientX={ambientX}
                    onViewProgress={onViewProgress}
                  />
                )}
              </>
            )}
          </CarouselSlideFrame>
        ))}
      </div>

      {/* Smooth Expanding Pill Pagination */}
      <div className="flex items-center justify-center gap-1.5">
        {orderedSlides.map((slideId, idx) => (
          <CarouselPaginationDot
            key={slideId}
            index={idx}
            slideProgress={slideProgress}
            label={SLIDE_LABELS[slideId]}
            onClick={() => scrollToSlide(idx)}
          />
        ))}
      </div>

      <AnimatePresence>
        {datePickerOpen && (
          <DatePickerSheet
            value={draftDate}
            minDate={todayKey}
            hapticsEnabled={hapticsEnabled}
            onSelect={(iso) => {
              setDraftDate(iso);
              setDatePickerOpen(false);
            }}
            onClose={() => setDatePickerOpen(false)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {calendarSheetOpen && examTarget && (
          <ExamCalendarSheet
            examTitle={examTarget.title}
            examDateISO={examTarget.dateISO}
            formattedDate={formatTargetDate(examTarget.dateISO)}
            daysLeft={daysLeft}
            recommendedPace={recommendedPace}
            userId={userId}
            hapticsEnabled={hapticsEnabled}
            justSaved={calendarSheetJustSaved}
            onClose={() => {
              setCalendarSheetOpen(false);
              setCalendarSheetJustSaved(false);
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
