"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Home01Icon,
  BookOpen01Icon,
  Award01Icon,
  UserIcon,
  FireIcon,
  PlayIcon,
  Clock01Icon,
  SparklesIcon,
  Cancel01Icon,
  Tick02Icon,
  Logout01Icon,
  Loading03Icon,
} from "@hugeicons/core-free-icons";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/components/AuthProvider";
import { WelcomeScreen } from "@/components/WelcomeScreen";
import { SelectField } from "@/components/SelectField";
import {
  HomeHeroCarousel,
  toLocalDateKey,
} from "@/components/HomeHeroCarousel";
import {
  ACCENT_SWATCHES,
  CHOWDECK_GREETINGS,
  FUTA_DEPARTMENTS,
  LEVELS,
  SCHOOLS,
  getCourseMeta,
  isCourseEligibleForProfile,
} from "@/lib/brand";
import { triggerHaptic } from "@/lib/haptics";
import type { CourseSection, CourseSummary } from "@/types/quiz";

type TabId = "home" | "courses" | "progress" | "profile";

const TAB_ORDER: Record<TabId, number> = {
  home: 0,
  courses: 1,
  progress: 2,
  profile: 3,
};

const TAB_VARIANTS = {
  enter: (dir: number) => ({
    opacity: 0,
    x: dir >= 0 ? 18 : -18,
  }),
  center: {
    opacity: 1,
    x: 0,
  },
  exit: (dir: number) => ({
    opacity: 0,
    x: dir >= 0 ? -14 : 14,
  }),
};

interface TopicProgress {
  courseCode: string;
  sectionTitle: string;
  attempts: number;
  correct: number;
  accuracy: number;
}

interface QuizHistoryItem {
  id: string;
  course_code: string;
  course_title: string;
  mode: "tutor" | "exam";
  score: number;
  total_questions: number;
  accuracy_pct: number;
  elapsed_seconds: number;
  xp_earned: number;
  completed_at: string;
}

function formatHistoryDuration(secs: number): string {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${m}:${s < 10 ? "0" : ""}${s}`;
}

function formatShortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function getTimeGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning,";
  if (hour < 17) return "Good afternoon,";
  return "Good evening,";
}

export default function HomePage() {
  const router = useRouter();
  const {
    user,
    profile,
    loading: authLoading,
    firstName,
    fullName,
    avatarUrl,
    signOut,
    updateProfile,
    applyAccentPreview,
  } = useAuth();

  const [navState, setNavState] = useState<{ tab: TabId; dir: number }>({
    tab: "home",
    dir: 1,
  });
  const tab = navState.tab;
  const navDir = navState.dir;

  const switchTab = (next: TabId) => {
    setNavState((prev) => {
      if (prev.tab === next) return prev;
      return {
        tab: next,
        dir: TAB_ORDER[next] > TAB_ORDER[prev.tab] ? 1 : -1,
      };
    });
  };
  const [allCourses, setAllCourses] = useState<CourseSummary[]>([]);
  const [loadingCourses, setLoadingCourses] = useState(true);
  const [courseAccuracy, setCourseAccuracy] = useState<Record<string, number>>({});
  const [topicStats, setTopicStats] = useState<TopicProgress[]>([]);
  const [studiedDates, setStudiedDates] = useState<string[]>([]);
  const [quizHistory, setQuizHistory] = useState<QuizHistoryItem[]>([]);
  const [lastCourseCode, setLastCourseCode] = useState<string>("BCH 301");
  const [lastSectionTitle, setLastSectionTitle] = useState<string>(
    "Foundations of Metabolism & Carbohydrates"
  );
  const [tutorCheckpoints, setTutorCheckpoints] = useState<
    Record<
      string,
      { currentIdx: number; totalQuestions: number; sectionTitle: string; updatedAt: string }
    >
  >({});

  const [greetingIndex, setGreetingIndex] = useState(0);
  const [selectedCourseSheet, setSelectedCourseSheet] =
    useState<CourseSummary | null>(null);
  const [formatInfoCourse, setFormatInfoCourse] =
    useState<CourseSummary | null>(null);
  const [modeChoice, setModeChoice] = useState<"tutor" | "exam">("tutor");
  const [examMinutes, setExamMinutes] = useState<number>(45);

  useEffect(() => {
    const id = setInterval(() => {
      setGreetingIndex((p) => (p + 1) % CHOWDECK_GREETINGS.length);
    }, 10 * 60 * 1000);
    return () => clearInterval(id);
  }, []);

  // Redirect new users to onboarding before entering Home
  useEffect(() => {
    if (!authLoading && user && profile && !profile.onboarded) {
      router.replace("/onboarding");
    }
  }, [authLoading, user, profile, router]);

  // Load courses & user attempt statistics
  useEffect(() => {
    if (!user || !profile?.onboarded) return;
    let active = true;

    async function loadDashboardData() {
      setLoadingCourses(true);

      const { data: secData } = await supabase
        .from("course_sections")
        .select("id, course_code, section_title, questions")
        .order("id", { ascending: true });

      if (!active) return;

      const grouped = new Map<string, CourseSummary>();
      (secData as CourseSection[] | null)?.forEach((sec) => {
        const qs = Array.isArray(sec.questions) ? sec.questions : [];
        const hasMtf = qs.some((q) => q.type === "mtf");
        const hasMcq = qs.some((q) => !q.type || q.type === "mcq");
        const meta = getCourseMeta(sec.course_code, sec.section_title);

        const existing = grouped.get(sec.course_code);
        if (existing) {
          existing.sectionCount += 1;
          existing.questionCount += qs.length;
          existing.hasMtf = existing.hasMtf || hasMtf;
          existing.hasMcq = existing.hasMcq || hasMcq;
          existing.modules.push(sec.section_title);
        } else {
          grouped.set(sec.course_code, {
            code: sec.course_code,
            title: meta.title,
            deptBadge: meta.deptBadge,
            format: meta.format,
            sectionCount: 1,
            questionCount: qs.length,
            hasMtf,
            hasMcq,
            modules: [sec.section_title],
          });
        }
      });

      const list = Array.from(grouped.values()).sort((a, b) => {
        if (a.code === "BCH 301") return -1;
        if (b.code === "BCH 301") return 1;
        return a.code.localeCompare(b.code);
      });
      setAllCourses(list);

      // Read local Tutor Mode resume checkpoints
      if (typeof window !== "undefined") {
        const checkpoints: Record<
          string,
          { currentIdx: number; totalQuestions: number; sectionTitle: string; updatedAt: string }
        > = {};
        let mostRecentCourse: { code: string; sectionTitle: string; updatedAt: string } | null =
          null;

        list.forEach((c) => {
          const key = `quizzy_tutor_${user!.id}_${c.code.replace(/\s+/g, "_")}`;
          const raw = localStorage.getItem(key);
          if (raw) {
            try {
              const parsed = JSON.parse(raw) as {
                currentIdx?: number;
                totalQuestions?: number;
                sectionTitle?: string;
                updatedAt?: string;
              };
              const idx = parsed.currentIdx || 0;
              if (idx > 0) {
                const cp = {
                  currentIdx: idx,
                  totalQuestions: parsed.totalQuestions || c.questionCount,
                  sectionTitle: parsed.sectionTitle || c.modules[0] || c.title,
                  updatedAt: parsed.updatedAt || "",
                };
                checkpoints[c.code] = cp;
                if (
                  !mostRecentCourse ||
                  cp.updatedAt > mostRecentCourse.updatedAt
                ) {
                  mostRecentCourse = {
                    code: c.code,
                    sectionTitle: cp.sectionTitle,
                    updatedAt: cp.updatedAt,
                  };
                }
              }
            } catch {
              // Ignore malformed checkpoint
            }
          }
        });

        setTutorCheckpoints(checkpoints);
        if (mostRecentCourse) {
          setLastCourseCode((mostRecentCourse as { code: string }).code);
          setLastSectionTitle(
            (mostRecentCourse as { sectionTitle: string }).sectionTitle
          );
        }
      }

      // Load user's attempt history
      const { data: attempts } = await supabase
        .from("question_attempts")
        .select("course_code, section_title, question_index, is_correct, created_at")
        .eq("user_id", user!.id)
        .order("created_at", { ascending: false })
        .limit(400);

      if (!active) return;

      if (attempts && attempts.length > 0) {
        setLastCourseCode(attempts[0].course_code);
        setLastSectionTitle(attempts[0].section_title);

        const seenPerCourse = new Map<string, Set<string>>();
        const secMap = new Map<string, { courseCode: string; title: string; total: number; right: number }>();
        const dateKeys = new Set<string>();

        attempts.forEach((row) => {
          if (row.created_at) {
            dateKeys.add(toLocalDateKey(new Date(row.created_at)));
          }
          if (!seenPerCourse.has(row.course_code)) {
            seenPerCourse.set(row.course_code, new Set());
          }
          seenPerCourse
            .get(row.course_code)!
            .add(`${row.section_title}:${row.question_index}`);

          const key = `${row.course_code}::${row.section_title}`;
          const prev = secMap.get(key) || {
            courseCode: row.course_code,
            title: row.section_title,
            total: 0,
            right: 0,
          };
          prev.total += 1;
          if (row.is_correct) prev.right += 1;
          secMap.set(key, prev);
        });

        const pctMap: Record<string, number> = {};
        list.forEach((c) => {
          const uniqueDone = seenPerCourse.get(c.code)?.size || 0;
          pctMap[c.code] =
            c.questionCount > 0
              ? Math.min(100, Math.round((uniqueDone / c.questionCount) * 100))
              : 0;
        });
        setCourseAccuracy(pctMap);

        const topics: TopicProgress[] = Array.from(secMap.values()).map((t) => ({
          courseCode: t.courseCode,
          sectionTitle: t.title,
          attempts: t.total,
          correct: t.right,
          accuracy: t.total > 0 ? Math.round((t.right / t.total) * 100) : 0,
        }));
        setTopicStats(topics);
        setStudiedDates(Array.from(dateKeys));
      }

      // Load finished quiz session history
      const { data: historyRows } = await supabase
        .from("quiz_sessions")
        .select(
          "id, course_code, course_title, mode, score, total_questions, accuracy_pct, elapsed_seconds, xp_earned, completed_at"
        )
        .eq("user_id", user!.id)
        .order("completed_at", { ascending: false })
        .limit(20);

      if (!active) return;

      if (historyRows) {
        setQuizHistory(historyRows as QuizHistoryItem[]);
      }

      setLoadingCourses(false);
    }

    loadDashboardData();
    return () => {
      active = false;
    };
  }, [user, profile?.onboarded]);

  const courses = useMemo(
    () =>
      allCourses.filter((c) => isCourseEligibleForProfile(c.code, profile)),
    [allCourses, profile]
  );

  const growthSummary = useMemo(() => {
    const quizzesFinished = quizHistory.length;
    const totalAttempts = topicStats.reduce((sum, t) => sum + t.attempts, 0);
    const totalCorrect = topicStats.reduce((sum, t) => sum + t.correct, 0);

    const avgAccuracy =
      quizzesFinished > 0
        ? Math.round(
            quizHistory.reduce((sum, q) => sum + q.accuracy_pct, 0) /
              quizzesFinished
          )
        : totalAttempts > 0
          ? Math.round((totalCorrect / totalAttempts) * 100)
          : 0;

    const bestScore =
      quizzesFinished > 0
        ? Math.max(...quizHistory.map((q) => q.accuracy_pct))
        : null;

    let growthDelta: number | null = null;
    if (quizzesFinished >= 2) {
      // quizHistory is sorted newest first
      const splitIdx = Math.max(1, Math.floor(quizzesFinished / 2));
      const recentSlice = quizHistory.slice(0, splitIdx);
      const earlierSlice = quizHistory.slice(splitIdx);
      const recentAvg =
        recentSlice.reduce((s, q) => s + q.accuracy_pct, 0) / recentSlice.length;
      const earlierAvg =
        earlierSlice.reduce((s, q) => s + q.accuracy_pct, 0) /
        earlierSlice.length;
      growthDelta = Math.round(recentAvg - earlierAvg);
    }

    const chartItems = [...quizHistory.slice(0, 8)].reverse();

    return {
      quizzesFinished,
      avgAccuracy,
      bestScore,
      growthDelta,
      chartItems,
    };
  }, [quizHistory, topicStats]);

  const weakestTopic = useMemo(() => {
    const eligibleTopics = topicStats.filter((t) =>
      isCourseEligibleForProfile(t.courseCode, profile)
    );
    if (eligibleTopics.length === 0) return null;
    const sorted = [...eligibleTopics].sort((a, b) => a.accuracy - b.accuracy);
    return {
      courseCode: sorted[0].courseCode,
      sectionTitle: sorted[0].sectionTitle,
      accuracy: sorted[0].accuracy,
    };
  }, [topicStats, profile]);

  if (authLoading) {
    return (
      <main className="flex min-h-[100dvh] items-center justify-center bg-paper text-ink">
        <HugeiconsIcon
          icon={Loading03Icon}
          size={28}
          className="animate-spin text-accent"
        />
      </main>
    );
  }

  if (!user) {
    return <WelcomeScreen />;
  }

  if (!profile || !profile.onboarded) {
    return (
      <main className="flex min-h-[100dvh] items-center justify-center bg-paper text-ink">
        <HugeiconsIcon
          icon={Loading03Icon}
          size={28}
          className="animate-spin text-accent"
        />
      </main>
    );
  }

  const dailyDone = profile.daily_questions_count || 0;
  const dailyGoal = profile.daily_goal || 10;

  const continueCourse =
    courses.find((c) => c.code === lastCourseCode) || courses[0] || null;
  const continueCheckpoint = continueCourse
    ? tutorCheckpoints[continueCourse.code] || null
    : null;
  const continuePct = continueCourse
    ? continueCheckpoint
      ? Math.round(
          ((continueCheckpoint.currentIdx + 1) /
            Math.max(1, continueCheckpoint.totalQuestions)) *
            100
        )
      : courseAccuracy[continueCourse.code] || 0
    : 0;

  const openCourseLauncher = (course: CourseSummary) => {
    triggerHaptic("tap", profile.haptics_enabled);
    setModeChoice("tutor");
    setExamMinutes(course.questionCount <= 40 ? 30 : course.questionCount <= 90 ? 45 : 60);
    setSelectedCourseSheet(course);
  };

  const launchQuiz = (
    course: CourseSummary,
    chosenMode: "tutor" | "exam",
    durationMins: number,
    fresh = false
  ) => {
    triggerHaptic("tap", profile.haptics_enabled);
    const params = new URLSearchParams({
      course: course.code,
      title: course.title,
      mode: chosenMode,
      duration: String(durationMins),
      format: course.format,
    });
    if (fresh) params.set("fresh", "1");
    router.push(`/quiz?${params.toString()}`);
  };

  const renderCourseRow = (course: CourseSummary) => {
    const pct = courseAccuracy[course.code] || 0;
    const isPractice = course.format !== "cbt";
    return (
      <div
        key={course.code}
        className="flex items-center justify-between gap-3 rounded-[16px] border border-hairline bg-surface p-3.5 transition-all hover:border-ink/25"
      >
        <button
          type="button"
          onClick={() => openCourseLauncher(course)}
          className="flex min-w-0 flex-1 items-center gap-3 text-left"
        >
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] bg-chip text-xs font-extrabold tracking-wide text-ink">
            {course.deptBadge}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[15px] font-bold text-ink">
              {course.code} · {course.title}
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <span className="text-xs text-muted-ink">
                {course.questionCount} questions
              </span>
              <span
                onClick={(e) => {
                  e.stopPropagation();
                  setFormatInfoCourse(course);
                }}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.stopPropagation();
                    setFormatInfoCourse(course);
                  }
                }}
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  isPractice
                    ? "bg-accent-tint text-ink"
                    : "bg-chip text-muted-ink"
                }`}
              >
                {isPractice ? "Study practice" : "CBT course"}
              </span>
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => openCourseLauncher(course)}
          className="shrink-0 pl-2 text-sm font-bold tabular-nums text-ink"
        >
          {pct}%
        </button>
      </div>
    );
  };

  return (
    <div className="relative flex min-h-[100dvh] flex-col bg-paper text-ink">
      {/* Subtle warm radial glow behind bottom floating glass nav */}
      <div
        className="pointer-events-none fixed bottom-0 left-1/2 h-[200px] w-[420px] -translate-x-1/2 rounded-full blur-[70px] opacity-55 accent-transition"
        style={{ background: "var(--accent-glow)" }}
        aria-hidden="true"
      />

      {/* Main Content */}
      <main className="relative z-10 mx-auto w-full max-w-md flex-1 px-5 pt-6 pb-28">
        {/* Top Greeting Header */}
        <header className="mb-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={fullName}
                referrerPolicy="no-referrer"
                className="h-11 w-11 shrink-0 rounded-full object-cover border border-hairline"
              />
            ) : (
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-ink text-sm font-bold text-white">
                {firstName.charAt(0).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <p className="text-xs font-medium text-muted-ink">
                {getTimeGreeting()}
              </p>
              <h1 className="truncate font-display text-xl font-extrabold text-ink">
                {firstName}
              </h1>
            </div>
          </div>

          <button
            type="button"
            onClick={() => switchTab("progress")}
            aria-label={`${profile.streak_count} day streak`}
            className="accent-transition inline-flex shrink-0 items-center gap-2 rounded-full bg-accent-tint px-4 py-2.5 text-sm font-extrabold text-ink"
          >
            <HugeiconsIcon
              icon={FireIcon}
              size={18}
              className="text-accent"
            />
            <span className="tabular-nums">{profile.streak_count}</span>
          </button>
        </header>

        <AnimatePresence mode="wait" initial={false} custom={navDir}>
          <motion.div
            key={tab}
            custom={navDir}
            variants={TAB_VARIANTS}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.19, ease: [0.22, 1, 0.36, 1] }}
          >
        {/* TAB 1: HOME */}
        {tab === "home" && (
          <div className="space-y-5">
            {/* Chowdeck-style rotating warm line */}
            <div className="h-7 overflow-hidden">
              <AnimatePresence mode="wait">
                <motion.p
                  key={CHOWDECK_GREETINGS[greetingIndex].lang}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.25 }}
                  className="font-display text-[17px] sm:text-[18px] font-bold tracking-tight text-ink/85"
                >
                  {CHOWDECK_GREETINGS[greetingIndex].text}
                </motion.p>
              </AnimatePresence>
            </div>

            {/* Swipeable 2-in-1 Hero Card (Streak + Exam Countdown) */}
            <HomeHeroCarousel
              userId={user.id}
              streakCount={profile.streak_count}
              dailyDone={dailyDone}
              dailyGoal={dailyGoal}
              studiedDates={studiedDates}
              defaultCourse={continueCourse}
              weakestTopic={weakestTopic}
              hapticsEnabled={profile.haptics_enabled}
              onOpenCourse={openCourseLauncher}
              onDrillTopic={(code, section) => {
                const matched = courses.find((c) => c.code === code);
                const courseMeta = getCourseMeta(code, matched?.title || "");
                triggerHaptic("tap", profile.haptics_enabled);
                const params = new URLSearchParams({
                  course: code,
                  title: matched?.title || courseMeta.title,
                  section,
                  mode: "tutor",
                  duration: "45",
                  format: matched?.format || courseMeta.format,
                  fresh: "1",
                });
                router.push(`/quiz?${params.toString()}`);
              }}
            />

            {/* Continue Card */}
            {continueCourse && (
              <motion.div
                whileTap={{ scale: 0.98 }}
                transition={{ type: "spring", stiffness: 300, damping: 26 }}
                onClick={() => launchQuiz(continueCourse, "tutor", 45)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter") launchQuiz(continueCourse, "tutor", 45);
                }}
                className="flex cursor-pointer items-center justify-between gap-4 rounded-[18px] border border-hairline bg-surface p-4 shadow-xs"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-muted-ink">
                    {continueCheckpoint
                      ? `Continue · Q${continueCheckpoint.currentIdx + 1} of ${continueCheckpoint.totalQuestions}`
                      : "Continue"}
                  </p>
                  <p className="mt-0.5 truncate font-display text-[17px] font-bold text-ink">
                    {continueCourse.code} · {continueCourse.title}
                  </p>
                  <p className="truncate text-[11px] text-muted-ink">
                    {continueCheckpoint?.sectionTitle || lastSectionTitle}
                  </p>
                  <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-chip">
                    <div
                      className="h-full rounded-full bg-accent accent-transition"
                      style={{ width: `${Math.max(8, continuePct)}%` }}
                    />
                  </div>
                </div>

                <div className="accent-transition flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-accent text-on-accent shadow-sm">
                  <HugeiconsIcon icon={PlayIcon} size={20} />
                </div>
              </motion.div>
            )}

            {/* Your Courses */}
            <section className="space-y-3 pt-1">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-extrabold text-ink">
                  Your courses
                </h2>
                <button
                  type="button"
                  onClick={() => switchTab("courses")}
                  className="text-xs font-semibold text-muted-ink hover:text-ink"
                >
                  See all
                </button>
              </div>

              {loadingCourses ? (
                <div className="space-y-2.5">
                  {[1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className="h-18 animate-pulse rounded-[16px] bg-surface border border-hairline"
                    />
                  ))}
                </div>
              ) : (
                <div className="space-y-2.5">
                  {courses.slice(0, 4).map(renderCourseRow)}
                </div>
              )}
            </section>
          </div>
        )}

        {/* TAB 2: COURSES */}
        {tab === "courses" && (
          <div className="space-y-4">
            <div>
              <h2 className="font-display text-2xl font-extrabold text-ink">
                All courses
              </h2>
              <p className="mt-1 text-xs text-muted-ink">
                {profile.school} · {profile.department} ({profile.level})
              </p>
            </div>
            <div className="space-y-2.5">{courses.map(renderCourseRow)}</div>
          </div>
        )}

        {/* TAB 3: PROGRESS */}
        {tab === "progress" && (
          <div className="space-y-5">
            <div>
              <h2 className="font-display text-2xl font-extrabold text-ink">
                Your progress
              </h2>
              <p className="mt-1 text-xs text-muted-ink">
                Every question answered builds your study streak and mastery map.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-[16px] border border-hairline bg-surface p-3.5 text-center">
                <p className="font-display text-2xl font-extrabold tabular-nums text-ink">
                  {profile.xp}
                </p>
                <p className="mt-0.5 text-[11px] font-medium text-muted-ink">
                  Total XP
                </p>
              </div>
              <div className="rounded-[16px] border border-hairline bg-surface p-3.5 text-center">
                <p className="font-display text-2xl font-extrabold tabular-nums text-accent">
                  {profile.streak_count}
                </p>
                <p className="mt-0.5 text-[11px] font-medium text-muted-ink">
                  Day streak
                </p>
              </div>
              <div className="rounded-[16px] border border-hairline bg-surface p-3.5 text-center">
                <p className="font-display text-2xl font-extrabold tabular-nums text-ink">
                  {dailyDone}/{dailyGoal}
                </p>
                <p className="mt-0.5 text-[11px] font-medium text-muted-ink">
                  Today
                </p>
              </div>
            </div>

            {/* Growth Overview */}
            <div className="space-y-4 rounded-[18px] border border-hairline bg-surface p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-muted-ink">
                  Growth overview
                </h3>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    growthSummary.growthDelta !== null &&
                    growthSummary.growthDelta > 0
                      ? "bg-accent-tint text-ink"
                      : growthSummary.growthDelta !== null &&
                          growthSummary.growthDelta < 0
                        ? "bg-danger-tint text-danger"
                        : "bg-chip text-muted-ink"
                  }`}
                >
                  {growthSummary.growthDelta === null
                    ? "Starting out"
                    : growthSummary.growthDelta > 0
                      ? `+${growthSummary.growthDelta}% trend`
                      : growthSummary.growthDelta < 0
                        ? `${growthSummary.growthDelta}% trend`
                        : "Steady"}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="rounded-[12px] bg-paper px-2.5 py-2.5 text-center">
                  <p className="font-display text-lg font-extrabold tabular-nums text-ink">
                    {growthSummary.avgAccuracy}%
                  </p>
                  <p className="text-[10px] font-semibold text-muted-ink">
                    Average score
                  </p>
                </div>
                <div className="rounded-[12px] bg-paper px-2.5 py-2.5 text-center">
                  <p className="font-display text-lg font-extrabold tabular-nums text-ink">
                    {growthSummary.quizzesFinished}
                  </p>
                  <p className="text-[10px] font-semibold text-muted-ink">
                    Quizzes done
                  </p>
                </div>
                <div className="rounded-[12px] bg-paper px-2.5 py-2.5 text-center">
                  <p className="font-display text-lg font-extrabold tabular-nums text-accent">
                    {growthSummary.bestScore !== null
                      ? `${growthSummary.bestScore}%`
                      : "--"}
                  </p>
                  <p className="text-[10px] font-semibold text-muted-ink">
                    Best score
                  </p>
                </div>
              </div>

              {growthSummary.chartItems.length === 0 ? (
                <p className="py-2 text-center text-xs text-muted-ink">
                  Finish a quiz to plot your score trend over time.
                </p>
              ) : (
                <div className="pt-1">
                  <div className="flex h-24 items-end gap-2">
                    {growthSummary.chartItems.map((item) => (
                      <div
                        key={item.id}
                        className="flex flex-1 flex-col items-center gap-1"
                      >
                        <span className="text-[10px] font-bold tabular-nums text-muted-ink">
                          {item.accuracy_pct}%
                        </span>
                        <div className="flex h-14 w-full items-end rounded-[8px] bg-chip/60 p-0.5">
                          <div
                            className={`w-full rounded-[6px] transition-all ${
                              item.accuracy_pct >= 70 ? "bg-accent" : "bg-ink"
                            }`}
                            style={{
                              height: `${Math.max(12, item.accuracy_pct)}%`,
                            }}
                          />
                        </div>
                        <span className="w-full truncate text-center text-[10px] font-semibold text-muted-ink">
                          {item.course_code.replace(/\s+/g, "")}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Finished Quizzes History */}
            <div className="space-y-3 rounded-[18px] border border-hairline bg-surface p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-muted-ink">
                  Finished quizzes
                </h3>
                {quizHistory.length > 0 && (
                  <span className="rounded-full bg-chip px-2 py-0.5 text-[11px] font-bold tabular-nums text-ink">
                    {quizHistory.length}
                  </span>
                )}
              </div>

              {quizHistory.length === 0 ? (
                <p className="py-4 text-center text-xs text-muted-ink">
                  Completed Tutor and Exam sessions will appear here.
                </p>
              ) : (
                <div className="divide-y divide-hairline">
                  {quizHistory.slice(0, 12).map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-extrabold text-ink">
                            {item.course_code}
                          </span>
                          <span className="rounded-full bg-chip px-2 py-0.5 text-[10px] font-bold text-muted-ink">
                            {item.mode === "exam" ? "Exam" : "Tutor"}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-xs text-muted-ink">
                          {item.course_title}
                        </p>
                        <p className="mt-0.5 text-[11px] text-muted-ink">
                          {formatShortDate(item.completed_at)} ·{" "}
                          {formatHistoryDuration(item.elapsed_seconds)}
                        </p>
                      </div>

                      <div className="shrink-0 text-right">
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-extrabold tabular-nums ${
                            item.accuracy_pct >= 70
                              ? "bg-accent-tint text-ink"
                              : item.accuracy_pct >= 45
                                ? "bg-chip text-ink"
                                : "bg-danger-tint text-danger"
                          }`}
                        >
                          {item.accuracy_pct}%
                        </span>
                        <p className="mt-1 text-[11px] font-semibold tabular-nums text-muted-ink">
                          {Number(item.score)}/{item.total_questions}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-3 rounded-[18px] border border-hairline bg-surface p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-muted-ink">
                Topic accuracy
              </h3>
              {topicStats.length === 0 ? (
                <p className="py-4 text-center text-xs text-muted-ink">
                  Complete a few questions in Tutor Mode to unlock weak-topic
                  insights.
                </p>
              ) : (
                <div className="space-y-3">
                  {topicStats.slice(0, 8).map((topic) => (
                    <div key={`${topic.courseCode}-${topic.sectionTitle}`}>
                      <div className="flex items-center justify-between text-xs">
                        <span className="truncate font-semibold text-ink pr-2">
                          {topic.courseCode} · {topic.sectionTitle}
                        </span>
                        <span className="shrink-0 font-bold text-muted-ink tabular-nums">
                          {topic.accuracy}%
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-chip">
                        <div
                          className={`h-full rounded-full ${
                            topic.accuracy >= 70 ? "bg-accent" : "bg-ink"
                          }`}
                          style={{ width: `${topic.accuracy}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 4: PROFILE & SETTINGS */}
        {tab === "profile" && (
          <div className="space-y-5">
            <div className="flex items-center gap-3.5 rounded-[18px] border border-hairline bg-surface p-4">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={fullName}
                  referrerPolicy="no-referrer"
                  className="h-14 w-14 rounded-full object-cover"
                />
              ) : (
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-ink text-lg font-bold text-white">
                  {firstName.charAt(0).toUpperCase()}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <h2 className="truncate font-display text-lg font-extrabold text-ink">
                  {fullName}
                </h2>
                <p className="truncate text-xs text-muted-ink">
                  {profile.school} · {profile.department} · {profile.level}
                </p>
              </div>
            </div>

            {/* Favorite Color Picker */}
            <div className="rounded-[18px] border border-hairline bg-surface p-4 space-y-3">
              <div>
                <p className="text-sm font-bold text-ink">Favorite color</p>
                <p className="text-xs text-muted-ink">
                  Changes your app and exam accent everywhere
                </p>
              </div>
              <div className="flex items-center gap-3">
                {ACCENT_SWATCHES.map((swatch) => {
                  const active =
                    profile.accent_color.toLowerCase() ===
                    swatch.hex.toLowerCase();
                  return (
                    <button
                      key={swatch.id}
                      type="button"
                      onClick={() => {
                        triggerHaptic("tap", profile.haptics_enabled);
                        applyAccentPreview(swatch.hex);
                        updateProfile({ accent_color: swatch.hex });
                      }}
                      aria-label={`Set favorite color to ${swatch.name}`}
                      className={`flex h-9 w-9 items-center justify-center rounded-full transition-transform active:scale-90 ${
                        active
                          ? "ring-2 ring-ink ring-offset-2 ring-offset-surface"
                          : ""
                      }`}
                      style={{ backgroundColor: swatch.hex }}
                    >
                      {active && (
                        <HugeiconsIcon
                          icon={Tick02Icon}
                          size={15}
                          style={{ color: swatch.onAccent }}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* School, Department & Level */}
            <div className="rounded-[18px] border border-hairline bg-surface p-4 space-y-3">
              <div>
                <label className="block text-xs font-bold text-ink mb-1.5">
                  School
                </label>
                <SelectField
                  surface="paper"
                  value={profile.school}
                  onChange={(e) => updateProfile({ school: e.target.value })}
                >
                  {SCHOOLS.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </SelectField>
              </div>

              <div>
                <label className="block text-xs font-bold text-ink mb-1.5">
                  Department
                </label>
                <SelectField
                  surface="paper"
                  value={profile.department}
                  onChange={(e) => updateProfile({ department: e.target.value })}
                >
                  {FUTA_DEPARTMENTS.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </SelectField>
              </div>

              <div>
                <label className="block text-xs font-bold text-ink mb-1.5">
                  Level
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {LEVELS.map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => updateProfile({ level: lvl })}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-bold ${
                        profile.level === lvl
                          ? "bg-ink text-white"
                          : "bg-paper text-ink border border-hairline"
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Preferences: Android Haptics */}
            <div className="rounded-[18px] border border-hairline bg-surface divide-y divide-hairline">
              <div className="flex items-center justify-between p-4">
                <div>
                  <p className="text-sm font-bold text-ink">Haptic feedback</p>
                  <p className="text-xs text-muted-ink">
                    Subtle vibration on taps and checks (Android)
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={profile.haptics_enabled}
                  aria-label="Toggle haptic feedback"
                  onClick={() => {
                    const nextVal = !profile.haptics_enabled;
                    if (nextVal) {
                      triggerHaptic("correct", true);
                    }
                    updateProfile({ haptics_enabled: nextVal });
                  }}
                  className={`relative h-7 w-12 rounded-full transition-colors ${
                    profile.haptics_enabled ? "bg-accent" : "bg-chip"
                  }`}
                >
                  <span
                    className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow-xs transition-transform ${
                      profile.haptics_enabled ? "left-6" : "left-1"
                    }`}
                  />
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={signOut}
              className="flex w-full items-center justify-center gap-2 rounded-full border border-hairline bg-surface py-3.5 text-sm font-bold text-danger"
            >
              <HugeiconsIcon icon={Logout01Icon} size={17} />
              <span>Sign out</span>
            </button>
          </div>
        )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Floating Telegram-style Glass Bottom Nav */}
      <nav
        aria-label="Primary navigation"
        className="fixed bottom-4 left-1/2 z-30 w-[calc(100%-2rem)] max-w-[380px] -translate-x-1/2"
      >
        <div className="glass-light flex items-center justify-between rounded-full p-1.5">
          {[
            { id: "home", label: "Home", icon: Home01Icon },
            { id: "courses", label: "Courses", icon: BookOpen01Icon },
            { id: "progress", label: "Progress", icon: Award01Icon },
            { id: "profile", label: "Profile", icon: UserIcon },
          ].map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-label={item.label}
                onClick={() => {
                  triggerHaptic("tap", profile.haptics_enabled);
                  switchTab(item.id as TabId);
                }}
                className={`relative flex h-12 flex-1 items-center justify-center rounded-full transition-colors duration-200 ${
                  active ? "text-on-accent" : "text-ink/70 hover:text-ink"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="bottom-nav-active-pill"
                    transition={{
                      type: "spring",
                      stiffness: 380,
                      damping: 32,
                      mass: 0.75,
                    }}
                    className="accent-transition absolute inset-0 rounded-full bg-accent shadow-xs"
                  />
                )}
                <span className="relative z-10 flex items-center justify-center">
                  <HugeiconsIcon icon={item.icon} size={20} />
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Course Launch Mode Sheet */}
      <AnimatePresence>
        {selectedCourseSheet && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedCourseSheet(null)}
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 backdrop-blur-[2px]"
          >
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-t-[26px] bg-paper p-6 text-ink shadow-2xl"
            >
              <div className="mx-auto mb-4 h-1.5 w-11 rounded-full bg-ink/15" />
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="inline-block rounded-full bg-accent-tint px-2.5 py-0.5 text-[11px] font-bold text-ink">
                    {selectedCourseSheet.format !== "cbt"
                      ? "Study practice"
                      : "CBT course"}
                  </span>
                  <h2 className="mt-2 font-display text-2xl font-extrabold text-ink">
                    {selectedCourseSheet.code} · {selectedCourseSheet.title}
                  </h2>
                  <p className="mt-1 text-xs text-muted-ink">
                    {selectedCourseSheet.questionCount} questions across{" "}
                    {selectedCourseSheet.sectionCount}{" "}
                    {selectedCourseSheet.sectionCount === 1
                      ? "module"
                      : "stacked modules"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedCourseSheet(null)}
                  aria-label="Close"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-chip text-ink"
                >
                  <HugeiconsIcon icon={Cancel01Icon} size={17} />
                </button>
              </div>

              {selectedCourseSheet.format !== "cbt" && (
                <p className="mt-3 rounded-[14px] bg-surface border border-hairline px-3.5 py-2.5 text-xs leading-relaxed text-muted-ink">
                  This course is not examined by CBT. Questions are arranged in
                  stacked learning order to help you read and revise deeply.
                </p>
              )}

              <div className="mt-4 space-y-2.5">
                <button
                  type="button"
                  onClick={() => setModeChoice("tutor")}
                  className={`flex w-full items-start gap-3 rounded-[16px] border p-4 text-left transition-all ${
                    modeChoice === "tutor"
                      ? "border-ink bg-accent-tint"
                      : "border-hairline bg-surface"
                  }`}
                >
                  <HugeiconsIcon
                    icon={SparklesIcon}
                    size={19}
                    className="mt-0.5 shrink-0"
                  />
                  <div>
                    <p className="text-sm font-bold">
                      Tutor Mode (Stacked Order)
                    </p>
                    <p className="mt-0.5 text-xs text-muted-ink">
                      Untimed learning order with warm feedback, key takeaways,
                      and source references.
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setModeChoice("exam")}
                  className={`flex w-full items-start gap-3 rounded-[16px] border p-4 text-left transition-all ${
                    modeChoice === "exam"
                      ? "border-ink bg-accent-tint"
                      : "border-hairline bg-surface"
                  }`}
                >
                  <HugeiconsIcon
                    icon={Clock01Icon}
                    size={19}
                    className="mt-0.5 shrink-0"
                  />
                  <div>
                    <p className="text-sm font-bold">Timed Practice Exam</p>
                    <p className="mt-0.5 text-xs text-muted-ink">
                      Countdown timer with full post-session review and topic
                      accuracy bars.
                    </p>
                  </div>
                </button>
              </div>

              {modeChoice === "exam" && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-[14px] bg-surface border border-hairline px-4 py-2.5">
                  <span className="text-xs font-semibold text-muted-ink">
                    Duration
                  </span>
                  <div className="flex gap-1.5">
                    {[30, 45, 60, 90].map((mins) => (
                      <button
                        key={mins}
                        type="button"
                        onClick={() => setExamMinutes(mins)}
                        className={`rounded-full px-3 py-1 text-xs font-bold ${
                          examMinutes === mins
                            ? "bg-ink text-white"
                            : "bg-paper text-ink"
                        }`}
                      >
                        {mins}m
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() =>
                  launchQuiz(selectedCourseSheet, modeChoice, examMinutes)
                }
                className="accent-transition mt-5 w-full rounded-full bg-accent py-4 text-[15px] font-bold text-on-accent shadow-sm"
              >
                {modeChoice === "tutor"
                  ? tutorCheckpoints[selectedCourseSheet.code]
                    ? `Continue from Q${tutorCheckpoints[selectedCourseSheet.code].currentIdx + 1}`
                    : "Start Studying"
                  : "Begin Timed Session"}
              </motion.button>

              {modeChoice === "tutor" &&
                tutorCheckpoints[selectedCourseSheet.code] && (
                  <button
                    type="button"
                    onClick={() =>
                      launchQuiz(selectedCourseSheet, "tutor", examMinutes, true)
                    }
                    className="mt-2.5 w-full py-2 text-center text-xs font-bold text-muted-ink hover:text-ink"
                  >
                    Start over from Q1
                  </button>
                )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Non-CBT Format Info Sheet */}
      <AnimatePresence>
        {formatInfoCourse && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setFormatInfoCourse(null)}
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 backdrop-blur-[2px]"
          >
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-t-[26px] bg-paper p-6 text-ink shadow-2xl"
            >
              <div className="mx-auto mb-4 h-1.5 w-11 rounded-full bg-ink/15" />
              <h2 className="font-display text-xl font-bold">
                {formatInfoCourse.format !== "cbt"
                  ? "Study practice course"
                  : "CBT examined course"}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-ink">
                {formatInfoCourse.format !== "cbt"
                  ? "This course is not examined by CBT. These questions help you read, connect concepts in stacked order, and revise for your theory exams."
                  : "This course uses CBT/CBE style questions so you can drill speed, negative-marking discipline, and accuracy."}
              </p>
              <button
                type="button"
                onClick={() => setFormatInfoCourse(null)}
                className="mt-5 w-full rounded-full bg-ink py-3.5 text-sm font-bold text-white"
              >
                Okay, got it
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
