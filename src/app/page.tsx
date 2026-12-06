"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/components/AuthProvider";
import { ThemeToggle } from "@/components/ThemeToggle";
import type { CourseSection, CourseSummary } from "@/types/quiz";
import {
  BrainCircuit,
  Play,
  BookOpen,
  GraduationCap,
  AlertTriangle,
  Sparkles,
  Clock,
  Layers,
  LogOut,
  Loader2,
  CheckCircle2,
  NotebookPen,
  ShieldCheck,
} from "lucide-react";

const COURSE_TITLE_OVERRIDES: Record<string, string> = {
  "BCH 301": "Carbohydrate Metabolism",
  "BCH 201": "Biochemistry",
  "INCOURSE 01": "MCQ & MTF 01",
  "INCOURSE 02": "MCQ & MTF 02",
};

const DURATION_OPTIONS = [30, 45, 60, 90, 120];

function getSuggestedMinutes(questionCount: number): number {
  if (questionCount <= 40) return 30;
  if (questionCount <= 75) return 45;
  if (questionCount <= 120) return 60;
  return 120;
}

function GoogleIcon() {
  return (
    <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
      />
    </svg>
  );
}

export default function HomePage() {
  const router = useRouter();
  const {
    user,
    loading: authLoading,
    firstName,
    fullName,
    avatarUrl,
    authError,
    signInWithGoogle,
    signOut,
  } = useAuth();

  const [courses, setCourses] = useState<CourseSummary[]>([]);
  const [loadingCourses, setLoadingCourses] = useState(true);
  const [coursesError, setCoursesError] = useState<string | null>(null);

  const [selectedCourseCode, setSelectedCourseCode] = useState<string>("");
  const [mode, setMode] = useState<"tutor" | "exam">("tutor");
  const [examMinutes, setExamMinutes] = useState<number>(60);
  const [isSigningIn, setIsSigningIn] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadCourses() {
      setLoadingCourses(true);
      setCoursesError(null);

      const { data, error } = await supabase
        .from("course_sections")
        .select("id, course_code, section_title, questions")
        .order("id", { ascending: true });

      if (!active) return;

      if (error) {
        setCoursesError(error.message);
        setLoadingCourses(false);
        return;
      }

      const grouped = new Map<string, CourseSummary>();
      (data as CourseSection[] | null)?.forEach((sec) => {
        const qs = Array.isArray(sec.questions) ? sec.questions : [];
        const secHasMtf = qs.some((q) => q.type === "mtf");
        const secHasMcq = qs.some((q) => !q.type || q.type === "mcq");

        const existing = grouped.get(sec.course_code);
        if (existing) {
          existing.sectionCount += 1;
          existing.questionCount += qs.length;
          existing.hasMtf = existing.hasMtf || secHasMtf;
          existing.hasMcq = existing.hasMcq || secHasMcq;
          existing.modules.push(sec.section_title);
        } else {
          grouped.set(sec.course_code, {
            code: sec.course_code,
            title: COURSE_TITLE_OVERRIDES[sec.course_code] || sec.section_title,
            sectionCount: 1,
            questionCount: qs.length,
            hasMtf: secHasMtf,
            hasMcq: secHasMcq,
            modules: [sec.section_title],
          });
        }
      });

      const list = Array.from(grouped.values()).sort((a, b) => {
        if (a.code === "BCH 301") return -1;
        if (b.code === "BCH 301") return 1;
        return a.code.localeCompare(b.code);
      });

      setCourses(list);
      if (list.length > 0) {
        setSelectedCourseCode((prev) => {
          const code = prev || list[0].code;
          const chosen = list.find((c) => c.code === code) || list[0];
          setExamMinutes(getSuggestedMinutes(chosen.questionCount));
          return code;
        });
      }
      setLoadingCourses(false);
    }

    loadCourses();
    return () => {
      active = false;
    };
  }, []);

  const selectedCourse =
    courses.find((c) => c.code === selectedCourseCode) || null;

  const handleSelectCourse = (course: CourseSummary) => {
    setSelectedCourseCode(course.code);
    setExamMinutes(getSuggestedMinutes(course.questionCount));
  };

  const handleGoogleSignIn = async () => {
    setIsSigningIn(true);
    await signInWithGoogle();
    setIsSigningIn(false);
  };

  const handleStart = () => {
    if (!user || !selectedCourse) return;
    const params = new URLSearchParams({
      course: selectedCourse.code,
      title: selectedCourse.title,
      mode,
      duration: String(examMinutes),
    });
    router.push(`/quiz?${params.toString()}`);
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-border/80 bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/20">
              <BrainCircuit size={20} strokeWidth={2.2} />
            </div>
            <div>
              <span className="text-base font-bold tracking-tight text-foreground">
                Quizzy
              </span>
              <span className="ml-2 hidden rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground sm:inline-block">
                CBT Studio
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {user && (
              <div className="flex items-center gap-2 rounded-xl border border-border bg-card py-1 pl-1.5 pr-2.5">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={fullName}
                    referrerPolicy="no-referrer"
                    className="h-7 w-7 rounded-lg object-cover"
                  />
                ) : (
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/15 text-xs font-bold text-primary">
                    {firstName.charAt(0).toUpperCase()}
                  </div>
                )}
                <span className="hidden max-w-[140px] truncate text-xs font-semibold text-foreground sm:inline">
                  {fullName}
                </span>
                <button
                  type="button"
                  onClick={signOut}
                  title="Sign out"
                  className="ml-1 rounded-lg p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <LogOut size={14} />
                </button>
              </div>
            )}
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center px-4 py-10 sm:px-6 md:py-14">
        {authLoading ? (
          <div className="flex flex-col items-center justify-center py-24 text-muted-foreground">
            <Loader2 size={28} className="animate-spin text-primary mb-3" />
            <p className="text-sm font-medium">Loading your Quizzy workspace...</p>
          </div>
        ) : !user ? (
          /* Google Sign-In Gate */
          <div className="mx-auto w-full max-w-md">
            <div className="rounded-3xl border border-border bg-card p-8 sm:p-10 shadow-xl shadow-black/5">
              <div className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary ring-1 ring-primary/20">
                <BrainCircuit size={30} strokeWidth={2} />
              </div>

              <div className="text-center mb-8">
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
                  Welcome to Quizzy
                </h1>
                <p className="mt-2.5 text-sm text-muted-foreground leading-relaxed">
                  Sign in with Google to unlock scaffolded learning-order tests,
                  personalized mentor explanations, and realistic CBT exam mode.
                </p>
              </div>

              <div className="space-y-3 mb-7">
                <div className="flex items-start gap-3 rounded-xl bg-muted/60 p-3.5 text-left">
                  <Sparkles size={17} className="text-primary shrink-0 mt-0.5" />
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    <strong className="text-foreground font-semibold">
                      Personal Academic Companion:
                    </strong>{" "}
                    Feedback addresses you by name with warm, crystal-clear
                    explanations worth jotting down.
                  </p>
                </div>
                <div className="flex items-start gap-3 rounded-xl bg-muted/60 p-3.5 text-left">
                  <Layers size={17} className="text-primary shrink-0 mt-0.5" />
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    <strong className="text-foreground font-semibold">
                      Stacked Knowledge Order:
                    </strong>{" "}
                    Tutor Mode walks you through topics sequentially so every
                    question builds on the last.
                  </p>
                </div>
              </div>

              {authError && (
                <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs text-rose-600 dark:text-rose-400">
                  <AlertTriangle size={16} className="shrink-0 mt-0.5" />
                  <span>{authError}</span>
                </div>
              )}

              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={isSigningIn}
                className="flex w-full items-center justify-center gap-3 rounded-xl border border-border bg-foreground px-5 py-3.5 text-sm font-semibold text-background shadow-sm transition-all hover:opacity-90 active:scale-[0.99] disabled:opacity-60"
              >
                {isSigningIn ? (
                  <Loader2 size={18} className="animate-spin" />
                ) : (
                  <GoogleIcon />
                )}
                <span>Continue with Google</span>
              </button>

              <p className="mt-5 flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground">
                <ShieldCheck size={13} className="text-primary" />
                Secured via Supabase Google Authentication
              </p>
            </div>
          </div>
        ) : (
          /* Signed-In Dashboard Portal */
          <div className="space-y-8">
            {/* Greeting Header */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary mb-3">
                  <NotebookPen size={13} />
                  <span>Grab a notebook — interactive session ready</span>
                </div>
                <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-foreground">
                  Ready to excel, {firstName}?
                </h1>
                <p className="mt-1.5 text-sm sm:text-base text-muted-foreground">
                  Pick your course and choose between scaffolded Tutor Mode or a
                  timed CBT Exam simulation.
                </p>
              </div>
            </div>

            {/* Step 1: Course Selection */}
            <section className="space-y-3.5">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground">
                  <BookOpen size={14} className="text-primary" />
                  1. Select Course
                </h2>
                {!loadingCourses && (
                  <span className="text-xs text-muted-foreground">
                    {courses.length} {courses.length === 1 ? "course" : "courses"} available
                  </span>
                )}
              </div>

              {loadingCourses ? (
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  {[1, 2, 3, 4].map((i) => (
                    <div
                      key={i}
                      className="h-32 animate-pulse rounded-2xl border border-border bg-card p-5"
                    />
                  ))}
                </div>
              ) : coursesError ? (
                <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-5 text-sm text-rose-600 dark:text-rose-400">
                  Could not load courses from Supabase: {coursesError}
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  {courses.map((course) => {
                    const isSelected = course.code === selectedCourseCode;
                    return (
                      <button
                        key={course.code}
                        type="button"
                        onClick={() => handleSelectCourse(course)}
                        className={`group relative flex flex-col justify-between rounded-2xl border p-5 text-left transition-all ${
                          isSelected
                            ? "border-primary bg-primary/[0.06] ring-1 ring-primary shadow-sm"
                            : "border-border bg-card hover:border-primary/40 hover:bg-muted/40"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="flex items-center gap-2">
                              <span
                                className={`text-xs font-extrabold uppercase tracking-wider ${
                                  isSelected ? "text-primary" : "text-muted-foreground"
                                }`}
                              >
                                {course.code}
                              </span>
                              {course.code === "BCH 301" && (
                                <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-bold text-primary">
                                  New
                                </span>
                              )}
                            </div>
                            <h3 className="mt-1 text-lg font-bold text-foreground">
                              {course.title}
                            </h3>
                          </div>

                          <div
                            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-colors ${
                              isSelected
                                ? "border-primary bg-primary text-primary-foreground"
                                : "border-border bg-background"
                            }`}
                          >
                            {isSelected && <CheckCircle2 size={14} />}
                          </div>
                        </div>

                        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                          <span className="rounded-lg bg-muted px-2.5 py-1 font-semibold text-foreground">
                            {course.questionCount} questions
                          </span>
                          {course.sectionCount > 1 && (
                            <span className="rounded-lg bg-muted px-2.5 py-1 font-medium">
                              {course.sectionCount} stacked modules
                            </span>
                          )}
                          {course.hasMcq && (
                            <span className="rounded-lg border border-border px-2 py-0.5 text-[11px] font-semibold">
                              MCQ
                            </span>
                          )}
                          {course.hasMtf && (
                            <span className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-400">
                              MTF (-0.2)
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Step 2: Study Mode Selection */}
            <section className="space-y-3.5">
              <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground">
                <GraduationCap size={15} className="text-primary" />
                2. Choose Mode
              </h2>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                {/* Tutor Mode */}
                <button
                  type="button"
                  onClick={() => setMode("tutor")}
                  className={`flex flex-col rounded-2xl border p-5 text-left transition-all ${
                    mode === "tutor"
                      ? "border-primary bg-primary/[0.06] ring-1 ring-primary shadow-sm"
                      : "border-border bg-card hover:border-primary/40 hover:bg-muted/40"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-sm font-bold text-foreground">
                      <Sparkles size={16} className="text-primary" />
                      Interactive Tutor Mode
                    </span>
                    <span className="rounded-full bg-primary/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary">
                      Untimed
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                    Questions follow <strong className="text-foreground">stacked learning order</strong>.
                    Get instant right/wrong grading, warm mentor feedback addressed to{" "}
                    <strong className="text-foreground">{firstName}</strong>, and key pearls to jot down.
                  </p>
                </button>

                {/* Strict Exam Mode */}
                <button
                  type="button"
                  onClick={() => setMode("exam")}
                  className={`flex flex-col rounded-2xl border p-5 text-left transition-all ${
                    mode === "exam"
                      ? "border-rose-500/70 bg-rose-500/[0.06] ring-1 ring-rose-500/70 shadow-sm"
                      : "border-border bg-card hover:border-rose-500/40 hover:bg-muted/40"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-sm font-bold text-foreground">
                      <Clock size={16} className="text-rose-500" />
                      Strict CBT Exam Mode
                    </span>
                    <span className="rounded-full bg-rose-500/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                      {examMinutes} mins
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                    Authentic timed exam simulation with auto-save, flag-for-review,
                    auto-submit at 00:00, and a complete post-exam analytics breakdown.
                  </p>
                </button>
              </div>

              {/* Exam Duration Picker */}
              {mode === "exam" && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card px-5 py-3.5">
                  <span className="text-xs font-semibold text-muted-foreground">
                    Exam Timer Duration:
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {DURATION_OPTIONS.map((mins) => (
                      <button
                        key={mins}
                        type="button"
                        onClick={() => setExamMinutes(mins)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
                          examMinutes === mins
                            ? "bg-foreground text-background shadow-sm"
                            : "bg-muted text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {mins}m
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </section>

            {/* Conditional MTF Negative Marking Warning */}
            {selectedCourse?.hasMtf && (
              <div className="flex items-start gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4">
                <AlertTriangle
                  size={18}
                  className="text-amber-600 dark:text-amber-400 shrink-0 mt-0.5"
                />
                <div className="text-xs leading-relaxed text-amber-800 dark:text-amber-300">
                  <strong className="font-bold">
                    Medical Standard Negative Marking Active:
                  </strong>{" "}
                  {selectedCourse.code} includes Multiple True/False (MTF) items where
                  each wrong statement deducts <span className="font-bold">-0.2</span>{" "}
                  (floored at 0 per question). If you&apos;re unsure of a statement, skip it!
                </div>
              </div>
            )}

            {/* Launch CTA */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 rounded-2xl border border-border bg-card p-5">
              <div className="text-center sm:text-left">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Selected Session
                </p>
                <p className="text-sm font-bold text-foreground mt-0.5">
                  {selectedCourse
                    ? `${selectedCourse.code} · ${selectedCourse.title} (${
                        mode === "tutor" ? "Tutor Mode · Learning Order" : `Strict Exam · ${examMinutes}m`
                      })`
                    : "Choose a course above"}
                </p>
              </div>
              <button
                type="button"
                onClick={handleStart}
                disabled={!selectedCourse}
                className="flex w-full sm:w-auto items-center justify-center gap-2.5 rounded-xl bg-primary px-7 py-3.5 text-sm font-bold text-primary-foreground shadow-lg shadow-primary/20 transition-all hover:opacity-95 active:scale-[0.98] disabled:opacity-50"
              >
                <Play size={17} fill="currentColor" />
                <span>
                  {mode === "tutor" ? "Start Tutor Session" : "Begin CBT Exam"}
                </span>
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
