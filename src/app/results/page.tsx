"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import { ThemeToggle } from "@/components/ThemeToggle";
import {
  isMtfQuestion,
  scoreQuestion,
  type CourseSection,
  type MtfAnswerMap,
  type UserAnswerValue,
} from "@/types/quiz";
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  BrainCircuit,
  CheckCircle2,
  Loader2,
  RotateCcw,
  Search,
  XCircle,
} from "lucide-react";

interface SavedReviewPayload {
  courseCode: string;
  courseTitle: string;
  mode: "tutor" | "exam";
  studentName: string;
  sections: CourseSection[];
  userAnswers: Record<number, UserAnswerValue>;
  completedAt: string;
}

type ReviewFilter = "all" | "incorrect" | "correct" | "unanswered";

function ResultsDashboard() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { firstName } = useAuth();

  const urlCourse = searchParams.get("course") || "";
  const urlTitle = searchParams.get("title") || "";
  const urlMode = searchParams.get("mode") === "exam" ? "exam" : "tutor";
  const urlScore = parseFloat(searchParams.get("score") || "0") || 0;
  const urlTotal = parseInt(searchParams.get("total") || "0", 10) || 0;

  const [reviewData, setReviewData] = useState<SavedReviewPayload | null>(null);
  const [filter, setFilter] = useState<ReviewFilter>("all");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const raw = localStorage.getItem("quizzy_lastReview");
    if (raw) {
      try {
        setReviewData(JSON.parse(raw) as SavedReviewPayload);
      } catch {
        // Ignore malformed localStorage
      }
    }
  }, []);

  const studentName = firstName || reviewData?.studentName || "Scholar";
  const courseCode = urlCourse || reviewData?.courseCode || "Quizzy";
  const courseTitle = urlTitle || reviewData?.courseTitle || "Study Report";
  const mode = reviewData?.mode || urlMode;

  const flatItems = useMemo(() => {
    if (!reviewData?.sections) return [];
    const out: {
      globalIndex: number;
      sectionTitle: string;
      question: CourseSection["questions"][number];
      answer: UserAnswerValue | undefined;
      result: ReturnType<typeof scoreQuestion>;
    }[] = [];

    let g = 0;
    reviewData.sections.forEach((sec) => {
      sec.questions.forEach((q) => {
        const answer = reviewData.userAnswers[g];
        out.push({
          globalIndex: g,
          sectionTitle: sec.section_title,
          question: q,
          answer,
          result: scoreQuestion(q, answer),
        });
        g++;
      });
    });
    return out;
  }, [reviewData]);

  const moduleBreakdown = useMemo(() => {
    if (!reviewData?.sections || reviewData.sections.length <= 1) return [];
    let offset = 0;
    return reviewData.sections.map((sec) => {
      let earned = 0;
      sec.questions.forEach((q, idx) => {
        earned += scoreQuestion(q, reviewData.userAnswers[offset + idx]).earned;
      });
      offset += sec.questions.length;
      const pct =
        sec.questions.length > 0
          ? Math.round((earned / sec.questions.length) * 100)
          : 0;
      return {
        id: sec.id,
        title: sec.section_title,
        earned,
        total: sec.questions.length,
        pct,
      };
    });
  }, [reviewData]);

  const total = flatItems.length || urlTotal;
  const earnedScore =
    flatItems.length > 0
      ? Number(
          flatItems.reduce((acc, item) => acc + item.result.earned, 0).toFixed(2)
        )
      : urlScore;
  const percentage = total > 0 ? Math.round((earnedScore / total) * 100) : 0;

  const fullyCorrectCount = flatItems.filter((i) => i.result.isFullyCorrect).length;
  const unansweredCount = flatItems.filter((i) => !i.result.isAnswered).length;
  const incorrectCount = flatItems.filter(
    (i) => i.result.isAnswered && !i.result.isFullyCorrect
  ).length;

  const filteredItems = useMemo(() => {
    return flatItems.filter((item) => {
      if (filter === "correct") return item.result.isFullyCorrect;
      if (filter === "unanswered") return !item.result.isAnswered;
      if (filter === "incorrect")
        return item.result.isAnswered && !item.result.isFullyCorrect;
      return true;
    });
  }, [flatItems, filter]);

  let grade = "F";
  let verdict = `Keep your head up, ${studentName} — review the missed concepts below, jot down the key rules, and watch your score jump next round.`;
  let gradeColor = "text-rose-600 dark:text-rose-400 bg-rose-500/10 border-rose-500/25";
  let ringStroke = "#f43f5e";

  if (percentage >= 80) {
    grade = "A";
    verdict = `Outstanding distinction, ${studentName}! You've built a rock-solid command of this material.`;
    gradeColor = "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/25";
    ringStroke = "#10b981";
  } else if (percentage >= 65) {
    grade = "B";
    verdict = `Strong performance, ${studentName}! Review the few questions you missed below to push straight into distinction.`;
    gradeColor = "text-blue-600 dark:text-blue-400 bg-blue-500/10 border-blue-500/25";
    ringStroke = "#3b82f6";
  } else if (percentage >= 50) {
    grade = "C";
    verdict = `Solid pass, ${studentName} — you're halfway to mastery. Focus on the missed items below and jot down the patterns.`;
    gradeColor = "text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/25";
    ringStroke = "#f59e0b";
  }

  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (percentage / 100) * circumference;

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <BrainCircuit size={20} />
            </div>
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-primary">
                Quizzy Report
              </p>
              <p className="text-sm font-bold text-foreground">
                {courseCode} · {courseTitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            <button
              type="button"
              onClick={() => router.push("/")}
              className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 py-2 text-xs font-bold text-foreground hover:bg-muted"
            >
              <ArrowLeft size={14} />
              <span>Portal</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 space-y-8">
        {/* Top Hero Summary Grid */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Score Gauge Card */}
          <div className="lg:col-span-5 rounded-2xl border border-border bg-card p-6 sm:p-8 flex flex-col items-center text-center shadow-sm">
            <span className="rounded-full bg-muted px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-5">
              {mode === "exam" ? "CBT Exam Result" : "Tutor Session Summary"}
            </span>

            <div className="relative flex items-center justify-center mb-5">
              <svg className="h-36 w-36 -rotate-90" viewBox="0 0 128 128">
                <circle
                  cx="64"
                  cy="64"
                  r={radius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="10"
                  className="text-muted"
                />
                <circle
                  cx="64"
                  cy="64"
                  r={radius}
                  fill="none"
                  stroke={ringStroke}
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                  className="transition-all duration-700"
                />
              </svg>
              <div className="absolute flex flex-col items-center">
                <span className="text-3xl font-extrabold tabular-nums text-foreground">
                  {percentage}%
                </span>
                <span className="text-xs font-semibold text-muted-foreground tabular-nums">
                  {earnedScore} / {total}
                </span>
              </div>
            </div>

            <div
              className={`mb-4 inline-flex items-center gap-1.5 rounded-full border px-4 py-1 text-xs font-extrabold uppercase tracking-wider ${gradeColor}`}
            >
              Grade {grade}
            </div>

            <p className="text-sm text-muted-foreground leading-relaxed mb-6">
              {verdict}
            </p>

            <div className="flex w-full gap-3">
              <button
                type="button"
                onClick={() =>
                  router.push(
                    `/quiz?course=${encodeURIComponent(courseCode)}&title=${encodeURIComponent(courseTitle)}&mode=${mode}`
                  )
                }
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-xs font-bold text-primary-foreground hover:opacity-95"
              >
                <RotateCcw size={14} />
                <span>Retake</span>
              </button>
              <button
                type="button"
                onClick={() => router.push("/")}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-border bg-background px-4 py-3 text-xs font-bold text-foreground hover:bg-muted"
              >
                <ArrowLeft size={14} />
                <span>All Courses</span>
              </button>
            </div>
          </div>

          {/* Right Column: Stat Cards + Module Breakdown */}
          <div className="lg:col-span-7 flex flex-col gap-5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-2xl border border-border bg-card p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  Net Score
                </p>
                <p className="mt-1.5 text-2xl font-extrabold tabular-nums text-foreground">
                  {earnedScore}
                </p>
              </div>
              <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.06] p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                  Fully Correct
                </p>
                <p className="mt-1.5 text-2xl font-extrabold tabular-nums text-emerald-600 dark:text-emerald-400">
                  {fullyCorrectCount}
                </p>
              </div>
              <div className="rounded-2xl border border-rose-500/25 bg-rose-500/[0.06] p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-400">
                  Missed / Partial
                </p>
                <p className="mt-1.5 text-2xl font-extrabold tabular-nums text-rose-600 dark:text-rose-400">
                  {incorrectCount}
                </p>
              </div>
              <div className="rounded-2xl border border-amber-500/25 bg-amber-500/[0.06] p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                  Unanswered
                </p>
                <p className="mt-1.5 text-2xl font-extrabold tabular-nums text-amber-600 dark:text-amber-400">
                  {unansweredCount}
                </p>
              </div>
            </div>

            {/* Module-by-module mastery (when multi-section course like BCH 301) */}
            {moduleBreakdown.length > 0 && (
              <div className="rounded-2xl border border-border bg-card p-5 shadow-sm flex-1">
                <h2 className="mb-4 text-xs font-extrabold uppercase tracking-widest text-muted-foreground">
                  Module-by-Module Mastery
                </h2>
                <div className="space-y-3.5">
                  {moduleBreakdown.map((mod, i) => (
                    <div key={mod.id} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-foreground">
                          Module {i + 1}: {mod.title}
                        </span>
                        <span className="font-bold tabular-nums text-muted-foreground">
                          {mod.earned.toFixed(1)}/{mod.total} ({mod.pct}%)
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            mod.pct >= 70
                              ? "bg-emerald-500"
                              : mod.pct >= 50
                                ? "bg-amber-500"
                                : "bg-rose-500"
                          }`}
                          style={{ width: `${mod.pct}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Full Filterable Review Log */}
        {flatItems.length > 0 && (
          <section className="rounded-2xl border border-border bg-card p-5 sm:p-7 shadow-sm">
            <div className="mb-6 flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="flex items-center gap-2 text-base font-bold text-foreground">
                  <Search size={17} className="text-primary" />
                  <span>Question-by-Question Review</span>
                </h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  Filter by missed or skipped items to sharpen your notes.
                </p>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { key: "all", label: `All (${flatItems.length})` },
                    { key: "incorrect", label: `Missed (${incorrectCount})` },
                    { key: "correct", label: `Correct (${fullyCorrectCount})` },
                    { key: "unanswered", label: `Skipped (${unansweredCount})` },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setFilter(tab.key)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                      filter === tab.key
                        ? "bg-foreground text-background"
                        : "bg-muted text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {filteredItems.length === 0 ? (
              <p className="py-10 text-center text-sm text-muted-foreground">
                No questions in this filter category.
              </p>
            ) : (
              <div className="space-y-5">
                {filteredItems.map(({ globalIndex, sectionTitle, question: q, answer, result }) => {
                  const isMtf = isMtfQuestion(q);
                  const cardBorder = result.isFullyCorrect
                    ? "border-emerald-500/30 bg-emerald-500/[0.03]"
                    : !result.isAnswered
                      ? "border-amber-500/30 bg-amber-500/[0.03]"
                      : "border-rose-500/30 bg-rose-500/[0.03]";

                  return (
                    <div
                      key={globalIndex}
                      className={`rounded-xl border p-4 sm:p-5 ${cardBorder}`}
                    >
                      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="flex h-6 w-6 items-center justify-center rounded-md border border-border bg-background text-xs font-bold tabular-nums">
                            {globalIndex + 1}
                          </span>
                          <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                            {sectionTitle}
                          </span>
                        </div>
                        <span className="text-xs font-bold tabular-nums text-foreground">
                          +{result.earned.toFixed(2)} / 1.00
                        </span>
                      </div>

                      <h3 className="mb-4 text-sm sm:text-base font-semibold leading-relaxed text-foreground">
                        {q.question}
                      </h3>

                      {!isMtf ? (
                        <div className="space-y-2 rounded-xl border border-border/70 bg-background/70 p-3.5 text-sm">
                          <div className="flex items-start gap-2">
                            {result.isFullyCorrect ? (
                              <CheckCircle2
                                size={16}
                                className="mt-0.5 shrink-0 text-emerald-500"
                              />
                            ) : !result.isAnswered ? (
                              <AlertCircle
                                size={16}
                                className="mt-0.5 shrink-0 text-amber-500"
                              />
                            ) : (
                              <XCircle
                                size={16}
                                className="mt-0.5 shrink-0 text-rose-500"
                              />
                            )}
                            <div>
                              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                                Your Answer
                              </span>
                              <p
                                className={`font-semibold ${
                                  result.isFullyCorrect
                                    ? "text-emerald-600 dark:text-emerald-400"
                                    : !result.isAnswered
                                      ? "text-amber-600 dark:text-amber-400"
                                      : "text-rose-600 dark:text-rose-400"
                                }`}
                              >
                                {typeof answer === "string"
                                  ? answer
                                  : "No answer selected"}
                              </p>
                            </div>
                          </div>

                          {!result.isFullyCorrect && (
                            <div className="flex items-start gap-2 border-t border-border/60 pt-2">
                              <CheckCircle2
                                size={16}
                                className="mt-0.5 shrink-0 text-emerald-500"
                              />
                              <div>
                                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                                  Correct Answer
                                </span>
                                <p className="font-semibold text-foreground">
                                  {q.correct}
                                </p>
                              </div>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {q.options.map((stmt, sIdx) => {
                            const pickMap = (
                              answer && typeof answer === "object" ? answer : {}
                            ) as MtfAnswerMap;
                            const uPick = pickMap[sIdx];
                            const cPick = q.correct[sIdx];
                            const right = uPick === cPick;
                            return (
                              <div
                                key={sIdx}
                                className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-lg border p-3 text-xs sm:text-sm ${
                                  right
                                    ? "border-emerald-500/25 bg-emerald-500/10"
                                    : !uPick
                                      ? "border-amber-500/25 bg-amber-500/10"
                                      : "border-rose-500/25 bg-rose-500/10"
                                }`}
                              >
                                <p className="font-medium text-foreground">
                                  {String.fromCharCode(65 + sIdx)}. {stmt}
                                </p>
                                <div className="shrink-0 text-[11px] font-bold">
                                  <span
                                    className={
                                      right
                                        ? "text-emerald-600 dark:text-emerald-400"
                                        : !uPick
                                          ? "text-amber-600 dark:text-amber-400"
                                          : "text-rose-600 dark:text-rose-400"
                                    }
                                  >
                                    You: {uPick || "Skip"}
                                  </span>
                                  {!right && (
                                    <span className="ml-2 text-muted-foreground">
                                      Correct: {cPick}
                                    </span>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {q.explanation && (
                        <div className="mt-4 border-t border-border/60 pt-3.5">
                          <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-primary">
                            <BookOpen size={13} />
                            <span>Explanation</span>
                          </div>
                          <p className="text-xs sm:text-sm leading-relaxed text-muted-foreground whitespace-pre-line">
                            {q.explanation}
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}

export default function ResultsPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-background">
          <Loader2 size={28} className="animate-spin text-primary" />
        </main>
      }
    >
      <ResultsDashboard />
    </Suspense>
  );
}
