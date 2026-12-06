"use client";

import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/components/AuthProvider";
import { ThemeToggle } from "@/components/ThemeToggle";
import {
  isMtfQuestion,
  scoreQuestion,
  type AiFeedbackResponse,
  type CourseSection,
  type FlatQuestion,
  type MtfAnswerMap,
  type UserAnswerValue,
} from "@/types/quiz";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Flag,
  LayoutGrid,
  Loader2,
  NotebookPen,
  Send,
  Sparkles,
  Timer,
  X,
  XCircle,
} from "lucide-react";

function QuizWorkspace() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { user, loading: authLoading, firstName, fullName } = useAuth();

  const courseCode = searchParams.get("course") || "BCH 301";
  const courseTitle = searchParams.get("title") || "Carbohydrate Metabolism";
  const mode = (searchParams.get("mode") === "exam" ? "exam" : "tutor") as
    | "tutor"
    | "exam";
  const durationMinutes = Math.max(
    5,
    parseInt(searchParams.get("duration") || "60", 10) || 60
  );

  const storagePrefix = `quizzy_${courseCode.replace(/\s+/g, "_")}_${mode}`;

  const [sections, setSections] = useState<CourseSection[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [currentIdx, setCurrentIdx] = useState(0);
  const [userAnswers, setUserAnswers] = useState<Record<number, UserAnswerValue>>({});
  const [checkedMap, setCheckedMap] = useState<Record<number, boolean>>({});
  const [flaggedMap, setFlaggedMap] = useState<Record<number, boolean>>({});
  const [feedbackMap, setFeedbackMap] = useState<Record<number, AiFeedbackResponse>>({});
  const [loadingFeedbackIdx, setLoadingFeedbackIdx] = useState<number | null>(null);

  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [showMobileNav, setShowMobileNav] = useState(false);
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [showNoteTip, setShowNoteTip] = useState(true);

  const hasAutoSubmittedRef = useRef(false);

  // Require Google Auth
  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/");
    }
  }, [authLoading, user, router]);

  // Fetch course sections in stacked learning order
  useEffect(() => {
    if (!user) return;
    let active = true;

    async function fetchSections() {
      setIsLoading(true);
      setLoadError(null);

      const { data, error } = await supabase
        .from("course_sections")
        .select("id, course_code, section_title, questions")
        .eq("course_code", courseCode)
        .order("id", { ascending: true });

      if (!active) return;

      if (error) {
        setLoadError(error.message);
        setIsLoading(false);
        return;
      }

      const rawSections = (data as CourseSection[] | null) || [];
      if (rawSections.length === 0) {
        setLoadError(`No questions found for ${courseCode}.`);
        setIsLoading(false);
        return;
      }

      // Restore saved exam session if present, otherwise initialize
      if (mode === "exam" && typeof window !== "undefined") {
        const savedSections = localStorage.getItem(`${storagePrefix}_sections`);
        const savedAnswers = localStorage.getItem(`${storagePrefix}_answers`);
        const savedTime = localStorage.getItem(`${storagePrefix}_timeLeft`);
        const savedIdx = localStorage.getItem(`${storagePrefix}_currentIdx`);
        const savedFlags = localStorage.getItem(`${storagePrefix}_flagged`);

        if (savedSections && savedTime) {
          try {
            setSections(JSON.parse(savedSections));
            if (savedAnswers) setUserAnswers(JSON.parse(savedAnswers));
            if (savedFlags) setFlaggedMap(JSON.parse(savedFlags));
            if (savedIdx) setCurrentIdx(parseInt(savedIdx, 10) || 0);
            setTimeLeft(parseInt(savedTime, 10) || durationMinutes * 60);
            setIsLoading(false);
            return;
          } catch {
            // Fall through to fresh exam initialization
          }
        }

        // Fresh Exam Mode: preserve section order, shuffle questions within each section
        const prepared = rawSections.map((sec) => ({
          ...sec,
          questions: [...sec.questions].sort(() => Math.random() - 0.5),
        }));
        setSections(prepared);
        setTimeLeft(durationMinutes * 60);
        localStorage.setItem(`${storagePrefix}_sections`, JSON.stringify(prepared));
      } else {
        // Tutor Mode: strictly preserve stacked learning order
        setSections(rawSections);
      }

      setIsLoading(false);
    }

    fetchSections();
    return () => {
      active = false;
    };
  }, [user, courseCode, mode, durationMinutes, storagePrefix]);

  // Autosave Exam state
  useEffect(() => {
    if (mode !== "exam" || isLoading || typeof window === "undefined") return;
    localStorage.setItem(`${storagePrefix}_answers`, JSON.stringify(userAnswers));
    localStorage.setItem(`${storagePrefix}_currentIdx`, String(currentIdx));
    localStorage.setItem(`${storagePrefix}_flagged`, JSON.stringify(flaggedMap));
  }, [mode, isLoading, storagePrefix, userAnswers, currentIdx, flaggedMap]);

  useEffect(() => {
    if (mode !== "exam" || timeLeft === null || typeof window === "undefined") return;
    localStorage.setItem(`${storagePrefix}_timeLeft`, String(timeLeft));
  }, [mode, timeLeft, storagePrefix]);

  const flatQuestions = useMemo<FlatQuestion[]>(() => {
    const out: FlatQuestion[] = [];
    let g = 0;
    sections.forEach((sec, sIdx) => {
      sec.questions.forEach((q, qIdx) => {
        out.push({
          question: q,
          sectionId: sec.id,
          sectionTitle: sec.section_title,
          sectionIndex: sIdx,
          questionIndexInSection: qIdx,
          globalIndex: g,
        });
        g++;
      });
    });
    return out;
  }, [sections]);

  const totalQuestions = flatQuestions.length;
  const activeItem = flatQuestions[currentIdx] || null;
  const question = activeItem?.question || null;
  const selectedAnswer = userAnswers[currentIdx];
  const isChecked = mode === "tutor" && Boolean(checkedMap[currentIdx]);

  const answeredCount = useMemo(() => {
    return flatQuestions.filter((item) => {
      const ans = userAnswers[item.globalIndex];
      if (!ans) return false;
      if (isMtfQuestion(item.question)) {
        return typeof ans === "object" && Object.keys(ans).length > 0;
      }
      return typeof ans === "string" && ans.length > 0;
    }).length;
  }, [flatQuestions, userAnswers]);

  const flaggedCount = useMemo(
    () => Object.values(flaggedMap).filter(Boolean).length,
    [flaggedMap]
  );

  const finalizeSession = useCallback(() => {
    let earnedTotal = 0;
    flatQuestions.forEach((item) => {
      const res = scoreQuestion(item.question, userAnswers[item.globalIndex]);
      earnedTotal += res.earned;
    });

    if (typeof window !== "undefined") {
      // Save full review payload for BOTH Tutor and Exam modes
      localStorage.setItem(
        "quizzy_lastReview",
        JSON.stringify({
          courseCode,
          courseTitle,
          mode,
          studentName: firstName || fullName || "Scholar",
          sections,
          userAnswers,
          completedAt: new Date().toISOString(),
        })
      );

      // Clear active exam autosave keys
      localStorage.removeItem(`${storagePrefix}_sections`);
      localStorage.removeItem(`${storagePrefix}_answers`);
      localStorage.removeItem(`${storagePrefix}_timeLeft`);
      localStorage.removeItem(`${storagePrefix}_currentIdx`);
      localStorage.removeItem(`${storagePrefix}_flagged`);
    }

    const params = new URLSearchParams({
      course: courseCode,
      title: courseTitle,
      mode,
      score: earnedTotal.toFixed(2),
      total: String(totalQuestions),
    });
    router.push(`/results?${params.toString()}`);
  }, [
    flatQuestions,
    userAnswers,
    courseCode,
    courseTitle,
    mode,
    firstName,
    fullName,
    sections,
    storagePrefix,
    totalQuestions,
    router,
  ]);

  // Countdown timer with automatic submit at 00:00
  useEffect(() => {
    if (mode !== "exam" || timeLeft === null) return;
    if (timeLeft <= 0) {
      if (!hasAutoSubmittedRef.current && totalQuestions > 0) {
        hasAutoSubmittedRef.current = true;
        finalizeSession();
      }
      return;
    }
    const id = setInterval(() => {
      setTimeLeft((prev) => (prev !== null && prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [mode, timeLeft, totalQuestions, finalizeSession]);

  const handleMcqSelect = (opt: string) => {
    if (isChecked) return;
    setUserAnswers((prev) => ({ ...prev, [currentIdx]: opt }));
  };

  const handleMtfSelect = (stmtIdx: number, val: "T" | "F") => {
    if (isChecked) return;
    setUserAnswers((prev) => {
      const existing =
        prev[currentIdx] && typeof prev[currentIdx] === "object"
          ? ({ ...(prev[currentIdx] as MtfAnswerMap) } as MtfAnswerMap)
          : {};
      // Clicking the already selected T/F clears it (lets students skip if unsure!)
      if (existing[stmtIdx] === val) {
        delete existing[stmtIdx];
      } else {
        existing[stmtIdx] = val;
      }
      return { ...prev, [currentIdx]: existing };
    });
  };

  const handleCheckAnswer = useCallback(async () => {
    if (!question || !activeItem || isChecked) return;
    const result = scoreQuestion(question, selectedAnswer);
    if (!result.isAnswered) return;

    setCheckedMap((prev) => ({ ...prev, [currentIdx]: true }));
    setLoadingFeedbackIdx(currentIdx);

    try {
      const res = await fetch("/api/explain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentName: firstName || "Scholar",
          courseTitle: `${courseCode} — ${courseTitle}`,
          moduleTitle: activeItem.sectionTitle,
          question: question.question,
          questionType: isMtfQuestion(question) ? "mtf" : "mcq",
          selectedAnswer,
          correctAnswer: question.correct,
          options: question.options,
          isCorrect: result.isFullyCorrect,
          earnedScore: result.earned,
          baseExplanation: question.explanation || "",
        }),
      });
      const data = (await res.json()) as AiFeedbackResponse;
      if (data?.feedback) {
        setFeedbackMap((prev) => ({ ...prev, [currentIdx]: data }));
      }
    } catch {
      // Graceful local fallback if network drops
      setFeedbackMap((prev) => ({
        ...prev,
        [currentIdx]: {
          feedback: question.explanation
            ? `${result.isFullyCorrect ? `Well done, ${firstName || "Scholar"}!` : `Keep going, ${firstName || "Scholar"} — let's lock this in.`}\n\n${question.explanation}`
            : `Review the highlighted correct answer above carefully, ${firstName || "Scholar"}.`,
          keyTakeaway:
            question.explanation?.split(/(?<=[.!?])\s+/)[0] ||
            "Jot down the distinguishing concept for this question.",
          source: "companion-fallback",
        },
      }));
    } finally {
      setLoadingFeedbackIdx((curr) => (curr === currentIdx ? null : curr));
    }
  }, [
    question,
    activeItem,
    isChecked,
    selectedAnswer,
    currentIdx,
    firstName,
    courseCode,
    courseTitle,
  ]);

  // Keyboard navigation
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (showSubmitModal) return;
      if (e.key === "ArrowRight" && currentIdx < totalQuestions - 1) {
        setCurrentIdx((p) => p + 1);
      } else if (e.key === "ArrowLeft" && currentIdx > 0) {
        setCurrentIdx((p) => p - 1);
      } else if (e.key === "Enter" && mode === "tutor" && !isChecked) {
        handleCheckAnswer();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showSubmitModal, currentIdx, totalQuestions, mode, isChecked, handleCheckAnswer]);

  const formatTime = (secs: number) => {
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    const mm = m < 10 ? `0${m}` : `${m}`;
    const ss = s < 10 ? `0${s}` : `${s}`;
    return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
  };

  if (authLoading || isLoading) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-background text-foreground p-6">
        <Loader2 size={30} className="animate-spin text-primary mb-3" />
        <p className="text-sm font-medium text-muted-foreground">
          Preparing {courseCode} {mode === "tutor" ? "Tutor Session" : "CBT Exam"}...
        </p>
      </main>
    );
  }

  if (loadError || !question || !activeItem) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-background text-foreground p-6">
        <div className="max-w-md rounded-2xl border border-border bg-card p-8 text-center shadow-lg">
          <AlertTriangle size={28} className="mx-auto mb-3 text-amber-500" />
          <h1 className="text-lg font-bold mb-2">Unable to load quiz</h1>
          <p className="text-sm text-muted-foreground mb-6">
            {loadError || "No questions were found for this course."}
          </p>
          <button
            type="button"
            onClick={() => router.push("/")}
            className="rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground"
          >
            Return to Portal
          </button>
        </div>
      </main>
    );
  }

  const currentScore = scoreQuestion(question, selectedAnswer);
  const activeFeedback = feedbackMap[currentIdx];
  const progressPercent =
    totalQuestions > 0 ? Math.round(((currentIdx + 1) / totalQuestions) * 100) : 0;

  const renderNavigatorGrid = () => (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded-xl border border-border bg-muted/40 p-2.5">
          <p className="text-base font-bold tabular-nums text-foreground">
            {answeredCount}/{totalQuestions}
          </p>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Answered
          </p>
        </div>
        <div className="rounded-xl border border-border bg-muted/40 p-2.5">
          <p className="text-base font-bold tabular-nums text-foreground">
            {totalQuestions - answeredCount}
          </p>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Remaining
          </p>
        </div>
        <div className="rounded-xl border border-border bg-muted/40 p-2.5">
          <p className="text-base font-bold tabular-nums text-amber-600 dark:text-amber-400">
            {flaggedCount}
          </p>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Flagged
          </p>
        </div>
      </div>

      {/* Grouped by learning module if multiple sections */}
      <div className="max-h-[420px] overflow-y-auto pr-1 custom-scrollbar space-y-4">
        {sections.map((sec, sIdx) => {
          const secItems = flatQuestions.filter((fq) => fq.sectionIndex === sIdx);
          return (
            <div key={sec.id}>
              {sections.length > 1 && (
                <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  Module {sIdx + 1}: {sec.section_title}
                </p>
              )}
              <div className="grid grid-cols-6 sm:grid-cols-7 lg:grid-cols-5 gap-1.5">
                {secItems.map((item) => {
                  const idx = item.globalIndex;
                  const isCurr = idx === currentIdx;
                  const isFlagged = Boolean(flaggedMap[idx]);
                  const checked = mode === "tutor" && Boolean(checkedMap[idx]);
                  const res = scoreQuestion(item.question, userAnswers[idx]);

                  let tileClasses =
                    "bg-background text-muted-foreground border-border hover:bg-muted";
                  if (checked) {
                    if (res.isFullyCorrect) {
                      tileClasses =
                        "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/40";
                    } else if (res.earned > 0) {
                      tileClasses =
                        "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/40";
                    } else {
                      tileClasses =
                        "bg-rose-500/15 text-rose-700 dark:text-rose-400 border-rose-500/40";
                    }
                  } else if (res.isAnswered) {
                    tileClasses =
                      "bg-primary/15 text-primary border-primary/40";
                  }

                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setCurrentIdx(idx);
                        setShowMobileNav(false);
                      }}
                      className={`relative flex h-9 items-center justify-center rounded-lg border text-xs font-bold tabular-nums transition-all ${tileClasses} ${
                        isCurr ? "ring-2 ring-primary ring-offset-1 ring-offset-card scale-105 z-10" : ""
                      }`}
                    >
                      {idx + 1}
                      {isFlagged && (
                        <span className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-amber-500 ring-2 ring-card" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-x-3 gap-y-1.5 border-t border-border pt-3 text-[11px] text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-primary/40" /> Answered
        </span>
        {mode === "tutor" && (
          <>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500/60" /> Correct
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-rose-500/60" /> Missed
            </span>
          </>
        )}
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-amber-500" /> Flagged
        </span>
      </div>

      <button
        type="button"
        onClick={() => {
          setShowMobileNav(false);
          setShowSubmitModal(true);
        }}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-foreground px-4 py-3 text-xs font-bold uppercase tracking-wider text-background transition-opacity hover:opacity-90"
      >
        <Send size={14} />
        <span>{mode === "exam" ? "Submit Exam" : "Finish & View Report"}</span>
      </button>
    </div>
  );

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Sticky Top Bar */}
      <header className="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => router.push("/")}
              title="Back to Portal"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
            >
              <ArrowLeft size={17} />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-xs font-extrabold uppercase tracking-wider text-primary">
                  {courseCode}
                </span>
                <span className="hidden text-xs text-muted-foreground sm:inline">•</span>
                <span className="hidden truncate text-xs font-semibold text-muted-foreground sm:inline">
                  {courseTitle}
                </span>
              </div>
              <p className="truncate text-sm font-bold text-foreground">
                {sections.length > 1
                  ? `Module ${activeItem.sectionIndex + 1} of ${sections.length}: ${activeItem.sectionTitle}`
                  : activeItem.sectionTitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {mode === "exam" && timeLeft !== null && (
              <div
                className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 font-mono text-sm font-bold tabular-nums transition-colors ${
                  timeLeft < 300
                    ? "border-rose-500 bg-rose-500 text-white animate-pulse"
                    : "border-border bg-card text-foreground"
                }`}
              >
                <Timer size={15} />
                <span>{formatTime(timeLeft)}</span>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowMobileNav(true)}
              className="flex h-9 items-center gap-1.5 rounded-xl border border-border bg-card px-3 text-xs font-semibold text-foreground lg:hidden"
            >
              <LayoutGrid size={15} />
              <span className="tabular-nums">
                {currentIdx + 1}/{totalQuestions}
              </span>
            </button>

            <ThemeToggle />

            <button
              type="button"
              onClick={() => setShowSubmitModal(true)}
              className="hidden sm:flex h-9 items-center gap-1.5 rounded-xl bg-primary px-3.5 text-xs font-bold text-primary-foreground hover:opacity-90 transition-opacity"
            >
              <Send size={13} />
              <span>{mode === "exam" ? "Submit" : "Finish"}</span>
            </button>
          </div>
        </div>

        {/* Smooth Progress Line */}
        <div className="h-1 w-full bg-muted">
          <div
            className="h-full bg-primary transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </header>

      {/* Main Two-Column Workspace */}
      <main className="mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-12 lg:py-8">
        {/* Left: Question & Feedback Column */}
        <div className="lg:col-span-8 flex flex-col gap-5">
          {/* Tutor Study Tip */}
          {mode === "tutor" && showNoteTip && (
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-primary/20 bg-primary/[0.06] px-4 py-3 text-xs">
              <div className="flex items-center gap-2.5 text-foreground">
                <NotebookPen size={16} className="text-primary shrink-0" />
                <span>
                  <strong className="font-semibold">Stacked Learning Order:</strong>{" "}
                  Keep a notebook handy, {firstName || "Scholar"} — jot down the{" "}
                  <span className="font-semibold text-primary">Key Takeaway</span>{" "}
                  after checking each question.
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowNoteTip(false)}
                className="rounded-lg p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                aria-label="Dismiss tip"
              >
                <X size={14} />
              </button>
            </div>
          )}

          {/* Conditional Negative Marking Bar (only for MTF questions) */}
          {isMtfQuestion(question) && (
            <div className="flex items-center gap-2.5 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs font-medium text-amber-800 dark:text-amber-300">
              <AlertTriangle size={15} className="shrink-0 text-amber-600 dark:text-amber-400" />
              <span>
                <strong>MTF Negative Marking:</strong> +0.2 per right statement,{" "}
                <strong>-0.2 per wrong choice</strong> (floored at 0). Click a selected
                T/F again to unselect &amp; skip if unsure.
              </span>
            </div>
          )}

          {/* Question Card */}
          <div className="rounded-2xl border border-border bg-card p-5 sm:p-7 shadow-sm">
            {/* Meta Row */}
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="rounded-lg bg-primary/10 px-2.5 py-1 text-xs font-bold tabular-nums text-primary">
                  Question {currentIdx + 1} of {totalQuestions}
                </span>
                <span className="rounded-lg border border-border bg-muted/50 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {isMtfQuestion(question) ? "Multiple True / False" : "Single Best MCQ"}
                </span>
              </div>

              <button
                type="button"
                onClick={() =>
                  setFlaggedMap((prev) => ({ ...prev, [currentIdx]: !prev[currentIdx] }))
                }
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                  flaggedMap[currentIdx]
                    ? "border-amber-500/50 bg-amber-500/15 text-amber-700 dark:text-amber-400"
                    : "border-border bg-background text-muted-foreground hover:text-foreground"
                }`}
              >
                <Flag size={13} fill={flaggedMap[currentIdx] ? "currentColor" : "none"} />
                <span>{flaggedMap[currentIdx] ? "Flagged" : "Flag"}</span>
              </button>
            </div>

            {/* Question Stem */}
            <h2 className="mb-6 text-lg sm:text-xl font-semibold leading-relaxed text-foreground">
              {question.question}
            </h2>

            {/* MCQ Options */}
            {!isMtfQuestion(question) && (
              <div className="space-y-3">
                {question.options.map((opt, oIdx) => {
                  const letter = String.fromCharCode(65 + oIdx);
                  const isSelected = selectedAnswer === opt;
                  const isCorrectOpt = opt === question.correct;

                  let cardStyle =
                    "border-border bg-background hover:border-primary/40 hover:bg-muted/40";
                  let badgeStyle = "border-border bg-muted text-muted-foreground";

                  if (isChecked) {
                    if (isCorrectOpt) {
                      cardStyle =
                        "border-emerald-500 bg-emerald-500/10 ring-1 ring-emerald-500/40";
                      badgeStyle =
                        "border-emerald-500 bg-emerald-500 text-white";
                    } else if (isSelected && !isCorrectOpt) {
                      cardStyle =
                        "border-rose-500 bg-rose-500/10 ring-1 ring-rose-500/40";
                      badgeStyle = "border-rose-500 bg-rose-500 text-white";
                    } else {
                      cardStyle = "border-border/60 bg-background/50 opacity-55";
                    }
                  } else if (isSelected) {
                    cardStyle =
                      "border-primary bg-primary/[0.07] ring-1 ring-primary";
                    badgeStyle =
                      "border-primary bg-primary text-primary-foreground";
                  }

                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={isChecked}
                      onClick={() => handleMcqSelect(opt)}
                      className={`flex w-full items-center justify-between gap-3 rounded-xl border p-4 text-left transition-all ${cardStyle}`}
                    >
                      <div className="flex items-start gap-3.5">
                        <span
                          className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border text-xs font-bold transition-colors ${badgeStyle}`}
                        >
                          {letter}
                        </span>
                        <span className="text-sm sm:text-[15px] font-medium leading-relaxed text-foreground">
                          {opt}
                        </span>
                      </div>

                      {isChecked && isCorrectOpt && (
                        <span className="flex shrink-0 items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                          <CheckCircle2 size={14} />
                          <span className="hidden sm:inline">Correct</span>
                        </span>
                      )}
                      {isChecked && isSelected && !isCorrectOpt && (
                        <span className="flex shrink-0 items-center gap-1 rounded-full bg-rose-500/15 px-2.5 py-1 text-[11px] font-bold text-rose-700 dark:text-rose-400">
                          <XCircle size={14} />
                          <span className="hidden sm:inline">Your Pick</span>
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {/* MTF Options */}
            {isMtfQuestion(question) && (
              <div className="space-y-3">
                {question.options.map((stmt, sIdx) => {
                  const pickMap =
                    selectedAnswer && typeof selectedAnswer === "object"
                      ? (selectedAnswer as MtfAnswerMap)
                      : {};
                  const userPick = pickMap[sIdx];
                  const correctVal = question.correct[sIdx];
                  const isStmtRight = userPick === correctVal;
                  const isStmtSkipped = !userPick;

                  let rowStyle = "border-border bg-background";
                  if (isChecked) {
                    if (isStmtRight) {
                      rowStyle = "border-emerald-500/50 bg-emerald-500/[0.08]";
                    } else if (isStmtSkipped) {
                      rowStyle = "border-amber-500/40 bg-amber-500/[0.07]";
                    } else {
                      rowStyle = "border-rose-500/50 bg-rose-500/[0.08]";
                    }
                  }

                  return (
                    <div
                      key={sIdx}
                      className={`flex flex-col gap-3 rounded-xl border p-4 transition-all sm:flex-row sm:items-center sm:justify-between ${rowStyle}`}
                    >
                      <div className="flex items-start gap-3">
                        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-muted text-xs font-bold text-muted-foreground">
                          {String.fromCharCode(65 + sIdx)}
                        </span>
                        <div className="space-y-1">
                          <p className="text-sm font-medium leading-relaxed text-foreground">
                            {stmt}
                          </p>
                          {isChecked && (
                            <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                              {isStmtRight ? (
                                <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                                  <CheckCircle2 size={13} /> Correct (+0.2)
                                </span>
                              ) : isStmtSkipped ? (
                                <span className="text-amber-600 dark:text-amber-400">
                                  Skipped (0.0) · Correct Answer:{" "}
                                  {correctVal === "T" ? "True" : "False"}
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400">
                                  <XCircle size={13} /> Wrong (-0.2) · Correct Answer:{" "}
                                  {correctVal === "T" ? "True" : "False"}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex shrink-0 gap-1.5 self-end sm:self-center rounded-xl border border-border bg-card p-1">
                        {(["T", "F"] as const).map((val) => {
                          const isPicked = userPick === val;
                          let btnStyle =
                            "bg-transparent text-muted-foreground hover:bg-muted hover:text-foreground";

                          if (isChecked) {
                            if (isPicked && isStmtRight) {
                              btnStyle = "bg-emerald-500 text-white shadow-sm";
                            } else if (isPicked && !isStmtRight) {
                              btnStyle = "bg-rose-500 text-white shadow-sm";
                            } else if (val === correctVal) {
                              btnStyle =
                                "bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 ring-1 ring-emerald-500/50";
                            }
                          } else if (isPicked) {
                            btnStyle =
                              "bg-primary text-primary-foreground shadow-sm";
                          }

                          return (
                            <button
                              key={val}
                              type="button"
                              disabled={isChecked}
                              onClick={() => handleMtfSelect(sIdx, val)}
                              className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition-all ${btnStyle}`}
                            >
                              {val === "T" ? "True" : "False"}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}

                {isChecked && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-muted/40 px-4 py-2.5 text-xs">
                    <span className="font-semibold text-muted-foreground">
                      MTF Breakdown: {currentScore.correctStatements} right ·{" "}
                      {currentScore.wrongStatements} wrong ·{" "}
                      {currentScore.unansweredStatements} skipped
                    </span>
                    <span className="font-bold tabular-nums text-foreground">
                      Question Score: {currentScore.earned.toFixed(2)} / 1.00
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* Tutor Mode: Check Answer Button */}
            {mode === "tutor" && !isChecked && (
              <div className="mt-6">
                <button
                  type="button"
                  disabled={!currentScore.isAnswered}
                  onClick={handleCheckAnswer}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3.5 text-sm font-bold text-primary-foreground shadow-md shadow-primary/15 transition-all hover:opacity-95 active:scale-[0.99] disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  <Sparkles size={16} />
                  <span>Check Answer &amp; Get Mentor Feedback</span>
                </button>
              </div>
            )}
          </div>

          {/* Academic Companion Feedback Panel (Tutor Mode) */}
          {isChecked && (
            <div
              className={`rounded-2xl border p-5 sm:p-6 shadow-sm animate-in fade-in slide-in-from-bottom-2 duration-300 ${
                currentScore.isFullyCorrect
                  ? "border-emerald-500/35 bg-emerald-500/[0.05]"
                  : currentScore.earned > 0
                    ? "border-amber-500/35 bg-amber-500/[0.05]"
                    : "border-rose-500/35 bg-rose-500/[0.05]"
              }`}
            >
              {/* Verdict Header */}
              <div className="mb-4 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  {currentScore.isFullyCorrect ? (
                    <CheckCircle2 size={20} className="text-emerald-500 shrink-0" />
                  ) : currentScore.earned > 0 ? (
                    <Sparkles size={20} className="text-amber-500 shrink-0" />
                  ) : (
                    <XCircle size={20} className="text-rose-500 shrink-0" />
                  )}
                  <h3 className="text-sm sm:text-base font-bold text-foreground">
                    {currentScore.isFullyCorrect
                      ? `Spot on, ${firstName || "Scholar"}!`
                      : currentScore.earned > 0
                        ? `Good progress, ${firstName || "Scholar"}!`
                        : `Let's lock this in, ${firstName || "Scholar"}`}
                  </h3>
                </div>
                <span className="rounded-full border border-border bg-card px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  {activeFeedback?.source === "ai"
                    ? "AI Academic Companion"
                    : "Academic Companion"}
                </span>
              </div>

              {loadingFeedbackIdx === currentIdx && !activeFeedback ? (
                <div className="space-y-2.5 py-2">
                  <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                    <Loader2 size={14} className="animate-spin text-primary" />
                    <span>
                      Your Academic Companion is writing personalized notes for{" "}
                      {firstName || "you"}...
                    </span>
                  </div>
                  <div className="h-3.5 w-full animate-pulse rounded bg-muted" />
                  <div className="h-3.5 w-5/6 animate-pulse rounded bg-muted" />
                  <div className="h-3.5 w-2/3 animate-pulse rounded bg-muted" />
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="text-sm leading-relaxed text-foreground/90 whitespace-pre-line">
                    {activeFeedback?.feedback ||
                      question.explanation ||
                      "Review the highlighted correct answer above."}
                  </div>

                  {/* Jot This Down Callout */}
                  {activeFeedback?.keyTakeaway && (
                    <div className="rounded-xl border border-primary/25 bg-card p-4">
                      <div className="mb-1.5 flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-wider text-primary">
                        <NotebookPen size={14} />
                        <span>Jot This Down — Key Takeaway</span>
                      </div>
                      <p className="text-sm font-medium leading-relaxed text-foreground">
                        {activeFeedback.keyTakeaway}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Prev / Next Navigation Footer */}
          <div className="flex items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={() => setCurrentIdx((p) => Math.max(0, p - 1))}
              disabled={currentIdx === 0}
              className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-4 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <ChevronLeft size={16} />
              <span>Previous</span>
            </button>

            <span className="hidden text-[11px] font-medium text-muted-foreground sm:inline">
              Tip: Use ← / → keys to navigate
            </span>

            {currentIdx === totalQuestions - 1 ? (
              <button
                type="button"
                onClick={() => setShowSubmitModal(true)}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-700 transition-colors"
              >
                <Send size={15} />
                <span>Finish &amp; Grade</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() =>
                  setCurrentIdx((p) => Math.min(totalQuestions - 1, p + 1))
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-foreground px-5 py-2.5 text-sm font-semibold text-background transition-opacity hover:opacity-90"
              >
                <span>Next</span>
                <ChevronRight size={16} />
              </button>
            )}
          </div>
        </div>

        {/* Right: Persistent Desktop Navigator Sidebar */}
        <aside className="hidden lg:block lg:col-span-4">
          <div className="sticky top-24 rounded-2xl border border-border bg-card p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-xs font-extrabold uppercase tracking-widest text-muted-foreground">
                Question Navigator
              </h2>
              <span className="text-xs font-bold text-primary">
                {progressPercent}%
              </span>
            </div>
            {renderNavigatorGrid()}
          </div>
        </aside>
      </main>

      {/* Mobile Navigator Drawer */}
      {showMobileNav && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs lg:hidden">
          <div className="flex h-full w-full max-w-xs flex-col bg-card p-5 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-border pb-3">
              <h2 className="text-sm font-bold text-foreground">
                Question Navigator
              </h2>
              <button
                type="button"
                onClick={() => setShowMobileNav(false)}
                className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted"
              >
                <X size={18} />
              </button>
            </div>
            {renderNavigatorGrid()}
          </div>
        </div>
      )}

      {/* Submit Confirmation Modal */}
      {showSubmitModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-2xl animate-in zoom-in-95 duration-200">
            <h2 className="text-lg font-bold text-foreground">
              {mode === "exam" ? "Submit your CBT exam?" : "Finish your Tutor session?"}
            </h2>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Here&apos;s a quick summary before we generate your full report,{" "}
              {firstName || "Scholar"}:
            </p>

            <div className="my-5 grid grid-cols-3 gap-2.5 text-center">
              <div className="rounded-xl border border-border bg-muted/40 p-3">
                <p className="text-lg font-bold tabular-nums text-primary">
                  {answeredCount}
                </p>
                <p className="text-[10px] font-bold uppercase text-muted-foreground">
                  Answered
                </p>
              </div>
              <div className="rounded-xl border border-border bg-muted/40 p-3">
                <p className="text-lg font-bold tabular-nums text-foreground">
                  {totalQuestions - answeredCount}
                </p>
                <p className="text-[10px] font-bold uppercase text-muted-foreground">
                  Unanswered
                </p>
              </div>
              <div className="rounded-xl border border-border bg-muted/40 p-3">
                <p className="text-lg font-bold tabular-nums text-amber-500">
                  {flaggedCount}
                </p>
                <p className="text-[10px] font-bold uppercase text-muted-foreground">
                  Flagged
                </p>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setShowSubmitModal(false)}
                className="flex-1 rounded-xl border border-border bg-background px-4 py-2.5 text-sm font-semibold text-foreground hover:bg-muted"
              >
                Keep Reviewing
              </button>
              <button
                type="button"
                onClick={finalizeSession}
                className="flex-1 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground hover:opacity-95"
              >
                Confirm &amp; View Report
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function QuizPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-background">
          <Loader2 size={28} className="animate-spin text-primary" />
        </main>
      }
    >
      <QuizWorkspace />
    </Suspense>
  );
}
