"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  BookOpen01Icon,
  Cancel01Icon,
  Moon02Icon,
  Sun03Icon,
  Timer01Icon,
  Note01Icon,
  Alert02Icon,
  ArrowLeft01Icon,
  ArrowRight01Icon,
  Flag02Icon,
  Loading03Icon,
} from "@hugeicons/core-free-icons";
import { useAuth } from "@/components/AuthProvider";
import { triggerHaptic } from "@/lib/haptics";
import { ChemText } from "@/components/ChemText";
import { StreakFlameIcon } from "@/components/StreakFlameIcon";
import { OptionCard } from "@/components/quiz/OptionCard";
import { MtfQuestionCard } from "@/components/quiz/MtfQuestionCard";
import { GermanQuestionCard } from "@/components/quiz/GermanQuestionCard";
import { FeedbackSheet } from "@/components/quiz/FeedbackSheet";
import { SourceDetailSheet } from "@/components/quiz/SourceDetailSheet";
import { ExamNavigatorSheet } from "@/components/quiz/ExamNavigatorSheet";
import { useQuizSession } from "@/hooks/useQuizSession";
import {
  isGermanQuestion,
  isMtfQuestion,
  scoreQuestion,
  type MtfAnswerMap,
} from "@/types/quiz";

function renderStemWithBlanks(text: string) {
  const parts = text.split(/(_{3,})/);
  if (parts.length === 1) return <ChemText text={text} />;
  return parts.map((part, idx) =>
    /^_{3,}$/.test(part) ? (
      <span
        key={idx}
        aria-label="blank"
        className="mx-1 inline-block min-w-[76px] border-b-[3px] border-accent align-baseline"
      >
        &nbsp;
      </span>
    ) : (
      <ChemText key={idx} text={part} />
    )
  );
}

function getQuestionSizeClass(len: number): string {
  if (len <= 120) return "text-[26px] leading-[1.22]";
  if (len <= 250) return "text-[21px] leading-[1.3]";
  return "text-[18px] leading-[1.42]";
}

function formatTimer(secs: number): string {
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = secs % 60;
  const mm = m < 10 ? `0${m}` : `${m}`;
  const ss = s < 10 ? `0${s}` : `${s}`;
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

function QuizWorkspace() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const {
    user,
    profile,
    loading: authLoading,
    resolvedTheme,
    applyThemePreview,
    updateProfile,
  } = useAuth();

  const courseCode = searchParams.get("course") || "BCH 301";
  const courseTitle = searchParams.get("title") || "Carbohydrate Metabolism";
  const sectionFilter = searchParams.get("section");
  const mode = (searchParams.get("mode") === "exam" ? "exam" : "tutor") as
    | "tutor"
    | "exam";
  const durationMinutes = Math.max(
    5,
    parseInt(searchParams.get("duration") || "45", 10) || 45
  );
  const formatParam = searchParams.get("format");
  const fresh = searchParams.get("fresh") === "1";

  const [showSourceSheet, setShowSourceSheet] = useState(false);
  const [showNavigatorSheet, setShowNavigatorSheet] = useState(false);
  const [expandedQuestionIdx, setExpandedQuestionIdx] = useState<number | null>(
    null
  );

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/");
    }
  }, [authLoading, user, router]);

  const sessionState = useQuizSession({
    courseCode,
    courseTitle,
    sectionFilter,
    mode,
    durationMinutes,
    formatParam,
    fresh,
  });

  const {
    totalQuestions,
    activeItem,
    question,
    currentIdx,
    setCurrentIdx,
    userAnswers,
    selectedAnswer,
    isChecked,
    flaggedMap,
    setFlaggedMap,
    feedbackMap,
    loadingFeedbackIdx,
    isLoading,
    loadError,
    timeLeft,
    courseFormat,
    resolvedTitle,
    isFinalizing,
    selectMcqOption,
    selectMtfOption,
    setGermanAnswer,
    checkCurrentAnswer,
    goNext,
    goPrev,
    finalizeSession,
  } = sessionState;

  const passageExpanded = expandedQuestionIdx === currentIdx;

  if (authLoading || isLoading) {
    return (
      <main className="flex min-h-[100dvh] flex-col items-center justify-center bg-paper px-5 text-ink">
        <HugeiconsIcon
          icon={Loading03Icon}
          size={28}
          className="animate-spin text-accent mb-3"
        />
        <p className="text-sm font-semibold text-muted-ink">
          Loading {courseCode}...
        </p>
      </main>
    );
  }

  if (loadError || !question || !activeItem) {
    return (
      <main className="flex min-h-[100dvh] flex-col items-center justify-center bg-paper px-5 text-ink">
        <div data-squircle className="w-full max-w-sm rounded-[26px] border border-hairline bg-surface p-7 text-center">
          <HugeiconsIcon
            icon={Alert02Icon}
            size={28}
            className="mx-auto mb-3 text-accent"
          />
          <h1 className="font-display text-lg font-bold">
            Could not open session
          </h1>
          <p className="mt-1.5 text-sm text-muted-ink">
            {loadError || "No questions available yet."}
          </p>
          <button
            type="button"
            onClick={() => router.push("/")}
            className="mt-5 w-full rounded-full bg-accent py-3 text-sm font-bold text-on-accent"
          >
            Back to Home
          </button>
        </div>
      </main>
    );
  }

  const scoreInfo = scoreQuestion(question, selectedAnswer);
  const progressPct =
    totalQuestions > 0 ? ((currentIdx + 1) / totalQuestions) * 100 : 0;

  const sources = Array.isArray(question.sources) ? question.sources : [];
  const sourcePillLabel =
    sources.length > 1
      ? `${sources.length} sources`
      : sources.length === 1
        ? `${sources[0].title}${sources[0].page ? `, p. ${sources[0].page}` : ""}`
        : null;

  const displayQuestionText = question.question.replace(
    /^\[Simple Theory\]\s*/i,
    ""
  );
  const isVeryLongPassage = displayQuestionText.length > 380;
  const questionSizeClass = getQuestionSizeClass(displayQuestionText.length);
  const streakCount = profile?.streak_count || 0;
  const nowDate = new Date();
  const todayKey = `${nowDate.getFullYear()}-${String(nowDate.getMonth() + 1).padStart(2, "0")}-${String(nowDate.getDate()).padStart(2, "0")}`;
  const isStreakLitToday = profile?.last_study_date === todayKey;
  const isCurrentFlagged = Boolean(flaggedMap[currentIdx]);
  const hitFreeDailyLimit =
    mode === "tutor" &&
    profile?.plan !== "premium" &&
    (profile?.daily_questions_count || 0) >= 10;

  const handleToggleFlag = () => {
    triggerHaptic("tap", profile?.haptics_enabled ?? true);
    setFlaggedMap((prev) => {
      const next = { ...prev };
      if (next[currentIdx]) {
        delete next[currentIdx];
      } else {
        next[currentIdx] = true;
      }
      return next;
    });
  };

  const handleQuickThemeToggle = (e: React.MouseEvent<HTMLButtonElement>) => {
    const nextTheme = resolvedTheme === "dark" ? "light" : "dark";
    triggerHaptic("tap", profile?.haptics_enabled ?? true);
    applyThemePreview(nextTheme, e.currentTarget);
    void updateProfile({ theme: nextTheme });
  };

  const handleStudyTopic = () => {
    triggerHaptic("tap", profile?.haptics_enabled ?? true);
    if (typeof window !== "undefined") {
      try {
        sessionStorage.setItem(
          "quizzy_study_ctx",
          JSON.stringify({
            courseCode,
            courseTitle: resolvedTitle,
            sectionTitle: activeItem.sectionTitle,
            question: question.question,
            correctAnswer: question.correct,
            options: isGermanQuestion(question) ? [] : question.options,
            baseExplanation: question.explanation || "",
            sources,
          })
        );
      } catch {
        // Ignore storage quota errors
      }
    }
    router.push(
      `/study?course=${encodeURIComponent(courseCode)}&section=${encodeURIComponent(activeItem.sectionTitle)}`
    );
  };

  return (
    <div className="relative flex h-[100dvh] flex-col overflow-hidden bg-paper text-ink">
      {/* Compact Top Header */}
      <header className="relative z-20 mx-auto flex w-full max-w-md shrink-0 items-center gap-3 px-4 pt-4 pb-2.5">
        <button
          type="button"
          onClick={() => {
            if (typeof window !== "undefined" && window.history.length > 1) {
              router.back();
            } else {
              router.push("/");
            }
          }}
          aria-label="Close quiz"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-ink/20 bg-surface text-ink transition-transform active:scale-95"
        >
          <HugeiconsIcon icon={Cancel01Icon} size={17} />
        </button>

        {/* Spring progress bar */}
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-chip">
          <motion.div
            initial={false}
            animate={{ width: `${progressPct}%` }}
            transition={{ type: "spring", stiffness: 260, damping: 28 }}
            className="h-full rounded-full bg-accent accent-transition"
          />
        </div>

        {mode === "exam" && timeLeft !== null ? (
          <div
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-extrabold tabular-nums ${
              timeLeft < 300
                ? "bg-danger-tint text-danger"
                : "bg-chip text-ink"
            }`}
          >
            <HugeiconsIcon icon={Timer01Icon} size={14} />
            <span>{formatTimer(timeLeft)}</span>
          </div>
        ) : (
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={handleQuickThemeToggle}
              aria-label={
                resolvedTheme === "dark"
                  ? "Switch to light theme"
                  : "Switch to dark theme"
              }
              className="flex h-9 w-9 items-center justify-center rounded-full border border-hairline bg-surface-raised text-ink transition-transform active:scale-95"
            >
              <HugeiconsIcon
                icon={resolvedTheme === "dark" ? Sun03Icon : Moon02Icon}
                size={16}
              />
            </button>

            <div
              aria-label={`${streakCount} day streak`}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-chip px-3 py-2 text-xs sm:text-sm font-extrabold text-ink"
            >
              <StreakFlameIcon
                size={17}
                streakCount={streakCount}
                lit={isStreakLitToday}
                animated={false}
              />
              <span className="tabular-nums">{streakCount}</span>
            </div>
          </div>
        )}
      </header>

      {/* Scrollable Question + Options Area */}
      <main
        className={`relative z-10 mx-auto w-full max-w-md flex-1 overflow-y-auto px-5 pt-2 custom-scrollbar ${
          isChecked ? "pb-[52dvh]" : "pb-28"
        }`}
      >
        {/* Eyebrow: Course + Module + Q position + non-CBT badge */}
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-semibold text-muted-ink">
            {courseCode} · {activeItem.sectionTitle} ·{" "}
            <span className="tabular-nums text-ink">
              {currentIdx + 1}/{totalQuestions}
            </span>
          </p>
          {courseFormat !== "cbt" && (
            <span className="rounded-full bg-accent-tint px-2.5 py-0.5 text-[10px] font-bold text-ink">
              Practice for learning
            </span>
          )}
        </div>

        {/* Question Stem */}
        <div
          className={`${
            displayQuestionText.length > 250
              ? "max-h-[28dvh] overflow-y-auto pr-1 custom-scrollbar"
              : ""
          }`}
        >
          {isVeryLongPassage && !passageExpanded ? (
            <div className="space-y-2">
              <h1
                className={`font-display font-bold tracking-tight text-ink text-pretty break-words ${questionSizeClass}`}
              >
                <ChemText text={`${displayQuestionText.slice(0, 260)}...`} />
              </h1>
              <button
                type="button"
                onClick={() => setExpandedQuestionIdx(currentIdx)}
                className="text-xs font-bold text-accent"
              >
                Read full question
              </button>
            </div>
          ) : (
            <div className="space-y-1">
              <h1
                className={`font-display font-bold tracking-tight text-ink text-pretty break-words ${questionSizeClass}`}
              >
                {isGermanQuestion(question) ? (
                  renderStemWithBlanks(displayQuestionText)
                ) : (
                  <ChemText text={displayQuestionText} />
                )}
              </h1>
              {isVeryLongPassage && passageExpanded && (
                <button
                  type="button"
                  onClick={() => setExpandedQuestionIdx(null)}
                  className="text-xs font-bold text-muted-ink"
                >
                  Collapse
                </button>
              )}
            </div>
          )}
        </div>

        {/* Quick Study Topic, Flag & Source Pills */}
        {(mode === "tutor" || mode === "exam" || sourcePillLabel) && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {mode === "tutor" && (
              <button
                type="button"
                onClick={handleStudyTopic}
                className="inline-flex items-center gap-1.5 rounded-full border border-accent/25 bg-accent-tint px-3.5 py-1.5 text-xs font-bold text-ink transition-transform active:scale-95"
              >
                <HugeiconsIcon
                  icon={BookOpen01Icon}
                  size={13}
                  className="shrink-0 text-accent"
                />
                <span>Study this topic</span>
              </button>
            )}

            {mode === "exam" && (
              <button
                type="button"
                onClick={handleToggleFlag}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition-transform active:scale-95 ${
                  isCurrentFlagged
                    ? "border-amber-600 bg-amber-500 text-[#14130F]"
                    : "border-hairline bg-chip text-ink"
                }`}
              >
                <HugeiconsIcon icon={Flag02Icon} size={13} className="shrink-0" />
                <span>{isCurrentFlagged ? "Flagged" : "Flag"}</span>
              </button>
            )}

            {sourcePillLabel && (
              <button
                type="button"
                onClick={() => setShowSourceSheet(true)}
                data-squircle className="inline-flex max-w-full items-center gap-2 rounded-[16px] bg-chip px-3.5 py-2 text-left text-xs leading-snug font-semibold text-ink transition-transform active:scale-95"
              >
                <HugeiconsIcon
                  icon={Note01Icon}
                  size={16}
                  className="shrink-0 text-ink/80"
                />
                <span className="min-w-0">{sourcePillLabel}</span>
              </button>
            )}
          </div>
        )}

        {/* MTF Negative Marking Reminder (only when question is MTF) */}
        {isMtfQuestion(question) && (
          <div className="mt-3 flex items-center gap-2 rounded-[14px] bg-accent-tint px-3.5 py-2 text-[11px] font-semibold text-ink">
            <HugeiconsIcon icon={Alert02Icon} size={14} className="shrink-0" />
            <span>
              Negative marking (-0.2 per wrong choice). Tap a choice again to
              skip.
            </span>
          </div>
        )}

        {/* Options / Answer Area */}
        <div className="mt-5 space-y-2.5">
          {isGermanQuestion(question) ? (
            <GermanQuestionCard
              question={question}
              value={typeof selectedAnswer === "string" ? selectedAnswer : ""}
              isChecked={isChecked}
              isCorrect={scoreInfo.isFullyCorrect}
              onChange={setGermanAnswer}
              onSubmit={() => {
                if (mode === "tutor") void checkCurrentAnswer();
                else goNext();
              }}
            />
          ) : !isMtfQuestion(question) ? (
            question.options.map((opt, idx) => (
              <OptionCard
                key={`${currentIdx}-${idx}-${opt.slice(0, 20)}`}
                letter={String.fromCharCode(65 + idx)}
                text={opt}
                isSelected={selectedAnswer === opt}
                isCorrectOpt={opt === question.correct}
                isChecked={isChecked}
                onSelect={() => selectMcqOption(opt)}
              />
            ))
          ) : (
            <MtfQuestionCard
              question={question}
              selectedAnswer={
                selectedAnswer && typeof selectedAnswer === "object"
                  ? (selectedAnswer as MtfAnswerMap)
                  : undefined
              }
              isChecked={isChecked}
              onSelect={selectMtfOption}
            />
          )}
        </div>

        {/* Exam mode previous / question map / next row */}
        {mode === "exam" && (
          <div className="mt-6 space-y-2.5">
            <div className="flex items-center justify-between gap-2 text-xs font-semibold text-muted-ink">
              <button
                type="button"
                disabled={currentIdx === 0}
                onClick={goPrev}
                className="inline-flex items-center gap-1 rounded-full border border-hairline bg-surface px-3.5 py-2 text-ink transition-transform active:scale-95 disabled:opacity-40"
              >
                <HugeiconsIcon icon={ArrowLeft01Icon} size={14} />
                <span>Previous</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  triggerHaptic("tap", profile?.haptics_enabled ?? true);
                  setShowNavigatorSheet(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-surface-raised px-3.5 py-2 font-bold text-ink tabular-nums transition-transform active:scale-95"
              >
                <span>
                  {currentIdx + 1}/{totalQuestions}
                </span>
                <span className="text-muted-ink">·</span>
                <span className="text-accent">Map</span>
              </button>

              <button
                type="button"
                disabled={currentIdx >= totalQuestions - 1}
                onClick={goNext}
                className="inline-flex items-center gap-1 rounded-full border border-hairline bg-surface px-3.5 py-2 text-ink transition-transform active:scale-95 disabled:opacity-40"
              >
                <span>Next</span>
                <HugeiconsIcon icon={ArrowRight01Icon} size={14} />
              </button>
            </div>

            <div className="flex justify-center">
              <button
                type="button"
                disabled={isFinalizing}
                onClick={finalizeSession}
                className="rounded-full px-3 py-1 text-[11px] font-bold text-muted-ink transition-colors hover:text-ink disabled:opacity-50"
              >
                {isFinalizing ? "Finishing..." : "Finish early"}
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Pinned Bottom Glass Action Bar (when FeedbackSheet is not open) */}
      {!isChecked && (
        <div className="fixed bottom-0 left-0 right-0 z-20 mx-auto w-full max-w-md px-5 pb-6 pt-3">
          <div
            className="pointer-events-none absolute inset-x-4 -bottom-2 -z-10 h-20 rounded-full blur-2xl opacity-50"
            style={{ background: "var(--accent-glow)" }}
            aria-hidden="true"
          />
          <div className="glass-light rounded-full p-2">
            {mode === "tutor" ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={currentIdx === 0}
                  onClick={goPrev}
                  aria-label="Previous question"
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-hairline bg-surface-raised text-ink transition-transform active:scale-95 disabled:opacity-40"
                >
                  <HugeiconsIcon icon={ArrowLeft01Icon} size={18} />
                </button>

                <motion.button
                  type="button"
                  whileTap={scoreInfo.isAnswered ? { scale: 0.97 } : undefined}
                  disabled={!scoreInfo.isAnswered}
                  onClick={checkCurrentAnswer}
                  className="accent-transition flex-1 rounded-full bg-accent py-3.5 text-[15px] font-bold text-on-accent shadow-sm disabled:opacity-45"
                >
                  Check
                </motion.button>

                <button
                  type="button"
                  disabled={currentIdx >= totalQuestions - 1}
                  onClick={goNext}
                  aria-label="Next question"
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-hairline bg-surface-raised text-ink transition-transform active:scale-95 disabled:opacity-40"
                >
                  <HugeiconsIcon icon={ArrowRight01Icon} size={18} />
                </button>
              </div>
            ) : (
              <motion.button
                type="button"
                disabled={isFinalizing}
                whileTap={isFinalizing ? undefined : { scale: 0.97 }}
                onClick={goNext}
                className="accent-transition flex w-full items-center justify-center gap-1.5 rounded-full bg-accent py-3.5 text-[15px] font-bold text-on-accent shadow-sm disabled:opacity-50"
              >
                <span>
                  {isFinalizing
                    ? "Submitting..."
                    : currentIdx === totalQuestions - 1
                      ? "Submit"
                      : "Next"}
                </span>
                <HugeiconsIcon icon={ArrowRight01Icon} size={16} />
              </motion.button>
            )}
          </div>
        </div>
      )}

      {/* Floating Feedback Sheet (Tutor Mode after Check) */}
      <AnimatePresence>
        {isChecked && (
          <FeedbackSheet
            feedback={feedbackMap[currentIdx]}
            isLoading={loadingFeedbackIdx === currentIdx}
            isCorrect={scoreInfo.isFullyCorrect}
            onContinue={goNext}
            onPrev={goPrev}
            canGoPrev={currentIdx > 0}
            onStudyTopic={handleStudyTopic}
          />
        )}
      </AnimatePresence>

      {/* Source Detail Draggable Sheet */}
      <AnimatePresence>
        {showSourceSheet && sources.length > 0 && (
          <SourceDetailSheet
            sources={sources}
            sectionTitle={activeItem.sectionTitle}
            onClose={() => setShowSourceSheet(false)}
            onStudyTopic={() => {
              setShowSourceSheet(false);
              handleStudyTopic();
            }}
          />
        )}
      </AnimatePresence>

      {/* Exam Question Navigator Sheet */}
      <AnimatePresence>
        {mode === "exam" && showNavigatorSheet && (
          <ExamNavigatorSheet
            totalQuestions={totalQuestions}
            currentIdx={currentIdx}
            userAnswers={userAnswers}
            flaggedMap={flaggedMap}
            isFinalizing={isFinalizing}
            onSelectQuestion={(idx) => {
              triggerHaptic("tap", profile?.haptics_enabled ?? true);
              setCurrentIdx(idx);
            }}
            onFinishExam={() => {
              setShowNavigatorSheet(false);
              finalizeSession();
            }}
            onClose={() => setShowNavigatorSheet(false)}
          />
        )}
      </AnimatePresence>

      {/* Free daily 15-question gentle gate */}
      <AnimatePresence>
        {hitFreeDailyLimit && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-5 backdrop-blur-xs"
          >
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              role="dialog"
              aria-modal="true"
              data-squircle className="w-full max-w-sm space-y-3.5 rounded-[28px] border border-accent/35 bg-surface-raised p-6 text-center text-ink shadow-2xl"
            >
              <span className="inline-block rounded-full bg-accent-tint px-3.5 py-1 text-[11px] font-extrabold text-ink">
                10 / 10 free questions used today
              </span>
              <h2 className="font-display text-2xl leading-tight font-extrabold text-ink">
                Don&apos;t stop while you&apos;re locked in!
              </h2>
              <p className="text-xs leading-relaxed text-muted-ink">
                You&apos;ve hit today&apos;s 10-question free cap. Exams don&apos;t wait for tomorrow - unlock Sability Pro now and keep going with zero limits.
              </p>
              <div className="space-y-1.5 rounded-[16px] border border-hairline bg-paper p-3.5 text-left text-xs font-bold text-ink">
                <p className="flex items-center gap-2">
                  <span className="text-accent">✓</span>
                  <span>Unlimited past questions &amp; timed mocks</span>
                </p>
                <p className="flex items-center gap-2">
                  <span className="text-accent">✓</span>
                  <span>AI Tutor explanations &amp; Study Mode</span>
                </p>
                <p className="flex items-center gap-2">
                  <span className="text-accent">✓</span>
                  <span>Ad-free, offline-ready · from ₦1,500 one-time</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => router.push("/subscription")}
                className="accent-transition w-full rounded-full bg-accent py-3.5 text-sm font-extrabold text-on-accent shadow-sm transition-transform active:scale-[0.98]"
              >
                Unlock Unlimited Pro Now
              </button>
              <button
                type="button"
                onClick={() => router.push("/subscription?ask=1")}
                className="block w-full rounded-full border border-hairline bg-paper py-2.5 text-xs font-extrabold text-ink transition-colors hover:bg-chip"
              >
                Ask Mum, Dad or Sponsor to Pay
              </button>
              <button
                type="button"
                onClick={() => router.replace("/")}
                className="w-full py-1 text-[11px] font-medium text-muted-ink/75 hover:text-ink"
              >
                Wait until tomorrow
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function QuizPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-[100dvh] items-center justify-center bg-paper text-ink">
          <HugeiconsIcon
            icon={Loading03Icon}
            size={28}
            className="animate-spin text-accent"
          />
        </main>
      }
    >
      <QuizWorkspace />
    </Suspense>
  );
}
