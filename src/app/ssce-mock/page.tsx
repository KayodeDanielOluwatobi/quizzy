"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Cancel01Icon,
  CheckmarkCircle02Icon,
  Clock01Icon,
  Flag02Icon,
  Loading03Icon,
  Tick02Icon,
} from "@hugeicons/core-free-icons";
import { useAuth } from "@/components/AuthProvider";
import { ChemText } from "@/components/ChemText";
import { LegalBackButton } from "@/components/LegalBackButton";
import { OptionCard } from "@/components/quiz/OptionCard";
import { CbtCalculatorModal } from "@/components/cbt/CbtCalculatorModal";
import { CbtQuestionMapSheet } from "@/components/cbt/CbtQuestionMapSheet";
import { supabase } from "@/lib/supabase";
import { BILLING_PLANS, formatNgn } from "@/lib/billing";
import { getSecondaryExamFlags } from "@/lib/brand";
import {
  calculateSsceGrade,
  getTheoryQuestionsForSubject,
  type SsceTheoryQuestion,
} from "@/lib/ssceTheoryBank";
import { triggerHaptic } from "@/lib/haptics";
import { track } from "@/lib/telemetry";

type ExamBody = "WAEC" | "NECO";
type PaperFormat = "objective" | "theory" | "full";
type Stage = "setup" | "objective" | "theory" | "result";

interface SsceQuestion {
  id: string;
  examBody: ExamBody;
  subjectCode: string;
  stem: string;
  options: string[];
  correctIndex: number;
  explanation?: string | null;
  sectionInstruction?: string | null;
  examYear?: number | null;
  topic?: string | null;
  imageUrl?: string | null;
}

const LETTERS = ["A", "B", "C", "D", "E"] as const;
const FREE_SSCE_KEY = "sability_ssce_free_mock_used";

const SUBJECT_TITLES: Record<string, string> = {
  ENG: "Use of English",
  MTH: "Mathematics",
  PHY: "Physics",
  CHM: "Chemistry",
  BIO: "Biology",
  ECO: "Economics",
  GOV: "Government",
  COM: "Commerce",
  ACC: "Accounting",
  LIT: "Literature-in-English",
  GEO: "Geography",
  CRS: "CRS",
};

const ORDERED_SUBJECTS = [
  "ENG",
  "MTH",
  "PHY",
  "CHM",
  "BIO",
  "ECO",
  "GOV",
  "COM",
  "ACC",
  "LIT",
  "GEO",
  "CRS",
] as const;

function getQuestionSizeClass(len: number): string {
  if (len <= 120) return "text-[24px] sm:text-[26px] leading-[1.24]";
  if (len <= 240) return "text-[20px] sm:text-[21px] leading-[1.32]";
  if (len <= 380) return "text-[17px] leading-[1.45]";
  return "text-[15.5px] leading-[1.6]";
}

function formatTimer(totalSec: number): string {
  const safe = Math.max(0, totalSec);
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function shuffleArray<T>(items: T[]): T[] {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function SsceMockWorkspace() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const reduceMotion = useReducedMotion();
  const { user, profile, loading } = useAuth();

  const initialBody = useMemo<ExamBody>(() => {
    const qp = (searchParams.get("body") || "").toUpperCase();
    if (qp === "NECO") return "NECO";
    if (qp === "WAEC") return "WAEC";
    const flags = getSecondaryExamFlags(profile?.exam_targets);
    if (flags.neco && !flags.waec) return "NECO";
    return "WAEC";
  }, [searchParams, profile?.exam_targets]);

  const [examBody, setExamBody] = useState<ExamBody>(initialBody);
  const [paperFormat, setPaperFormat] = useState<PaperFormat>("full");
  const [subjectCode, setSubjectCode] = useState<string>("ENG");
  const [stage, setStage] = useState<Stage>("setup");

  const [allQuestions, setAllQuestions] = useState<SsceQuestion[]>([]);
  const [fetching, setFetching] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [objQuestions, setObjQuestions] = useState<SsceQuestion[]>([]);
  const [objIdx, setObjIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [flagged, setFlagged] = useState<Record<string, boolean>>({});
  const [secondsLeft, setSecondsLeft] = useState(30 * 60);
  const [expandedPassageKey, setExpandedPassageKey] = useState<string | null>(null);

  const [theoryQuestions, setTheoryQuestions] = useState<SsceTheoryQuestion[]>([]);
  const [theoryIdx, setTheoryIdx] = useState(0);
  const [theoryNotes, setTheoryNotes] = useState<Record<string, string>>({});
  const [revealedTheoryIds, setRevealedTheoryIds] = useState<Record<string, boolean>>({});
  const [checkedPoints, setCheckedPoints] = useState<Record<string, boolean>>({});

  const [calcOpen, setCalcOpen] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [submitModalOpen, setSubmitModalOpen] = useState(false);
  const [zoomImg, setZoomImg] = useState<string | null>(null);
  const [reviewFilter, setReviewFilter] = useState<"missed" | "flagged" | "all">("missed");

  const [freeUsed, setFreeUsed] = useState(() => {
    if (typeof window === "undefined") return false;
    try {
      return localStorage.getItem(FREE_SSCE_KEY) === "1";
    } catch {
      return false;
    }
  });

  const isPremium = profile?.plan === "premium";
  const haptics = Boolean(profile?.haptics_enabled);

  useEffect(() => {
    if (!loading && !user) router.replace("/");
  }, [loading, user, router]);

  const loadQuestions = useCallback(async () => {
    setFetching(true);
    setLoadError(null);
    const { data, error } = await supabase
      .from("exam_questions")
      .select(
        "id, exam_body, subject_code, stem, options, correct_index, explanation, section_instruction, exam_year, topic, image_url"
      )
      .in("exam_body", ["WAEC", "NECO"])
      .limit(1000);

    if (error) {
      setLoadError("Could not load WAEC/NECO questions right now.");
      setFetching(false);
      return;
    }

    const parsed: SsceQuestion[] = [];
    for (const row of data || []) {
      const opts = Array.isArray(row.options)
        ? row.options.map((o) => String(o)).filter(Boolean)
        : [];
      const corr = Number(row.correct_index);
      if (opts.length < 2 || !Number.isFinite(corr) || corr < 0 || corr >= opts.length) {
        continue;
      }
      const b = String(row.exam_body || "").toUpperCase();
      if (b !== "WAEC" && b !== "NECO") continue;
      parsed.push({
        id: String(row.id),
        examBody: b,
        subjectCode: String(row.subject_code || "").toUpperCase(),
        stem: String(row.stem || ""),
        options: opts,
        correctIndex: corr,
        explanation: row.explanation ? String(row.explanation) : null,
        sectionInstruction: row.section_instruction ? String(row.section_instruction) : null,
        examYear: row.exam_year != null ? Number(row.exam_year) : null,
        topic: row.topic ? String(row.topic) : null,
        imageUrl: row.image_url ? String(row.image_url) : null,
      });
    }
    setAllQuestions(parsed);
    setFetching(false);
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => void loadQuestions(), 0);
    return () => window.clearTimeout(t);
  }, [loadQuestions]);

  const countsByBodySubject = useMemo(() => {
    const map: Record<string, number> = {};
    for (const q of allQuestions) {
      const k = `${q.examBody}:${q.subjectCode}`;
      map[k] = (map[k] || 0) + 1;
    }
    return map;
  }, [allQuestions]);

  const availableSubjects = useMemo(
    () =>
      ORDERED_SUBJECTS.map((code) => ({
        code,
        title: SUBJECT_TITLES[code] || code,
        count: countsByBodySubject[`${examBody}:${code}`] || 0,
        theoryCount: getTheoryQuestionsForSubject(code).length,
      })).filter((s) => {
        if (paperFormat === "objective") return s.count > 0;
        if (paperFormat === "theory") return s.theoryCount > 0;
        return s.count > 0 && s.theoryCount > 0;
      }),
    [countsByBodySubject, examBody, paperFormat]
  );

  const effectiveSubjectCode = availableSubjects.some((s) => s.code === subjectCode)
    ? subjectCode
    : availableSubjects[0]?.code || "ENG";

  useEffect(() => {
    if (stage !== "objective") return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          if (paperFormat === "full") setStage("theory");
          else setStage("result");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [stage, paperFormat]);

  const currentObjQ = objQuestions[objIdx] || null;
  const currentKey = `${effectiveSubjectCode}:${objIdx}`;

  const selectOption = useCallback(
    (optIdx: number) => {
      if (!currentObjQ || optIdx >= currentObjQ.options.length) return;
      triggerHaptic("tap", haptics);
      setAnswers((prev) => ({ ...prev, [currentKey]: optIdx }));
    },
    [currentObjQ, currentKey, haptics]
  );

  const toggleFlag = useCallback(() => {
    triggerHaptic("tap", haptics);
    setFlagged((prev) => ({ ...prev, [currentKey]: !prev[currentKey] }));
  }, [currentKey, haptics]);

  const goPrev = useCallback(() => {
    if (objIdx > 0) setObjIdx((i) => i - 1);
  }, [objIdx]);

  const finishObjective = useCallback(() => {
    setSubmitModalOpen(false);
    if (paperFormat === "full" && theoryQuestions.length > 0) {
      setTheoryIdx(0);
      setStage("theory");
      return;
    }
    if (!isPremium) {
      setFreeUsed(true);
      try {
        localStorage.setItem(FREE_SSCE_KEY, "1");
      } catch {
        // ignore
      }
    }
    setStage("result");
  }, [paperFormat, theoryQuestions.length, isPremium]);

  const goNext = useCallback(() => {
    if (objIdx < objQuestions.length - 1) {
      setObjIdx((i) => i + 1);
    } else {
      setSubmitModalOpen(true);
    }
  }, [objIdx, objQuestions.length]);

  useEffect(() => {
    if (stage !== "objective") return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === "Escape") {
        setCalcOpen(false);
        setMapOpen(false);
        setSubmitModalOpen(false);
        setZoomImg(null);
        return;
      }
      if (calcOpen || mapOpen || submitModalOpen || zoomImg) return;
      const k = e.key.toLowerCase();
      if (k === "a") selectOption(0);
      else if (k === "b") selectOption(1);
      else if (k === "c") selectOption(2);
      else if (k === "d") selectOption(3);
      else if (k === "e") selectOption(4);
      else if (k === "n" || e.key === "ArrowRight") goNext();
      else if (k === "p" || e.key === "ArrowLeft") goPrev();
      else if (k === "r") toggleFlag();
      else if (k === "s") setSubmitModalOpen(true);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [stage, calcOpen, mapOpen, submitModalOpen, zoomImg, selectOption, goNext, goPrev, toggleFlag]);

  const handleStart = () => {
    if (!isPremium && freeUsed) {
      router.push("/subscription");
      return;
    }
    if (availableSubjects.length === 0) return;
    triggerHaptic("tap", haptics);
    const pool = allQuestions.filter(
      (q) => q.examBody === examBody && q.subjectCode === effectiveSubjectCode
    );
    const chosenObj = paperFormat === "theory" ? [] : shuffleArray(pool).slice(0, 20);
    const chosenTheory =
      paperFormat === "objective" ? [] : getTheoryQuestionsForSubject(effectiveSubjectCode);

    if (paperFormat === "objective" && chosenObj.length === 0) return;

    setObjQuestions(chosenObj);
    setObjIdx(0);
    setAnswers({});
    setFlagged({});
    setExpandedPassageKey(null);
    setSecondsLeft(Math.max(10, chosenObj.length) * 90);

    setTheoryQuestions(chosenTheory);
    setTheoryIdx(0);
    setTheoryNotes({});
    setRevealedTheoryIds({});
    setCheckedPoints({});

    track("quiz_started", {
      mode: `${examBody.toLowerCase()}_${paperFormat}`,
      subjects: effectiveSubjectCode,
    });

    if (paperFormat === "theory") {
      setStage("theory");
    } else {
      setStage("objective");
    }
  };

  const finishAll = () => {
    if (!isPremium) {
      setFreeUsed(true);
      try {
        localStorage.setItem(FREE_SSCE_KEY, "1");
      } catch {
        // ignore
      }
    }
    setStage("result");
  };

  const objectiveStats = useMemo(() => {
    let correct = 0;
    objQuestions.forEach((q, idx) => {
      if (answers[`${effectiveSubjectCode}:${idx}`] === q.correctIndex) correct += 1;
    });
    const total = objQuestions.length;
    const pct = total > 0 ? Math.round((correct / total) * 100) : 0;
    return { correct, total, pct };
  }, [objQuestions, answers, effectiveSubjectCode]);

  const theoryStats = useMemo(() => {
    let earned = 0;
    let total = 0;
    for (const q of theoryQuestions) {
      total += q.totalMarks;
      for (const pt of q.markingScheme) {
        if (checkedPoints[pt.id]) earned += pt.marks;
      }
    }
    const pct = total > 0 ? Math.round((earned / total) * 100) : 0;
    return { earned, total, pct };
  }, [theoryQuestions, checkedPoints]);

  const overallPct = useMemo(() => {
    if (paperFormat === "objective" || theoryQuestions.length === 0) {
      return objectiveStats.pct;
    }
    if (paperFormat === "theory" || objQuestions.length === 0) {
      return theoryStats.pct;
    }
    return Math.round(objectiveStats.pct * 0.5 + theoryStats.pct * 0.5);
  }, [paperFormat, objectiveStats.pct, theoryStats.pct, objQuestions.length, theoryQuestions.length]);

  const gradeInfo = useMemo(() => calculateSsceGrade(overallPct), [overallPct]);

  const reviewItems = useMemo(() => {
    return objQuestions
      .map((q, idx) => {
        const key = `${effectiveSubjectCode}:${idx}`;
        const picked = answers[key];
        const isCorrect = picked === q.correctIndex;
        const isFlagged = Boolean(flagged[key]);
        return { idx, q, picked, isCorrect, isFlagged };
      })
      .filter((item) => {
        if (reviewFilter === "missed") return !item.isCorrect;
        if (reviewFilter === "flagged") return item.isFlagged;
        return true;
      });
  }, [objQuestions, answers, flagged, effectiveSubjectCode, reviewFilter]);

  if (loading || !user || fetching) {
    return (
      <main className="flex min-h-[100dvh] items-center justify-center bg-paper text-ink">
        <HugeiconsIcon icon={Loading03Icon} size={28} className="animate-spin text-accent" />
      </main>
    );
  }

  const quarterPriceText = formatNgn(BILLING_PLANS.quarterly.amountNgn);
  const mapSubjects = [
    {
      code: effectiveSubjectCode,
      label: SUBJECT_TITLES[effectiveSubjectCode] || effectiveSubjectCode,
      total: objQuestions.length,
      answered: objQuestions.reduce(
        (acc, _, idx) => acc + (typeof answers[`${effectiveSubjectCode}:${idx}`] === "number" ? 1 : 0),
        0
      ),
      flagged: objQuestions.reduce(
        (acc, _, idx) => acc + (flagged[`${effectiveSubjectCode}:${idx}`] ? 1 : 0),
        0
      ),
    },
  ];

  // SETUP STAGE
  if (stage === "setup") {
    const blocked = !isPremium && freeUsed;

    return (
      <main className="min-h-[100dvh] bg-paper px-5 py-6 pb-20 text-ink">
        <div className="mx-auto w-full max-w-md space-y-5">
          <div className="flex items-center justify-between gap-3">
            <LegalBackButton />
            <span className="rounded-full bg-accent-tint px-3 py-1 text-[11px] font-extrabold text-ink">
              A1 - F9 Grading
            </span>
          </div>

          <header className="space-y-1.5">
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink">
              {examBody === "WAEC" ? "WAEC (WASSCE)" : "NECO (SSCE)"} Simulator
            </h1>
            <p className="text-xs leading-relaxed text-muted-ink">
              Practice Objective (up to 5 options A-E) plus Paper 2 Theory with
              guided marking scheme self-grading and official A1 - F9 grades.
            </p>
          </header>

          {loadError && (
            <div className="rounded-[18px] border border-danger/40 bg-danger-tint p-4 text-xs font-bold text-danger">
              {loadError}
              <button type="button" onClick={() => void loadQuestions()} className="ml-2 underline">
                Retry
              </button>
            </div>
          )}

          {/* Body Switch */}
          <div className="grid grid-cols-2 rounded-full bg-chip p-1">
            {(["WAEC", "NECO"] as const).map((b) => {
              const active = examBody === b;
              return (
                <button
                  key={b}
                  type="button"
                  onClick={() => {
                    triggerHaptic("tap", haptics);
                    setExamBody(b);
                  }}
                  className={`rounded-full py-2.5 text-xs font-extrabold transition-colors ${
                    active ? "bg-ink text-paper shadow-xs" : "text-muted-ink hover:text-ink"
                  }`}
                >
                  {b === "WAEC" ? "WAEC (WASSCE)" : "NECO (SSCE)"}
                </button>
              );
            })}
          </div>

          {/* Paper format */}
          <section className="space-y-2">
            <h2 className="text-xs font-bold tracking-wider text-muted-ink uppercase">
              Paper format
            </h2>
            <div className="grid grid-cols-1 gap-2">
              {(
                [
                  { id: "full", title: "Full Paper (Obj + Theory)", sub: "Combined Paper 1 & Paper 2 grade (A1-F9)" },
                  { id: "objective", title: "Paper 1: Objective", sub: "Timed MCQ (A-D / A-E) with calculator & map" },
                  { id: "theory", title: "Paper 2: Theory Drill", sub: "Structured essay + marking scheme checklist" },
                ] as const
              ).map((fmt) => {
                const active = paperFormat === fmt.id;
                return (
                  <button
                    key={fmt.id}
                    type="button"
                    onClick={() => {
                      triggerHaptic("tap", haptics);
                      setPaperFormat(fmt.id);
                    }}
                    className={`rounded-[16px] border px-4 py-3 text-left transition-colors ${
                      active
                        ? "border-ink bg-accent-tint text-ink"
                        : "border-hairline bg-surface-raised text-ink hover:border-ink/25"
                    }`}
                  >
                    <p className="font-display text-sm font-extrabold">{fmt.title}</p>
                    <p className="mt-0.5 text-[11px] text-muted-ink">{fmt.sub}</p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Subject picker */}
          <section className="space-y-2">
            <h2 className="text-xs font-bold tracking-wider text-muted-ink uppercase">
              Choose subject
            </h2>
            {availableSubjects.length === 0 ? (
              <p className="rounded-[16px] border border-hairline bg-surface-raised p-4 text-center text-xs font-semibold text-muted-ink">
                More {examBody} objective subjects are being added soon. Try Paper 2: Theory in the meantime.
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                {availableSubjects.map((s) => {
                  const active = effectiveSubjectCode === s.code;
                  return (
                    <button
                      key={s.code}
                      type="button"
                      onClick={() => {
                        triggerHaptic("tap", haptics);
                        setSubjectCode(s.code);
                      }}
                      className={`rounded-[16px] border px-3.5 py-2.5 text-left transition-colors ${
                        active
                          ? "border-ink bg-ink text-paper"
                          : "border-hairline bg-surface-raised text-ink hover:border-ink/25"
                      }`}
                    >
                      <p className="truncate font-display text-xs font-extrabold">{s.title}</p>
                      <p className={`mt-0.5 text-[10px] tabular-nums ${active ? "text-paper/75" : "text-muted-ink"}`}>
                        {paperFormat === "theory"
                          ? `${s.theoryCount} theory`
                          : paperFormat === "objective"
                            ? `${s.count} questions`
                            : `${s.count} obj · ${s.theoryCount} theory`}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          <button
            type="button"
            disabled={availableSubjects.length === 0}
            onClick={handleStart}
            className="accent-transition min-h-[54px] w-full rounded-full bg-accent text-sm font-extrabold text-on-accent shadow-sm active:scale-[0.98] disabled:opacity-45"
          >
            {blocked
              ? `Unlock unlimited mocks (${quarterPriceText})`
              : availableSubjects.length === 0
                ? "Select another paper format"
                : `Start ${examBody} ${SUBJECT_TITLES[effectiveSubjectCode] || effectiveSubjectCode}`}
          </button>
        </div>
      </main>
    );
  }

  // THEORY STAGE (Paper 2 Marking Scheme)
  if (stage === "theory") {
    const q = theoryQuestions[theoryIdx];
    if (!q) {
      return (
        <main className="flex min-h-[100dvh] flex-col items-center justify-center gap-3 bg-paper p-6 text-center text-ink">
          <p className="font-display text-lg font-extrabold">No theory questions yet.</p>
          <button
            type="button"
            onClick={finishAll}
            className="rounded-full bg-accent px-5 py-2.5 text-xs font-extrabold text-on-accent"
          >
            See Results
          </button>
        </main>
      );
    }
    const revealed = Boolean(revealedTheoryIds[q.id]);
    const earnedHere = q.markingScheme.reduce(
      (sum, pt) => sum + (checkedPoints[pt.id] ? pt.marks : 0),
      0
    );

    return (
      <div className="fixed inset-0 flex flex-col overflow-hidden bg-paper text-ink">
        <header className="shrink-0 border-b border-hairline bg-paper px-4 py-3 pt-[max(0.65rem,env(safe-area-inset-top))]">
          <div className="mx-auto flex w-full max-w-lg items-center justify-between gap-2">
            <span className="rounded-full bg-ink px-3 py-1 text-[11px] font-extrabold text-paper">
              {examBody} Paper 2 · Theory
            </span>
            <span className="text-xs font-extrabold text-muted-ink tabular-nums">
              Q{theoryIdx + 1} of {theoryQuestions.length}
            </span>
            <button
              type="button"
              onClick={finishAll}
              className="rounded-full bg-accent px-3.5 py-1.5 text-[11px] font-extrabold text-on-accent"
            >
              Finish
            </button>
          </div>
        </header>

        <main className="custom-scrollbar min-h-0 flex-1 overflow-y-auto px-5 py-4 pb-24">
          <div className="mx-auto w-full max-w-lg space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
              <span className="text-ink">{SUBJECT_TITLES[q.subjectCode] || q.subjectCode}</span>
              <div className="flex items-center gap-1.5">
                <span className="rounded-full bg-accent-tint px-2.5 py-0.5 text-[10.5px] font-bold text-ink">
                  {q.topic}
                </span>
                <span className="rounded-full bg-chip px-2.5 py-0.5 text-[10.5px] font-extrabold text-ink tabular-nums">
                  {q.totalMarks} marks
                </span>
              </div>
            </div>

            <h1 className="font-display text-[19px] leading-[1.4] font-bold text-ink">
              <ChemText text={q.prompt} />
            </h1>

            <div className="space-y-1.5">
              <label
                htmlFor="ssce-theory-work"
                className="text-[11px] font-bold tracking-wide text-muted-ink uppercase"
              >
                Your draft answer / key points (optional)
              </label>
              <textarea
                id="ssce-theory-work"
                value={theoryNotes[q.id] || ""}
                onChange={(e) =>
                  setTheoryNotes((prev) => ({ ...prev, [q.id]: e.target.value }))
                }
                rows={5}
                placeholder="Write out your key points or calculations before checking the marking scheme..."
                className="w-full rounded-[16px] border border-hairline bg-surface-raised p-3.5 text-sm leading-relaxed text-ink placeholder:text-muted-ink focus:border-accent focus:outline-none"
              />
            </div>

            {!revealed ? (
              <button
                type="button"
                onClick={() => {
                  triggerHaptic("tap", haptics);
                  setRevealedTheoryIds((prev) => ({ ...prev, [q.id]: true }));
                }}
                className="accent-transition min-h-12 w-full rounded-full bg-ink text-xs font-extrabold text-paper active:scale-[0.98]"
              >
                Reveal Marking Scheme ({q.totalMarks} marks)
              </button>
            ) : (
              <section className="space-y-2.5 rounded-[20px] border border-hairline bg-surface-raised p-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-sm font-extrabold text-ink">
                    Marking scheme checklist
                  </h2>
                  <span className="rounded-full bg-accent-tint px-2.5 py-0.5 text-[11px] font-extrabold text-ink tabular-nums">
                    {earnedHere} / {q.totalMarks} marks
                  </span>
                </div>
                <p className="text-[11px] text-muted-ink">
                  Tap every point you got right to calculate your grade honestly.
                </p>
                <div className="space-y-2">
                  {q.markingScheme.map((pt) => {
                    const checked = Boolean(checkedPoints[pt.id]);
                    return (
                      <button
                        key={pt.id}
                        type="button"
                        onClick={() => {
                          triggerHaptic("tap", haptics);
                          setCheckedPoints((prev) => ({ ...prev, [pt.id]: !prev[pt.id] }));
                        }}
                        className={`flex w-full items-start gap-3 rounded-[14px] border px-3.5 py-3 text-left transition-colors ${
                          checked
                            ? "border-emerald-600 bg-emerald-500/15 text-ink"
                            : "border-hairline bg-surface text-ink hover:border-ink/25"
                        }`}
                      >
                        <span
                          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                            checked
                              ? "border-emerald-600 bg-emerald-500 text-white"
                              : "border-ink/25 bg-paper"
                          }`}
                        >
                          {checked && <HugeiconsIcon icon={Tick02Icon} size={13} />}
                        </span>
                        <span className="min-w-0 flex-1 text-xs leading-relaxed font-semibold">
                          {pt.point}
                        </span>
                        <span className="shrink-0 rounded-full bg-chip px-2 py-0.5 text-[10px] font-extrabold tabular-nums">
                          +{pt.marks}m
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}
          </div>
        </main>

        <footer className="shrink-0 border-t border-hairline bg-paper px-4 py-2.5 pb-[max(0.65rem,env(safe-area-inset-bottom))]">
          <div className="mx-auto grid w-full max-w-lg grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={theoryIdx === 0}
              onClick={() => setTheoryIdx((i) => i - 1)}
              className="min-h-12 rounded-full border border-hairline bg-surface-raised text-xs font-extrabold text-ink disabled:opacity-35"
            >
              Prev
            </button>
            <button
              type="button"
              onClick={() => {
                if (theoryIdx < theoryQuestions.length - 1) {
                  setTheoryIdx((i) => i + 1);
                } else {
                  finishAll();
                }
              }}
              className="accent-transition min-h-12 rounded-full bg-ink text-xs font-extrabold text-paper"
            >
              {theoryIdx < theoryQuestions.length - 1 ? "Next Question" : "Finish & Grade"}
            </button>
          </div>
        </footer>
      </div>
    );
  }

  // RESULT STAGE (A1 - F9 Grade Report)
  if (stage === "result") {
    return (
      <main className="min-h-[100dvh] bg-paper px-5 py-6 pb-24 text-ink">
        <div className="mx-auto w-full max-w-md space-y-5">
          <div className="flex items-center justify-between">
            <LegalBackButton />
            <span className="text-xs font-bold text-muted-ink">
              {examBody} Result Slip
            </span>
          </div>

          <section data-squircle className="rounded-[24px] border border-hairline bg-surface-raised p-6 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-accent-tint text-accent">
              <HugeiconsIcon icon={CheckmarkCircle02Icon} size={24} />
            </div>
            <p className="mt-3 text-xs font-bold tracking-wider text-muted-ink uppercase">
              {SUBJECT_TITLES[effectiveSubjectCode] || effectiveSubjectCode}
            </p>
            <div className="mt-3 flex items-center justify-center gap-3">
              <span
                className={`rounded-2xl px-4 py-2 font-display text-4xl font-extrabold tabular-nums ${gradeInfo.colorClass}`}
              >
                {gradeInfo.grade}
              </span>
              <div className="text-left">
                <p className="font-display text-xl font-extrabold text-ink">
                  {gradeInfo.remark}
                </p>
                <p className="text-xs font-bold text-muted-ink tabular-nums">
                  {overallPct}% overall score
                </p>
              </div>
            </div>
          </section>

          <section className="grid grid-cols-2 gap-2.5">
            {objQuestions.length > 0 && (
              <div data-squircle className="rounded-[18px] border border-hairline bg-surface-raised p-4">
                <p className="text-[11px] font-bold text-muted-ink">Paper 1 · Obj</p>
                <p className="mt-1 font-display text-2xl font-extrabold text-ink tabular-nums">
                  {objectiveStats.pct}%
                </p>
                <p className="text-[11px] text-muted-ink tabular-nums">
                  {objectiveStats.correct} / {objectiveStats.total} right
                </p>
              </div>
            )}
            {paperFormat !== "objective" && theoryQuestions.length > 0 && (
              <div data-squircle className="rounded-[18px] border border-hairline bg-surface-raised p-4">
                <p className="text-[11px] font-bold text-muted-ink">Paper 2 · Theory</p>
                <p className="mt-1 font-display text-2xl font-extrabold text-ink tabular-nums">
                  {theoryStats.pct}%
                </p>
                <p className="text-[11px] text-muted-ink tabular-nums">
                  {theoryStats.earned} / {theoryStats.total} marks
                </p>
              </div>
            )}
          </section>

          {objQuestions.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-base font-extrabold text-ink">
                  Objective review
                </h2>
                <div className="flex gap-1">
                  {(["missed", "flagged", "all"] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setReviewFilter(f)}
                      className={`rounded-full px-3 py-1 text-[11px] font-bold capitalize ${
                        reviewFilter === f ? "bg-ink text-paper" : "bg-chip text-muted-ink"
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>
              {reviewItems.length === 0 ? (
                <p className="rounded-[16px] border border-hairline bg-surface-raised p-5 text-center text-xs text-muted-ink">
                  No {reviewFilter} questions to review.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {reviewItems.map((item) => (
                    <div
                      key={item.q.id}
                      data-squircle
                      className="space-y-2 rounded-[18px] border border-hairline bg-surface-raised p-4"
                    >
                      <div className="flex items-center justify-between text-[10.5px] font-bold">
                        <span className="text-muted-ink">Q{item.idx + 1}</span>
                        <span
                          className={`rounded-full px-2 py-0.5 ${
                            item.isCorrect
                              ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                              : "bg-danger-tint text-danger"
                          }`}
                        >
                          {item.isCorrect ? "Correct" : item.picked == null ? "Skipped" : "Missed"}
                        </span>
                      </div>
                      <p className="text-xs leading-relaxed font-bold text-ink">
                        <ChemText text={item.q.stem} />
                      </p>
                      <p className="text-[11.5px] font-semibold text-emerald-700 dark:text-emerald-300">
                        Answer: {LETTERS[item.q.correctIndex]}.{" "}
                        <ChemText text={item.q.options[item.q.correctIndex] || ""} />
                      </p>
                      {item.q.explanation && (
                        <p className="text-[11.5px] leading-relaxed text-muted-ink">
                          <ChemText text={item.q.explanation} />
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {!isPremium && (
            <div data-squircle className="space-y-2.5 rounded-[20px] border border-hairline bg-accent-tint/55 p-4">
              <p className="text-sm font-extrabold text-ink">Aiming for straight A1s?</p>
              <p className="text-xs text-muted-ink">
                Unlock unlimited WAEC &amp; NECO mocks with the 3-month pass ({quarterPriceText}).
              </p>
              <Link
                href="/subscription"
                className="inline-flex min-h-10 w-full items-center justify-center rounded-full bg-ink text-xs font-extrabold text-paper"
              >
                Go Pro
              </Link>
            </div>
          )}

          <button
            type="button"
            onClick={() => setStage("setup")}
            className="min-h-12 w-full rounded-full border border-hairline bg-surface-raised text-xs font-extrabold text-ink"
          >
            Back to {examBody} Setup
          </button>
        </div>
      </main>
    );
  }

  // OBJECTIVE STAGE (reuses /quiz UI + 5-option A-E support)
  const isRedTimer = secondsLeft <= 120;
  const isAmberTimer = !isRedTimer && secondsLeft <= 600;
  const isFlagged = Boolean(flagged[currentKey]);
  const pickedOpt = answers[currentKey];
  const answeredCount = mapSubjects[0].answered;
  const totalCount = objQuestions.length;
  const progressPct = totalCount > 0 ? (answeredCount / totalCount) * 100 : 0;
  const instructionText = currentObjQ?.sectionInstruction?.trim() || "";
  const isLongInstruction = instructionText.length > 180;
  const isLongStem = Boolean(currentObjQ && currentObjQ.stem.length > 380);
  const isPassageExpanded = expandedPassageKey === currentKey;

  return (
    <div className="fixed inset-0 flex flex-col overflow-hidden bg-paper text-ink">
      <header className="shrink-0 border-b border-hairline bg-paper px-3 py-2.5 pt-[max(0.6rem,env(safe-area-inset-top))]">
        <div className="mx-auto flex w-full max-w-lg items-center justify-between gap-2">
          <span
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-extrabold tabular-nums ${
              isRedTimer
                ? `bg-danger text-white ${reduceMotion ? "" : "animate-pulse"}`
                : isAmberTimer
                  ? "bg-amber-500 text-[#14130F]"
                  : "bg-chip text-ink"
            }`}
          >
            <HugeiconsIcon icon={Clock01Icon} size={14} />
            {formatTimer(secondsLeft)}
          </span>

          <div className="h-2 flex-1 overflow-hidden rounded-full bg-chip">
            <motion.div
              initial={false}
              animate={{ width: `${progressPct}%` }}
              transition={{ type: "spring", stiffness: 260, damping: 28 }}
              className="accent-transition h-full rounded-full bg-accent"
            />
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCalcOpen(true)}
              className="flex h-9 items-center justify-center rounded-full border border-hairline bg-surface-raised px-2.5 text-[11px] font-extrabold text-ink hover:bg-chip"
            >
              Calc
            </button>
            <button
              type="button"
              onClick={() => setMapOpen(true)}
              className="flex h-9 items-center justify-center rounded-full border border-hairline bg-surface-raised px-2.5 text-[11px] font-extrabold text-ink hover:bg-chip"
            >
              Map
            </button>
            <button
              type="button"
              onClick={() => setSubmitModalOpen(true)}
              className="flex h-9 items-center justify-center rounded-full bg-accent px-3 text-[11px] font-extrabold text-on-accent"
            >
              {paperFormat === "full" ? "Paper 2" : "Submit"}
            </button>
          </div>
        </div>
      </header>

      <main className="custom-scrollbar min-h-0 flex-1 overflow-y-auto px-5 pt-3 pb-24">
        <div className="mx-auto w-full max-w-lg">
          {currentObjQ ? (
            <div>
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-muted-ink">
                  {examBody} · {SUBJECT_TITLES[effectiveSubjectCode] || effectiveSubjectCode} ·{" "}
                  <span className="tabular-nums text-ink">
                    {objIdx + 1}/{objQuestions.length}
                  </span>
                </p>
                <div className="flex flex-wrap items-center gap-1.5">
                  {currentObjQ.examYear && (
                    <span className="rounded-full bg-chip px-2.5 py-0.5 text-[10.5px] font-bold text-muted-ink tabular-nums">
                      {examBody} {currentObjQ.examYear}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={toggleFlag}
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10.5px] font-bold transition-transform active:scale-95 ${
                      isFlagged
                        ? "border-amber-600 bg-amber-500 text-[#14130F]"
                        : "border-hairline bg-chip text-ink"
                    }`}
                  >
                    <HugeiconsIcon icon={Flag02Icon} size={11} className="shrink-0" />
                    <span>{isFlagged ? "Flagged" : "Flag"}</span>
                  </button>
                </div>
              </div>

              {instructionText &&
                (isLongInstruction ? (
                  <div className="mb-3.5 rounded-[18px] border border-hairline bg-surface px-4 py-3">
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <span className="text-[10.5px] font-extrabold tracking-wide text-muted-ink uppercase">
                        Passage
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedPassageKey((prev) =>
                            prev === currentKey ? null : currentKey
                          )
                        }
                        className="text-[11px] font-extrabold text-accent"
                      >
                        {isPassageExpanded ? "Collapse" : "Expand"}
                      </button>
                    </div>
                    <p
                      className={`whitespace-pre-line text-[14.5px] leading-[1.65] font-medium text-ink/90 ${
                        isPassageExpanded
                          ? ""
                          : "custom-scrollbar max-h-[28dvh] overflow-y-auto pr-1"
                      }`}
                    >
                      <ChemText text={instructionText} />
                    </p>
                  </div>
                ) : (
                  <div className="mb-3 rounded-[14px] bg-chip/70 px-3.5 py-2 text-xs font-semibold leading-relaxed text-muted-ink">
                    <ChemText text={instructionText} />
                  </div>
                ))}

              {currentObjQ.imageUrl && (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={currentObjQ.imageUrl}
                  alt="Question diagram"
                  onClick={() => setZoomImg(currentObjQ.imageUrl!)}
                  className="mb-3 max-h-56 w-full cursor-zoom-in rounded-[16px] border border-hairline bg-surface-raised object-contain"
                />
              )}

              <div className="space-y-1.5">
                <h1
                  className={`font-display font-bold tracking-tight text-ink text-pretty whitespace-pre-line break-words ${getQuestionSizeClass(currentObjQ.stem.length)} ${
                    isLongStem && !isPassageExpanded
                      ? "custom-scrollbar max-h-[32dvh] overflow-y-auto pr-1"
                      : ""
                  }`}
                >
                  <ChemText text={currentObjQ.stem} />
                </h1>
                {isLongStem && !isLongInstruction && (
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedPassageKey((prev) =>
                        prev === currentKey ? null : currentKey
                      )
                    }
                    className="text-xs font-bold text-accent"
                  >
                    {isPassageExpanded ? "Collapse" : "Read full passage"}
                  </button>
                )}
              </div>

              <div className="mt-5 space-y-2.5">
                {currentObjQ.options.map((opt, idx) => (
                  <OptionCard
                    key={idx}
                    letter={LETTERS[idx] || String.fromCharCode(65 + idx)}
                    text={opt}
                    isSelected={pickedOpt === idx}
                    isCorrectOpt={false}
                    isChecked={false}
                    onSelect={() => selectOption(idx)}
                  />
                ))}
              </div>

              <p className="mt-4 hidden text-center text-[10.5px] font-semibold text-muted-ink sm:block">
                Keys: A-E answer · P/← prev · N/→ next · R flag · S submit
              </p>
            </div>
          ) : (
            <p className="py-16 text-center text-sm text-muted-ink">
              No objective questions loaded.
            </p>
          )}
        </div>
      </main>

      <footer className="shrink-0 border-t border-hairline bg-paper px-3 py-2.5 pb-[max(0.65rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto grid w-full max-w-lg grid-cols-4 gap-2">
          <button
            type="button"
            onClick={goPrev}
            disabled={objIdx === 0}
            className="min-h-12 rounded-full border border-hairline bg-surface-raised text-xs font-extrabold text-ink disabled:opacity-35"
          >
            Prev
          </button>
          <button
            type="button"
            onClick={toggleFlag}
            className={`inline-flex min-h-12 items-center justify-center gap-1 rounded-full border text-xs font-extrabold ${
              isFlagged
                ? "border-amber-600 bg-amber-500 text-[#14130F]"
                : "border-hairline bg-surface-raised text-ink"
            }`}
          >
            <HugeiconsIcon icon={Flag02Icon} size={14} />
            {isFlagged ? "Flagged" : "Flag"}
          </button>
          <button
            type="button"
            onClick={() => setMapOpen(true)}
            className="min-h-12 rounded-full border border-hairline bg-surface-raised text-xs font-extrabold text-ink tabular-nums"
          >
            Map {objIdx + 1}/{objQuestions.length}
          </button>
          <button
            type="button"
            onClick={goNext}
            className="accent-transition min-h-12 rounded-full bg-ink text-xs font-extrabold text-paper"
          >
            {objIdx === objQuestions.length - 1
              ? paperFormat === "full"
                ? "Paper 2"
                : "Done"
              : "Next"}
          </button>
        </div>
      </footer>

      <CbtCalculatorModal open={calcOpen} onClose={() => setCalcOpen(false)} />

      <CbtQuestionMapSheet
        open={mapOpen}
        subjects={mapSubjects}
        activeSubjectIdx={0}
        activeQIdx={objIdx}
        answers={answers}
        flagged={flagged}
        onSelectSubject={() => {}}
        onJump={(_, qIdx) => setObjIdx(qIdx)}
        onSubmitPrompt={() => setSubmitModalOpen(true)}
        onClose={() => setMapOpen(false)}
      />

      {submitModalOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            onClick={() => setSubmitModalOpen(false)}
            className="fixed inset-0 z-[70] flex items-center justify-center bg-black/55 p-4"
            role="dialog"
            aria-modal="true"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              data-squircle
              className="w-full max-w-sm space-y-4 rounded-[24px] border border-hairline bg-paper p-5 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-extrabold text-ink">
                  {paperFormat === "full" ? "Move to Paper 2 (Theory)?" : `Submit ${examBody} Paper 1?`}
                </h2>
                <button
                  type="button"
                  onClick={() => setSubmitModalOpen(false)}
                  aria-label="Cancel"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-chip text-ink"
                >
                  <HugeiconsIcon icon={Cancel01Icon} size={15} />
                </button>
              </div>
              <p className="text-xs text-muted-ink tabular-nums">
                You answered {answeredCount} of {totalCount} objective questions.
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setSubmitModalOpen(false)}
                  className="min-h-11 rounded-full border border-hairline bg-surface-raised text-xs font-extrabold text-ink"
                >
                  Keep going
                </button>
                <button
                  type="button"
                  onClick={finishObjective}
                  className="min-h-11 rounded-full bg-accent text-xs font-extrabold text-on-accent"
                >
                  {paperFormat === "full" ? "Start Paper 2" : "Submit"}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {zoomImg &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            onClick={() => setZoomImg(null)}
            className="fixed inset-0 z-[80] flex items-center justify-center bg-black/85 p-4"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={zoomImg} alt="Zoomed diagram" className="max-h-[90dvh] max-w-full rounded-xl object-contain" />
          </div>,
          document.body
        )}
    </div>
  );
}

export default function SsceMockPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-[100dvh] items-center justify-center bg-paper text-ink">
          <HugeiconsIcon icon={Loading03Icon} size={28} className="animate-spin text-accent" />
        </main>
      }
    >
      <SsceMockWorkspace />
    </Suspense>
  );
}
