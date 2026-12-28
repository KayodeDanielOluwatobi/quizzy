"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Home01Icon,
  BookOpen01Icon,
  Award01Icon,
  GameController02Icon,
  UserIcon,
  PlayIcon,
  Clock01Icon,
  SparklesIcon,
  Cancel01Icon,
  Settings02Icon,
  ArrowRight01Icon,
  Download04Icon,
  Loading03Icon,
  Moon02Icon,
  BellIcon,
  Share01Icon,
  Sun03Icon,
} from "@hugeicons/core-free-icons";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/components/AuthProvider";
import { WelcomeScreen } from "@/components/WelcomeScreen";
import { UserAvatar } from "@/components/UserAvatar";
import { CourseIcon } from "@/components/CourseIcon";
import { StreakFlameIcon } from "@/components/StreakFlameIcon";
import { ArenaHomeCard } from "@/components/arenas/ArenaHomeCard";
import { ArenaLobbyView } from "@/components/arenas/ArenaLobbyView";
import { CampusStreakHub } from "@/components/CampusStreakHub";
import { StudyHeatmapCard } from "@/components/StudyHeatmapCard";
import { getStreakTier } from "@/lib/streaks";
import { shareStreakCard } from "@/lib/shareStreakImage";
import { track } from "@/lib/telemetry";
import { NotificationCenterSheet } from "@/components/NotificationCenterSheet";
import { PwaInstallToast } from "@/components/PwaInstallToast";
import { PushPromptCard } from "@/components/PushPromptCard";
import { ReportIssueSheet } from "@/components/ReportIssueSheet";
import { WhatsAppBubble } from "@/components/WhatsAppBubble";
import {
  HomeHeroCarousel,
  toLocalDateKey,
  type DailyWarmupQuestion,
} from "@/components/HomeHeroCarousel";
import {
  CHOWDECK_GREETINGS,
  buildWhatsAppRequestUrl,
  getCourseMeta,
  getSecondaryExamFlags,
  isCourseEligibleForProfile,
} from "@/lib/brand";
import {
  getCachedCourseSections,
  saveCourseSectionsToCache,
} from "@/lib/offlineCache";
import { triggerHaptic } from "@/lib/haptics";
import { isGermanQuestion, isMtfQuestion, type CourseSection, type CourseSummary } from "@/types/quiz";

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

type TabId = "home" | "courses" | "arena" | "progress" | "profile";

const VALID_TABS: readonly TabId[] = ["home", "courses", "arena", "progress", "profile"];

function readInitialTab(): TabId {
  if (typeof window === "undefined") return "home";
  try {
    const param = new URLSearchParams(window.location.search).get("tab");
    if (param && (VALID_TABS as readonly string[]).includes(param)) {
      return param as TabId;
    }
    const stored = sessionStorage.getItem("quizzy_active_tab");
    if (stored && (VALID_TABS as readonly string[]).includes(stored)) {
      return stored as TabId;
    }
  } catch {
    // Ignore storage access errors
  }
  return "home";
}

function consumeRouteBackFlag(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const flag = sessionStorage.getItem("quizzy_route_back") === "1";
    if (flag) {
      sessionStorage.removeItem("quizzy_route_back");
    }
    return flag;
  } catch {
    return false;
  }
}

const TAB_ORDER: Record<TabId, number> = {
  home: 0,
  courses: 1,
  arena: 2,
  progress: 3,
  profile: 4,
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

function groupCourseSections(rows: CourseSection[]): CourseSummary[] {
  const grouped = new Map<string, CourseSummary>();
  rows.forEach((sec) => {
    const qs = Array.isArray(sec.questions) ? sec.questions : [];
    const hasMtf = qs.some((q) => q.type === "mtf");
    const hasGerman = qs.some((q) => q.type === "german");
    const hasMcq = qs.some((q) => !q.type || q.type === "mcq");
    const meta = getCourseMeta(sec.course_code, sec.section_title);

    const existing = grouped.get(sec.course_code);
    if (existing) {
      existing.sectionCount += 1;
      existing.questionCount += qs.length;
      existing.hasMtf = existing.hasMtf || hasMtf;
      existing.hasGerman = Boolean(existing.hasGerman || hasGerman);
      existing.hasMcq = existing.hasMcq || hasMcq;
      existing.modules.push(sec.section_title);
    } else {
      grouped.set(sec.course_code, {
        code: sec.course_code,
        title: meta.title,
        deptBadge: meta.deptBadge,
        icon: meta.icon,
        format: meta.format,
        sectionCount: 1,
        questionCount: qs.length,
        hasMtf,
        hasGerman,
        hasMcq,
        modules: [sec.section_title],
      });
    }
  });

  return Array.from(grouped.values()).sort((a, b) => {
    if (a.code === "BCH 301") return -1;
    if (b.code === "BCH 301") return 1;
    return a.code.localeCompare(b.code);
  });
}

export default function HomePage() {
  const router = useRouter();
  const {
    user,
    profile,
    loading: authLoading,
    firstName,
    avatarUrl,
    resolvedTheme,
    applyThemePreview,
    updateProfile,
    recordAttempt,
  } = useAuth();

  const [returningFromSubpage] = useState<boolean>(() =>
    consumeRouteBackFlag()
  );
  const [navState, setNavState] = useState<{ tab: TabId; dir: number }>(() => ({
    tab: readInitialTab(),
    dir: returningFromSubpage ? -1 : 1,
  }));
  const tab = navState.tab;
  const [visitedTabs, setVisitedTabs] = useState<Partial<Record<TabId, boolean>>>(
    () => ({ home: true, [readInitialTab()]: true })
  );

  const switchTab = (next: TabId) => {
    if (typeof window !== "undefined") {
      try {
        sessionStorage.setItem("quizzy_active_tab", next);
        const targetUrl = next === "home" ? "/" : `/?tab=${next}`;
        window.history.replaceState(window.history.state, "", targetUrl);
      } catch {
        // Ignore history/storage errors
      }
    }
    setVisitedTabs((prev) => (prev[next] ? prev : { ...prev, [next]: true }));
    setNavState((prev) => {
      if (prev.tab === next) return prev;
      return {
        tab: next,
        dir: TAB_ORDER[next] > TAB_ORDER[prev.tab] ? 1 : -1,
      };
    });
  };

  const handleQuickThemeToggle = (e: React.MouseEvent<HTMLButtonElement>) => {
    const nextTheme = resolvedTheme === "dark" ? "light" : "dark";
    triggerHaptic("tap", profile?.haptics_enabled ?? true);
    applyThemePreview(nextTheme, e.currentTarget);
    void updateProfile({ theme: nextTheme });
  };
  const [allCourses, setAllCourses] = useState<CourseSummary[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [sharingStreak, setSharingStreak] = useState(false);

  useEffect(() => {
    if (!user?.id) return;
    let active = true;
    supabase
      .from("notification_log")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .is("opened_at", null)
      .then(({ count }) => {
        if (active && typeof count === "number") {
          setUnreadNotifications(count);
        }
      });
    return () => {
      active = false;
    };
  }, [user?.id]);
  const [allSections, setAllSections] = useState<CourseSection[]>([]);
  const [todayKey] = useState(() => toLocalDateKey(new Date()));
  const [loadingCourses, setLoadingCourses] = useState(true);
  const [courseAccuracy, setCourseAccuracy] = useState<Record<string, number>>({});
  const [topicStats, setTopicStats] = useState<TopicProgress[]>([]);
  const [studiedDates, setStudiedDates] = useState<string[]>([]);
  const [dailyAttemptCounts, setDailyAttemptCounts] = useState<
    Record<string, number>
  >({});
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
  const [showSavedSheet, setShowSavedSheet] = useState(false);
  const [showReportSheet, setShowReportSheet] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [homeToast, setHomeToast] = useState<string | null>(null);

  useEffect(() => {
    if (!homeToast) return;
    const id = setTimeout(() => setHomeToast(null), 2800);
    return () => clearTimeout(id);
  }, [homeToast]);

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

  const userId = user?.id ?? null;
  const isOnboarded = Boolean(profile?.onboarded);

  // Load courses & user attempt statistics
  useEffect(() => {
    if (!userId || !isOnboarded) return;
    let active = true;

    async function loadDashboardData() {
      setLoadingCourses(true);

      try {
        const cachedSecs = await getCachedCourseSections();
        if (!active) return;

        let list: CourseSummary[] = [];
        if (cachedSecs.length > 0) {
          list = groupCourseSections(cachedSecs);
          setAllCourses(list);
          setAllSections(cachedSecs);
          setLoadingCourses(false);
        }

        const { data: secData } = await supabase
          .from("course_sections")
          .select("id, course_code, section_title, questions")
          .order("id", { ascending: true });

        if (!active) return;

        const freshRows = (secData as CourseSection[] | null) || [];
        if (freshRows.length > 0) {
          list = groupCourseSections(freshRows);
          setAllCourses(list);
          setAllSections(freshRows);
          void saveCourseSectionsToCache(freshRows);
        }

      // Read local Tutor Mode resume checkpoints
      if (typeof window !== "undefined") {
        const checkpoints: Record<
          string,
          { currentIdx: number; totalQuestions: number; sectionTitle: string; updatedAt: string }
        > = {};
        let mostRecentCourse: { code: string; sectionTitle: string; updatedAt: string } | null =
          null;

        list.forEach((c) => {
          const key = `quizzy_tutor_${userId}_${c.code.replace(/\s+/g, "_")}`;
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
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(1200);

      if (!active) return;

      if (attempts && attempts.length > 0) {
        setLastCourseCode(attempts[0].course_code);
        setLastSectionTitle(attempts[0].section_title);

        const seenPerCourse = new Map<string, Set<string>>();
        const secMap = new Map<string, { courseCode: string; title: string; total: number; right: number }>();
        const dateKeys = new Set<string>();
        const dailyCountsMap: Record<string, number> = {};

        attempts.forEach((row) => {
          if (row.created_at) {
            const dk = toLocalDateKey(new Date(row.created_at));
            dateKeys.add(dk);
            dailyCountsMap[dk] = (dailyCountsMap[dk] || 0) + 1;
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
        setDailyAttemptCounts(dailyCountsMap);
      }

      // Load finished quiz session history
      const { data: historyRows } = await supabase
        .from("quiz_sessions")
        .select(
          "id, course_code, course_title, mode, score, total_questions, accuracy_pct, elapsed_seconds, xp_earned, completed_at"
        )
        .eq("user_id", userId)
        .order("completed_at", { ascending: false })
        .limit(20);

      if (!active) return;

      if (historyRows) {
        setQuizHistory(historyRows as QuizHistoryItem[]);
      }
      } finally {
        if (active) setLoadingCourses(false);
      }
    }

    loadDashboardData();
    return () => {
      active = false;
    };
  }, [userId, isOnboarded]);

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

  const warmupQuestion = useMemo<DailyWarmupQuestion | null>(() => {
    if (!userId || allSections.length === 0) return null;
    const eligibleSecs = allSections.filter((s) =>
      isCourseEligibleForProfile(s.course_code, profile)
    );
    const pool: {
      sec: CourseSection;
      qIdx: number;
      q: Extract<CourseSection["questions"][number], { options: string[]; correct: string }>;
    }[] = [];

    eligibleSecs.forEach((sec) => {
      const qs = Array.isArray(sec.questions) ? sec.questions : [];
      qs.forEach((q, qIdx) => {
        if (
          !isMtfQuestion(q) &&
          !isGermanQuestion(q) &&
          Array.isArray(q.options) &&
          q.options.length >= 2 &&
          q.correct &&
          q.question.length <= 150
        ) {
          pool.push({ sec, qIdx, q });
        }
      });
    });

    if (pool.length === 0) {
      eligibleSecs.forEach((sec) => {
        const qs = Array.isArray(sec.questions) ? sec.questions : [];
        qs.forEach((q, qIdx) => {
          if (
            !isMtfQuestion(q) &&
            !isGermanQuestion(q) &&
            Array.isArray(q.options) &&
            q.options.length >= 2 &&
            q.correct
          ) {
            pool.push({ sec, qIdx, q });
          }
        });
      });
    }

    if (pool.length === 0) return null;
    const seed = hashSeed(`${userId}:${todayKey}`);
    const picked = pool[seed % pool.length];
    const distractors = picked.q.options.filter(
      (opt) => opt !== picked.q.correct
    );
    const secondChoice =
      distractors[seed % Math.max(1, distractors.length)] ||
      picked.q.options[0];
    const choices =
      ((seed >> 3) & 1) === 0
        ? [picked.q.correct, secondChoice]
        : [secondChoice, picked.q.correct];
    const courseTitle =
      courses.find((c) => c.code === picked.sec.course_code)?.title ||
      getCourseMeta(picked.sec.course_code, picked.sec.section_title).title;

    return {
      courseCode: picked.sec.course_code,
      courseTitle,
      sectionTitle: picked.sec.section_title,
      questionIndex: picked.qIdx,
      question: picked.q.question,
      choices,
      correct: picked.q.correct,
      allOptions: picked.q.options,
      explanation: picked.q.explanation,
      sources: picked.q.sources,
    };
  }, [allSections, courses, profile, todayKey, userId]);

  const overallCoveragePct = useMemo(() => {
    if (courses.length === 0) return 0;
    const total = courses.reduce(
      (sum, c) => sum + (courseAccuracy[c.code] || 0),
      0
    );
    return Math.round(total / courses.length);
  }, [courses, courseAccuracy]);

  if (authLoading) {
    return <main className="min-h-[100dvh] bg-paper" aria-busy="true" />;
  }

  if (!user) {
    return <WelcomeScreen />;
  }

  if (!profile || !profile.onboarded) {
    return <main className="min-h-[100dvh] bg-paper" aria-busy="true" />;
  }

  const dailyDone = profile.daily_questions_count || 0;
  const dailyGoal = profile.daily_goal || 10;

  const handleDownloadProgressPdf = async () => {
    if (exportingPdf) return;
    triggerHaptic("tap", profile.haptics_enabled);
    setExportingPdf(true);

    try {
      let examTarget: {
        title: string;
        dateISO: string;
        daysLeft: number;
      } | null = null;

      if (typeof window !== "undefined" && userId) {
        try {
          const raw = localStorage.getItem(`quizzy_exam_target_${userId}`);
          if (raw) {
            const parsed = JSON.parse(raw) as {
              title?: string;
              dateISO?: string;
            };
            if (parsed.title && parsed.dateISO) {
              const parts = parsed.dateISO.split("-").map(Number);
              if (parts.length === 3 && !parts.some(Number.isNaN)) {
                const today = new Date();
                today.setHours(0, 0, 0, 0);
                const target = new Date(parts[0], parts[1] - 1, parts[2]);
                target.setHours(0, 0, 0, 0);
                const daysLeft = Math.max(
                  0,
                  Math.round(
                    (target.getTime() - today.getTime()) /
                      (1000 * 60 * 60 * 24)
                  )
                );
                examTarget = {
                  title: parsed.title,
                  dateISO: parsed.dateISO,
                  daysLeft,
                };
              }
            }
          }
        } catch {
          // Ignore malformed local exam target
        }
      }

      const { downloadProgressReportPdf } = await import(
        "@/lib/progressReportPdf"
      );
      await downloadProgressReportPdf({
        studentName: firstName || profile.preferred_name || "Scholar",
        school: profile.school,
        department: profile.department,
        level: profile.level,
        plan: profile.plan,
        accentHex: profile.accent_color,
        xp: profile.xp,
        streakCount: profile.streak_count,
        dailyDone,
        dailyGoal,
        overallCoveragePct,
        growthSummary,
        courses,
        courseAccuracy,
        topicStats,
        quizHistory,
        examTarget,
      });

      triggerHaptic("correct", profile.haptics_enabled);
      setHomeToast("Progress report PDF downloaded.");
    } catch (err) {
      console.error("Failed to generate progress report PDF:", err);
      setHomeToast("Could not generate PDF. Please try again.");
    } finally {
      setExportingPdf(false);
    }
  };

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
        data-squircle className="flex items-center justify-between gap-3 rounded-[16px] border border-hairline bg-surface p-3.5 transition-all hover:border-ink/25"
      >
        <button
          type="button"
          onClick={() => openCourseLauncher(course)}
          className="flex min-w-0 flex-1 items-center gap-3 text-left"
        >
          <CourseIcon
            icon={course.icon}
            deptBadge={course.deptBadge}
            alt={course.title}
            size="md"
          />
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

  const whatsAppUrl = buildWhatsAppRequestUrl({
    name: firstName || profile.preferred_name,
    school: profile.school,
    department: profile.department,
    level: profile.level,
  });

  return (
    <div className="relative flex min-h-[100dvh] flex-col bg-paper text-ink">
      {/* Subtle warm radial glow behind bottom floating glass nav */}
      <div
        className="pointer-events-none fixed bottom-0 left-1/2 h-[200px] w-[420px] -translate-x-1/2 rounded-full blur-[70px] opacity-55 accent-transition"
        style={{ background: "var(--accent-glow)" }}
        aria-hidden="true"
      />

      {/* Main Content */}
      <main className="relative mx-auto w-full max-w-md flex-1 px-5 pt-6 pb-36">
        {/* Top Greeting Header (hidden on Profile & Arena tabs which have their own headers) */}
        {tab !== "profile" && tab !== "arena" && (
          <header className="mb-6 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => {
                  triggerHaptic("tap", profile.haptics_enabled);
                  switchTab("profile");
                }}
                aria-label="Open profile"
                className="shrink-0 rounded-full transition-transform active:scale-95"
              >
                <UserAvatar avatarUrl={avatarUrl} name={firstName} size="sm" />
              </button>
              <div className="min-w-0">
                <p className="text-xs font-medium text-muted-ink">
                  {getTimeGreeting()}
                </p>
                <h1 className="truncate font-display text-xl font-extrabold text-ink">
                  {firstName}
                </h1>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  triggerHaptic("tap", profile.haptics_enabled);
                  setShowNotifications(true);
                }}
                aria-label="Open notifications"
                className="relative flex h-10 w-10 items-center justify-center rounded-full border border-hairline bg-surface-raised text-ink transition-transform active:scale-95"
              >
                <HugeiconsIcon icon={BellIcon} size={18} />
                {unreadNotifications > 0 && (
                  <span
                    aria-hidden="true"
                    className="absolute top-2 right-2 h-2 w-2 rounded-full bg-accent ring-2 ring-surface-raised"
                  />
                )}
              </button>

              <button
                type="button"
                onClick={handleQuickThemeToggle}
                aria-label={
                  resolvedTheme === "dark"
                    ? "Switch to light theme"
                    : "Switch to dark theme"
                }
                className="flex h-10 w-10 items-center justify-center rounded-full border border-hairline bg-surface-raised text-ink transition-transform active:scale-95"
              >
                <HugeiconsIcon
                  icon={resolvedTheme === "dark" ? Sun03Icon : Moon02Icon}
                  size={18}
                />
              </button>

              {(() => {
                const isLitToday = profile.last_study_date === todayKey;
                const tier = getStreakTier(profile.streak_count, isLitToday);
                return (
                  <button
                    type="button"
                    onClick={() => switchTab("progress")}
                    aria-label={`${profile.streak_count} day streak (${tier.label})`}
                    className={`accent-transition inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2.5 text-sm font-extrabold text-ink ${
                      isLitToday && profile.streak_count > 0
                        ? `bg-accent-tint ${tier.pillGlowClass}`
                        : "bg-chip text-muted-ink"
                    }`}
                  >
                    <StreakFlameIcon
                      size={19}
                      streakCount={profile.streak_count}
                      lit={isLitToday}
                      animated={false}
                    />
                    <span className="tabular-nums">{profile.streak_count}</span>
                  </button>
                );
              })()}
            </div>
          </header>
        )}

        {/* TAB 1: HOME */}
        {visitedTabs.home && (
          <div className={tab === "home" ? "animate-tab-fade space-y-5" : "hidden"}>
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

            {/* Continue Card (first on Home) */}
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
                data-squircle className="flex cursor-pointer items-center justify-between gap-4 rounded-[18px] border border-hairline bg-surface p-4 shadow-xs"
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
                    {continueCheckpoint?.sectionTitle ||
                      (continueCourse.code === lastCourseCode
                        ? lastSectionTitle
                        : `${continueCourse.questionCount} questions`)}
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

            {/* Secondary Exam Simulators (above the fold, filtered by exam_targets) */}
            {profile.study_track === "secondary" && (() => {
              const examFlags = getSecondaryExamFlags(profile.exam_targets);
              return (
                <div className="space-y-2.5">
                  {examFlags.jamb && (
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic("tap", profile.haptics_enabled);
                        router.push("/jamb-mock");
                      }}
                      data-squircle className="flex w-full items-center justify-between gap-3 rounded-[18px] border border-ink/20 bg-accent-tint/55 p-4 text-left transition-colors hover:border-ink/40 active:scale-[0.98]"
                    >
                      <div className="min-w-0">
                        <span className="inline-block rounded-full bg-ink px-2 py-0.5 text-[10px] font-extrabold text-paper">
                          /400 Mock
                        </span>
                        <p className="mt-1.5 font-display text-sm font-extrabold text-ink">
                          JAMB Simulator
                        </p>
                        <p className="mt-0.5 truncate text-[11px] text-muted-ink">
                          4 subjects &amp; predicted UTME score
                        </p>
                      </div>
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ink text-paper">
                        <HugeiconsIcon icon={ArrowRight01Icon} size={16} />
                      </span>
                    </button>
                  )}
                  {examFlags.waec && (
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic("tap", profile.haptics_enabled);
                        router.push("/ssce-mock?body=WAEC");
                      }}
                      data-squircle className="flex w-full items-center justify-between gap-3 rounded-[18px] border border-ink/20 bg-accent-tint/55 p-4 text-left transition-colors hover:border-ink/40 active:scale-[0.98]"
                    >
                      <div className="min-w-0">
                        <span className="inline-block rounded-full bg-ink px-2 py-0.5 text-[10px] font-extrabold text-paper">
                          WAEC Mock
                        </span>
                        <p className="mt-1.5 font-display text-sm font-extrabold text-ink">
                          WAEC (WASSCE) Simulator
                        </p>
                        <p className="mt-0.5 truncate text-[11px] text-muted-ink">
                          Objective &amp; Theory practice
                        </p>
                      </div>
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ink text-paper">
                        <HugeiconsIcon icon={ArrowRight01Icon} size={16} />
                      </span>
                    </button>
                  )}
                  {examFlags.neco && (
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic("tap", profile.haptics_enabled);
                        router.push("/ssce-mock?body=NECO");
                      }}
                      data-squircle className="flex w-full items-center justify-between gap-3 rounded-[18px] border border-ink/20 bg-accent-tint/55 p-4 text-left transition-colors hover:border-ink/40 active:scale-[0.98]"
                    >
                      <div className="min-w-0">
                        <span className="inline-block rounded-full bg-ink px-2 py-0.5 text-[10px] font-extrabold text-paper">
                          NECO Mock
                        </span>
                        <p className="mt-1.5 font-display text-sm font-extrabold text-ink">
                          NECO (SSCE) Simulator
                        </p>
                        <p className="mt-0.5 truncate text-[11px] text-muted-ink">
                          Objective &amp; Theory practice
                        </p>
                      </div>
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ink text-paper">
                        <HugeiconsIcon icon={ArrowRight01Icon} size={16} />
                      </span>
                    </button>
                  )}
                </div>
              );
            })()}

            {/* Swipeable 4-Card Smoked-Glass Hero Carousel */}
            <HomeHeroCarousel
              userId={user.id}
              streakCount={profile.streak_count}
              dailyDone={dailyDone}
              dailyGoal={dailyGoal}
              studiedDates={studiedDates}
              defaultCourse={continueCourse}
              courseCoveragePct={overallCoveragePct}
              avgAccuracy={growthSummary.avgAccuracy}
              warmupQuestion={warmupQuestion}
              hapticsEnabled={profile.haptics_enabled}
              onOpenCourse={openCourseLauncher}
              onLaunchQuickDrill={(c) => launchQuiz(c, "tutor", 45)}
              onAnswerWarmup={(q, isCorrect, chosenAnswer) => {
                void recordAttempt({
                  courseCode: q.courseCode,
                  sectionTitle: q.sectionTitle,
                  questionIndex: q.questionIndex,
                  selectedAnswer: chosenAnswer,
                  submissionKey: `warmup-${user.id}-${todayKey}-${q.courseCode}-${q.questionIndex}`,
                  isCorrect,
                  earnedScore: isCorrect ? 1 : 0,
                  timeSpentMs: 4000,
                });
                setStudiedDates((prev) =>
                  prev.includes(todayKey) ? prev : [...prev, todayKey]
                );
                setDailyAttemptCounts((prev) => ({
                  ...prev,
                  [todayKey]: (prev[todayKey] || 0) + 1,
                }));
              }}
              onStudyTopic={(code, section, warmupCtx) => {
                triggerHaptic("tap", profile.haptics_enabled);
                const matched = courses.find((c) => c.code === code);
                const courseMeta = getCourseMeta(code, matched?.title || "");
                if (typeof window !== "undefined") {
                  try {
                    sessionStorage.setItem(
                      "quizzy_study_ctx",
                      JSON.stringify({
                        courseCode: code,
                        courseTitle:
                          warmupCtx?.courseTitle ||
                          matched?.title ||
                          courseMeta.title,
                        sectionTitle: section,
                        question:
                          warmupCtx?.question ||
                          `Core concepts in ${code}: ${section}`,
                        correctAnswer: warmupCtx?.correct || "",
                        options: warmupCtx?.allOptions || [],
                        baseExplanation: warmupCtx?.explanation || "",
                        sources: warmupCtx?.sources || [],
                      })
                    );
                  } catch {
                    // Ignore storage quota errors
                  }
                }
                router.push(
                  `/study?course=${encodeURIComponent(code)}&section=${encodeURIComponent(section)}`
                );
              }}
              onViewProgress={() => {
                triggerHaptic("tap", profile.haptics_enabled);
                switchTab("progress");
              }}
            />

            <PushPromptCard
              userId={user?.id}
              hapticsEnabled={profile.haptics_enabled}
            />

            {/* Your Courses (horizontal card strip above Live Quiz Race) */}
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
                <div className="no-scrollbar -mx-5 flex gap-3 overflow-x-auto px-5 pb-1">
                  {[1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className="h-[138px] w-[196px] shrink-0 rounded-[18px] skeleton-shimmer"
                    />
                  ))}
                </div>
              ) : courses.length === 0 ? (
                <div data-squircle className="rounded-[18px] border border-hairline bg-surface p-5 text-center">
                  <p className="font-display text-sm font-extrabold text-ink">
                    No courses yet for {profile.department}
                  </p>
                  <p className="mt-1 text-xs text-muted-ink">
                    We are curating department-specific packs. Switch department
                    in Profile if you want to preview other courses.
                  </p>
                </div>
              ) : (
                <div className="no-scrollbar -mx-5 flex snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto px-5 pb-1">
                  {courses.map((course) => {
                    const pct = courseAccuracy[course.code] || 0;
                    const badgeLabel =
                      pct > 0
                        ? `${pct}%`
                        : course.format === "cbt"
                          ? "CBT"
                          : "Theory";
                    return (
                      <button
                        key={course.code}
                        type="button"
                        onClick={() => openCourseLauncher(course)}
                        data-squircle className="flex w-[196px] shrink-0 snap-start flex-col justify-between gap-3 rounded-[18px] border border-hairline bg-surface-raised p-3.5 text-left shadow-xs transition-colors hover:border-ink/25 active:scale-[0.98]"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <CourseIcon
                            icon={course.icon}
                            deptBadge={course.deptBadge}
                            alt={course.title}
                            size="card"
                          />
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold tabular-nums ${
                              pct > 0
                                ? "bg-accent-tint text-ink"
                                : "bg-chip text-muted-ink"
                            }`}
                          >
                            {badgeLabel}
                          </span>
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-display text-sm font-extrabold text-ink">
                            {course.code}
                          </p>
                          <p className="mt-0.5 truncate text-xs text-muted-ink">
                            {course.title}
                          </p>
                          <p className="mt-1 text-[11px] font-semibold text-muted-ink tabular-nums">
                            {course.questionCount} questions
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Quick Launch: Live Quiz Arenas */}
            <div className="grid grid-cols-1 gap-2.5">
              <ArenaHomeCard
                username={profile.username}
                studyTrack={profile.study_track}
                department={profile.department}
                onPlay={() => {
                  triggerHaptic("tap", profile.haptics_enabled);
                  switchTab("arena");
                }}
              />
            </div>
          </div>
        )}

        {/* TAB 2: COURSES */}
        {visitedTabs.courses && (
          <div className={tab === "courses" ? "animate-tab-fade space-y-4" : "hidden"}>
            <div>
              <h2 className="font-display text-2xl font-extrabold text-ink">
                All courses
              </h2>
              <p className="mt-1 text-xs text-muted-ink">
                {profile.school} · {profile.department} ({profile.level})
              </p>
            </div>
            {courses.length === 0 ? (
              <div data-squircle className="rounded-[18px] border border-hairline bg-surface p-6 text-center">
                <p className="font-display text-base font-extrabold text-ink">
                  No courses listed for {profile.department} yet
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-ink">
                  Only courses matching your school, department, and level appear
                  here so unrelated courses stay out of your way.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">{courses.map(renderCourseRow)}</div>
            )}
          </div>
        )}

        {/* TAB 2.5: ARENA */}
        {visitedTabs.arena && (
          <div className={tab === "arena" ? "animate-tab-fade" : "hidden"}>
            <ArenaLobbyView />
          </div>
        )}

        {/* TAB 3: PROGRESS */}
        {visitedTabs.progress && (
          <div className={tab === "progress" ? "animate-tab-fade space-y-5" : "hidden"}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl font-extrabold text-ink">
                  Your progress
                </h2>
                <p className="mt-1 text-xs text-muted-ink">
                  Every question answered builds your study streak and mastery map.
                </p>
              </div>
              <button
                type="button"
                onClick={handleDownloadProgressPdf}
                disabled={exportingPdf}
                aria-label="Download progress report as PDF"
                className="accent-transition inline-flex shrink-0 items-center gap-1.5 rounded-full bg-accent px-3.5 py-2 text-xs font-extrabold text-on-accent shadow-xs transition-transform active:scale-95 disabled:opacity-65"
              >
                <HugeiconsIcon
                  icon={exportingPdf ? Loading03Icon : Download04Icon}
                  size={14}
                  className={exportingPdf ? "animate-spin" : undefined}
                />
                <span>{exportingPdf ? "Building..." : "PDF Report"}</span>
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div data-squircle className="rounded-[16px] border border-hairline bg-surface p-3.5 text-center">
                <p className="font-display text-2xl font-extrabold tabular-nums text-ink">
                  {profile.xp}
                </p>
                <p className="mt-0.5 text-[11px] font-medium text-muted-ink">
                  Total XP
                </p>
              </div>
              <div data-squircle className="rounded-[16px] border border-hairline bg-surface p-3.5 text-center">
                <p className="font-display text-2xl font-extrabold tabular-nums text-accent">
                  {profile.streak_count}
                </p>
                <p className="mt-0.5 text-[11px] font-medium text-muted-ink">
                  Day streak
                </p>
                <p className="mt-0.5 text-[10px] font-bold text-muted-ink/80">
                  Best: {Math.max(profile.longest_streak || 0, profile.streak_count)}d
                </p>
              </div>
              <div data-squircle className="rounded-[16px] border border-hairline bg-surface p-3.5 text-center">
                <p className="font-display text-2xl font-extrabold tabular-nums text-ink">
                  {dailyDone}/{dailyGoal}
                </p>
                <p className="mt-0.5 text-[11px] font-medium text-muted-ink">
                  Today
                </p>
              </div>
            </div>

            {/* Growth Overview */}
            <div data-squircle className="space-y-4 rounded-[18px] border border-hairline bg-surface p-4">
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
                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-muted-ink">
                      Score trend
                    </span>
                    <span className="text-muted-ink/80">
                      Last {growthSummary.chartItems.length}{" "}
                      {growthSummary.chartItems.length === 1
                        ? "quiz"
                        : "quizzes"}
                    </span>
                  </div>
                  <div className="flex h-24 items-end gap-2.5">
                    {growthSummary.chartItems.map((item) => (
                      <div
                        key={item.id}
                        className="flex min-w-0 max-w-10 flex-1 flex-col items-center gap-1"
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

            {/* Streak Tier & Share Row */}
            {(() => {
              const isLitToday = profile.last_study_date === todayKey;
              const bestStreak = Math.max(
                profile.longest_streak || 0,
                profile.streak_count
              );
              const tier = getStreakTier(profile.streak_count, isLitToday);
              return (
                <div data-squircle className="flex items-center justify-between gap-3 rounded-[16px] border border-hairline bg-surface px-4 py-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <StreakFlameIcon
                      size={26}
                      streakCount={profile.streak_count}
                      lit={isLitToday}
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${tier.badgeBgClass}`}
                        >
                          {tier.label}
                        </span>
                        <span className="text-[11px] font-semibold text-muted-ink">
                          {tier.rangeLabel}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-[11px] text-muted-ink">
                        {isLitToday && profile.streak_count > 0
                          ? tier.nextTierDays
                            ? `${tier.nextTierDays - profile.streak_count} more ${tier.nextTierDays - profile.streak_count === 1 ? "day" : "days"} to next flame tier.`
                            : "Highest flame tier unlocked!"
                          : profile.streak_count > 0
                            ? "Answer 1 question today to keep your flame lit."
                            : "Answer 1 question today to light your first flame."}
                      </p>
                    </div>
                  </div>
                  {bestStreak > 0 && (
                    <button
                      type="button"
                      disabled={sharingStreak}
                      onClick={async () => {
                        triggerHaptic("tap", profile.haptics_enabled);
                        setSharingStreak(true);
                        const res = await shareStreakCard({
                          studentName: firstName,
                          streakCount: Math.max(profile.streak_count, bestStreak),
                          longestStreak: bestStreak,
                          school: profile.school,
                        });
                        setSharingStreak(false);
                        if (res === "shared" || res === "downloaded") {
                          track("streak_shared", {
                            streak_count: Math.max(
                              profile.streak_count,
                              bestStreak
                            ),
                            tier: tier.id,
                            method: res,
                          });
                        }
                      }}
                      aria-label="Share streak card"
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-chip text-ink transition-transform active:scale-95 disabled:opacity-50"
                    >
                      <HugeiconsIcon
                        icon={sharingStreak ? Loading03Icon : Share01Icon}
                        size={15}
                        className={sharingStreak ? "animate-spin" : undefined}
                      />
                    </button>
                  )}
                </div>
              );
            })()}

            {/* GitHub-style Study Activity Heatmap */}
            <StudyHeatmapCard
              dailyCounts={dailyAttemptCounts}
              todayKey={todayKey}
              hapticsEnabled={profile.haptics_enabled}
            />

            {/* Campus Leaderboard & Streak Squads */}
            <CampusStreakHub
              userId={user.id}
              profile={profile}
              todayKey={todayKey}
              onUpdateProfile={updateProfile}
            />

            {/* Finished Quizzes History */}
            <div data-squircle className="space-y-3 rounded-[18px] border border-hairline bg-surface p-4">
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

            <div data-squircle className="space-y-3 rounded-[18px] border border-hairline bg-surface p-4">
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

        {/* TAB 4: PROFILE */}
        {visitedTabs.profile && (
          <div className={tab === "profile" ? "animate-tab-fade space-y-5" : "hidden"}>
            {/* Header with labeled Settings button */}
            <header className="flex items-center justify-between gap-3">
              <h1 className="font-display text-[28px] font-extrabold tracking-tight text-ink">
                Profile
              </h1>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic("tap", profile.haptics_enabled);
                  router.push("/settings");
                }}
                className="inline-flex items-center gap-2.5 rounded-full border border-ink/25 bg-surface-raised px-5 py-2.5 text-sm font-bold text-ink transition-transform active:scale-95"
              >
                <HugeiconsIcon icon={Settings02Icon} size={18} />
                <span>Settings</span>
              </button>
            </header>

            {/* Centered Avatar, Preferred Name, Studies & Edit Profile button */}
            <div className="flex flex-col items-center pt-1 text-center">
              <UserAvatar avatarUrl={avatarUrl} name={firstName} size="lg" />

              <h2 className="mt-3 font-display text-[26px] font-extrabold leading-tight tracking-tight text-ink">
                {firstName}
              </h2>
              <p className="mt-1 max-w-[300px] text-xs text-muted-ink">
                {profile.school} · {profile.department} · {profile.level}
              </p>

              <button
                type="button"
                onClick={() => {
                  triggerHaptic("tap", profile.haptics_enabled);
                  router.push("/profile/edit");
                }}
                className="mt-4 rounded-full border border-ink/25 bg-surface-raised px-6 py-2.5 text-xs font-bold text-ink transition-transform active:scale-95"
              >
                Edit profile
              </button>
            </div>

            {/* 3 Stat Cards */}
            <div className="grid grid-cols-3 gap-2.5">
              <div data-squircle className="rounded-[16px] border border-hairline bg-surface-raised p-3.5 text-center">
                <p className="font-display text-[22px] font-extrabold tabular-nums text-ink">
                  {profile.streak_count}
                </p>
                <p className="mt-0.5 text-[11px] font-medium text-muted-ink">
                  day streak
                </p>
              </div>
              <div data-squircle className="rounded-[16px] border border-hairline bg-surface-raised p-3.5 text-center">
                <p className="font-display text-[22px] font-extrabold tabular-nums text-ink">
                  {profile.xp.toLocaleString()}
                </p>
                <p className="mt-0.5 text-[11px] font-medium text-muted-ink">
                  XP
                </p>
              </div>
              <div data-squircle className="rounded-[16px] border border-hairline bg-surface-raised p-3.5 text-center">
                <p className="font-display text-[22px] font-extrabold tabular-nums text-ink">
                  {growthSummary.avgAccuracy}%
                </p>
                <p className="mt-0.5 text-[11px] font-medium text-muted-ink">
                  accuracy
                </p>
              </div>
            </div>

            {/* Go Premium Teaser Card (above links) */}
            <button
              type="button"
              onClick={() => {
                triggerHaptic("tap", profile.haptics_enabled);
                router.push("/subscription");
              }}
              data-squircle className="relative w-full overflow-hidden rounded-[24px] bg-card-strong p-5 text-left text-[#F4F1EC] shadow-lg transition-transform active:scale-[0.98]"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -right-16 -top-20 h-52 w-52 rounded-full opacity-55 blur-3xl"
                style={{ backgroundColor: "var(--accent-on-dark)" }}
              />
              <div className="relative">
                <p className="font-display text-2xl font-extrabold leading-tight tracking-tight">
                  {profile.plan === "premium" ? "You’re Premium" : "Walk into that exam ready."}
                </p>
                {profile.plan === "premium" ? (
                  <p className="mt-2 text-xs text-[#F4F1EC]/75">
                    {profile.plan_renews_at
                      ? `Valid until ${formatShortDate(profile.plan_renews_at)} · No auto-debit`
                      : "All premium features are unlocked."}
                  </p>
                ) : (
                  <span className="mt-3 flex flex-wrap gap-2">
                    {["Unlimited practice", "Unlimited mocks", "Ad-free study"].map((perk) => (
                      <span
                        key={perk}
                        className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-bold"
                      >
                        {perk}
                      </span>
                    ))}
                  </span>
                )}
                <span
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-full py-3 text-sm font-extrabold"
                  style={{
                    backgroundColor: "var(--accent-on-dark)",
                    color: "var(--on-accent-dark)",
                  }}
                >
                  {profile.plan === "premium" ? "Manage plan" : "Go Premium"}
                  <HugeiconsIcon icon={ArrowRight01Icon} size={16} />
                </span>
              </div>
            </button>

            {/* Grouped Navigation List */}
            <div data-squircle className="divide-y divide-hairline overflow-hidden rounded-[20px] border border-hairline bg-surface-raised">
              <button
                type="button"
                onClick={() => {
                  triggerHaptic("tap", profile.haptics_enabled);
                  switchTab("courses");
                }}
                className="flex w-full items-center justify-between p-4 text-left transition-colors hover:bg-chip/40"
              >
                <span className="text-sm font-semibold text-ink">
                  Your courses
                </span>
                <HugeiconsIcon
                  icon={ArrowRight01Icon}
                  size={16}
                  className="text-muted-ink"
                />
              </button>

              <button
                type="button"
                onClick={() => {
                  triggerHaptic("tap", profile.haptics_enabled);
                  setShowSavedSheet(true);
                }}
                className="flex w-full items-center justify-between p-4 text-left transition-colors hover:bg-chip/40"
              >
                <span className="text-sm font-semibold text-ink">
                  Saved questions
                </span>
                <HugeiconsIcon
                  icon={ArrowRight01Icon}
                  size={16}
                  className="text-muted-ink"
                />
              </button>

              <button
                type="button"
                onClick={() => {
                  triggerHaptic("tap", profile.haptics_enabled);
                  switchTab("progress");
                }}
                className="flex w-full items-center justify-between p-4 text-left transition-colors hover:bg-chip/40"
              >
                <span className="text-sm font-semibold text-ink">
                  Study history
                </span>
                <HugeiconsIcon
                  icon={ArrowRight01Icon}
                  size={16}
                  className="text-muted-ink"
                />
              </button>

              <button
                type="button"
                onClick={() => {
                  triggerHaptic("tap", profile.haptics_enabled);
                  setShowReportSheet(true);
                }}
                className="flex w-full items-center justify-between p-4 text-left transition-colors hover:bg-chip/40"
              >
                <span className="text-sm font-semibold text-ink">
                  Report an issue
                </span>
                <HugeiconsIcon
                  icon={ArrowRight01Icon}
                  size={16}
                  className="text-muted-ink"
                />
              </button>

              <a
                href={whatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => triggerHaptic("tap", profile.haptics_enabled)}
                className="flex w-full items-center justify-between p-4 text-left transition-colors hover:bg-chip/40"
              >
                <span className="flex items-center gap-2 text-sm font-semibold text-ink">
                  <span
                    className="h-2 w-2 rounded-full bg-[#25D366]"
                    aria-hidden="true"
                  />
                  <span>Request on WhatsApp</span>
                </span>
                <HugeiconsIcon
                  icon={ArrowRight01Icon}
                  size={16}
                  className="text-muted-ink"
                />
              </a>
            </div>
          </div>
        )}
      </main>

      {/* Floating WhatsApp Quick-Request Bubble (Home & Courses only) */}
      <AnimatePresence>
        {(tab === "home" || tab === "courses") &&
          !selectedCourseSheet &&
          !formatInfoCourse &&
          !showSavedSheet &&
          !showReportSheet && (
            <WhatsAppBubble
              href={whatsAppUrl}
              hapticsEnabled={profile.haptics_enabled}
            />
          )}
      </AnimatePresence>

      {/* Floating Telegram-style Glass Bottom Nav */}
      <nav
        aria-label="Primary navigation"
        className="fixed bottom-4 left-1/2 z-30 w-[calc(100%-2rem)] max-w-[410px] -translate-x-1/2"
      >
        <div className="glass-light flex items-center justify-between rounded-full p-1.5">
          {[
            { id: "home", label: "Home", icon: Home01Icon },
            { id: "courses", label: "Courses", icon: BookOpen01Icon },
            { id: "arena", label: "Arena", icon: GameController02Icon },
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
                  <HugeiconsIcon
                    icon={item.icon}
                    size={active ? 21 : 20}
                    strokeWidth={active ? 2.4 : 1.7}
                  />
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
                <div className="flex min-w-0 items-start gap-3.5">
                  <CourseIcon
                    icon={selectedCourseSheet.icon}
                    deptBadge={selectedCourseSheet.deptBadge}
                    alt={selectedCourseSheet.title}
                    size="lg"
                  />
                  <div className="min-w-0">
                    <span className="inline-block rounded-full bg-accent-tint px-2.5 py-0.5 text-[11px] font-bold text-ink">
                      {selectedCourseSheet.format !== "cbt"
                        ? "Study practice"
                        : "CBT course"}
                    </span>
                    <h2 className="mt-1.5 font-display text-xl font-extrabold leading-snug text-ink">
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
                  data-squircle className={`flex w-full items-start gap-3 rounded-[16px] border p-4 text-left transition-all ${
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
                  data-squircle className={`flex w-full items-start gap-3 rounded-[16px] border p-4 text-left transition-all ${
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
                            ? "bg-ink text-paper"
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
                className="mt-5 w-full rounded-full bg-ink py-3.5 text-sm font-bold text-paper"
              >
                Okay, got it
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Saved Questions Info Sheet */}
      <AnimatePresence>
        {showSavedSheet && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowSavedSheet(false)}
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
              <h2 className="font-display text-xl font-bold">Saved questions</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-ink">
                Bookmarking tricky questions for quick revision is coming soon.
                For now, your weakest topics and completed quiz history live in
                Progress.
              </p>
              <button
                type="button"
                onClick={() => setShowSavedSheet(false)}
                className="mt-5 w-full rounded-full bg-ink py-3.5 text-sm font-bold text-paper"
              >
                Got it
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Report an Issue Sheet */}
      <AnimatePresence>
        {showReportSheet && (
          <ReportIssueSheet
            userId={user.id}
            userEmail={user.email ?? null}
            pageContext={`${profile.school} | ${profile.department} | ${profile.level}`}
            hapticsEnabled={profile.haptics_enabled}
            onClose={() => setShowReportSheet(false)}
            onSubmitted={() => {
              setShowReportSheet(false);
              setHomeToast("Report sent. Thanks for helping improve Sability!");
            }}
          />
        )}
      </AnimatePresence>

      {/* In-app Notification Center */}
      <NotificationCenterSheet
        open={showNotifications}
        userId={user.id}
        pidginMode={Boolean(profile.pidgin_mode)}
        hapticsEnabled={profile.haptics_enabled}
        onUnreadChange={setUnreadNotifications}
        onClose={() => setShowNotifications(false)}
      />

      {/* Subtle Install PWA Toast (only when not yet installed) */}
      <PwaInstallToast hapticsEnabled={profile.haptics_enabled} />

      {/* Confirmation Toast */}
      <AnimatePresence>
        {homeToast && (
          <motion.div
            key={homeToast}
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none fixed bottom-22 left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-full border border-white/15 bg-card-strong px-5 py-3 text-xs font-bold text-[#F4F1EC] shadow-lg"
          >
            {homeToast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
