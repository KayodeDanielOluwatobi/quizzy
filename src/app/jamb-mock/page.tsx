"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
import { track } from "@/lib/telemetry";
import { triggerHaptic } from "@/lib/haptics";
import type { CourseSection, McqQuestion } from "@/types/quiz";

interface CbtQuestion {
  id: string;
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

interface SubjectBank {
  code: string;
  title: string;
  questions: CbtQuestion[];
}

type MockMode = "full" | "mini";
type Stage = "setup" | "exam" | "result";

interface SavedCbtState {
  mode: MockMode;
  selectedCodes: string[];
  questionsByCode: Record<string, CbtQuestion[]>;
  answers: Record<string, number>;
  flagged: Record<string, boolean>;
  subjectIdx: number;
  qIndices: Record<string, number>;
  secondsLeft: number;
  startedAt: string;
}

const FREE_MOCK_KEY = "sability_jamb_free_mock_used";
const LETTERS = ["A", "B", "C", "D", "E"] as const;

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

const COURSE_CODE_TO_SHORT: Record<string, string> = {
  "JAMB ENG": "ENG",
  "JAMB MTH": "MTH",
  "JAMB PHY": "PHY",
  "JAMB CHM": "CHM",
  "JAMB BIO": "BIO",
  "JAMB ECO": "ECO",
};

const ORDERED_CODES = [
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

function normStem(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().slice(0, 90);
}

function shuffleArray<T>(items: T[]): T[] {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function saveStorageKey(userId: string) {
  return `sability_jamb_cbt_v1_${userId}`;
}

export default function JambMockPage() {
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const { user, profile, loading } = useAuth();

  const [banks, setBanks] = useState<SubjectBank[]>([]);
  const [fetching, setFetching] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [savedDraft, setSavedDraft] = useState<SavedCbtState | null>(null);

  const [mode, setMode] = useState<MockMode>("mini");
  const [selectedCodes, setSelectedCodes] = useState<string[]>([
    "ENG",
    "PHY",
    "CHM",
    "BIO",
  ]);
  const [stage, setStage] = useState<Stage>("setup");

  const [questionsByCode, setQuestionsByCode] = useState<Record<string, CbtQuestion[]>>({});
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [flagged, setFlagged] = useState<Record<string, boolean>>({});
  const [subjectIdx, setSubjectIdx] = useState(0);
  const [qIndices, setQIndices] = useState<Record<string, number>>({});
  const [secondsLeft, setSecondsLeft] = useState(30 * 60);
  const [startedAt, setStartedAt] = useState("");

  const [calcOpen, setCalcOpen] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [submitModalOpen, setSubmitModalOpen] = useState(false);
  const [zoomImg, setZoomImg] = useState<string | null>(null);
  const [expandedPassageKey, setExpandedPassageKey] = useState<string | null>(null);
  const [reviewFilter, setReviewFilter] = useState<"missed" | "flagged" | "all">("missed");

  const [freeMockUsed, setFreeMockUsed] = useState(() => {
    if (typeof window === "undefined") return false;
    try {
      return localStorage.getItem(FREE_MOCK_KEY) === "1";
    } catch {
      return false;
    }
  });

  const isPremium = profile?.plan === "premium";
  const haptics = Boolean(profile?.haptics_enabled);
  const userId = user?.id ?? null;

  useEffect(() => {
    if (!loading && !user) router.replace("/");
  }, [loading, user, router]);

  useEffect(() => {
    if (!userId) return;
    const t = window.setTimeout(() => {
      try {
        const raw = localStorage.getItem(saveStorageKey(userId));
        if (raw) {
          const parsed = JSON.parse(raw) as SavedCbtState;
          if (parsed?.selectedCodes?.length === 4 && parsed?.questionsByCode) {
            setSavedDraft(parsed);
          }
        }
      } catch {
        // ignore corrupted draft
      }
    }, 0);
    return () => window.clearTimeout(t);
  }, [userId]);

  const loadBanks = useCallback(async () => {
    setFetching(true);
    setLoadError(null);
    try {
      const [eqRes, csRes] = await Promise.all([
        supabase
          .from("exam_questions")
          .select(
            "id, subject_code, stem, options, correct_index, explanation, section_instruction, exam_year, topic, image_url"
          )
          .eq("exam_body", "JAMB")
          .limit(1000),
        supabase
          .from("course_sections")
          .select("course_code, section_title, questions")
          .in("course_code", Object.keys(COURSE_CODE_TO_SHORT)),
      ]);

      if (eqRes.error && csRes.error) {
        setLoadError("Could not load JAMB questions. Check your connection.");
        setFetching(false);
        return;
      }

      const map = new Map<string, CbtQuestion[]>();
      const seen = new Set<string>();

      for (const row of eqRes.data || []) {
        const opts = Array.isArray(row.options)
          ? row.options.map((o) => String(o)).filter(Boolean)
          : [];
        const corr = Number(row.correct_index);
        if (opts.length < 2 || !Number.isFinite(corr) || corr < 0 || corr >= opts.length) {
          continue;
        }
        const code = String(row.subject_code || "").toUpperCase();
        const key = `${code}:${normStem(String(row.stem || ""))}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const list = map.get(code) || [];
        list.push({
          id: String(row.id),
          subjectCode: code,
          stem: String(row.stem || ""),
          options: opts,
          correctIndex: corr,
          explanation: row.explanation ? String(row.explanation) : null,
          sectionInstruction: row.section_instruction ? String(row.section_instruction) : null,
          examYear: row.exam_year != null ? Number(row.exam_year) : null,
          topic: row.topic ? String(row.topic) : null,
          imageUrl: row.image_url ? String(row.image_url) : null,
        });
        map.set(code, list);
      }

      ((csRes.data || []) as CourseSection[]).forEach((sec) => {
        const code = COURSE_CODE_TO_SHORT[sec.course_code];
        if (!code) return;
        const qs = (Array.isArray(sec.questions) ? sec.questions : []).filter(
          (q): q is McqQuestion => !q.type || q.type === "mcq"
        );
        qs.forEach((q, idx) => {
          const opts = Array.isArray(q.options) ? q.options : [];
          const corrIdx = opts.indexOf(q.correct);
          if (opts.length < 2 || corrIdx < 0) return;
          const key = `${code}:${normStem(q.question)}`;
          if (seen.has(key)) return;
          seen.add(key);
          const list = map.get(code) || [];
          list.push({
            id: `cs-${code}-${idx}-${normStem(q.question).slice(0, 12)}`,
            subjectCode: code,
            stem: q.question,
            options: opts,
            correctIndex: corrIdx,
            explanation: q.explanation || null,
            topic: sec.section_title || null,
          });
          map.set(code, list);
        });
      });

      const orderedList: SubjectBank[] = ORDERED_CODES.filter((c) => (map.get(c)?.length || 0) > 0).map(
        (code) => ({
          code,
          title: SUBJECT_TITLES[code] || code,
          questions: map.get(code) || [],
        })
      );

      setBanks(orderedList);
      setSelectedCodes((prev) => {
        const valid = prev.filter((c) => orderedList.some((b) => b.code === c));
        if (valid.length === 4) return valid;
        const defaults = ["ENG", ...orderedList.filter((b) => b.code !== "ENG").slice(0, 3).map((b) => b.code)];
        return Array.from(new Set(defaults)).slice(0, 4);
      });
    } catch {
      setLoadError("Could not load JAMB questions right now.");
    } finally {
      setFetching(false);
    }
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => {
      void loadBanks();
    }, 0);
    return () => window.clearTimeout(t);
  }, [loadBanks]);

  // Persist active exam to localStorage on every change
  useEffect(() => {
    if (stage !== "exam" || !userId) return;
    try {
      const payload: SavedCbtState = {
        mode,
        selectedCodes,
        questionsByCode,
        answers,
        flagged,
        subjectIdx,
        qIndices,
        secondsLeft,
        startedAt,
      };
      localStorage.setItem(saveStorageKey(userId), JSON.stringify(payload));
    } catch {
      // ignore quota errors
    }
  }, [stage, userId, mode, selectedCodes, questionsByCode, answers, flagged, subjectIdx, qIndices, secondsLeft, startedAt]);

  const finishExam = useCallback(() => {
    triggerHaptic("tap", haptics);
    setSubmitModalOpen(false);
    setMapOpen(false);
    setCalcOpen(false);
    setStage("result");
    if (userId) {
      try {
        localStorage.removeItem(saveStorageKey(userId));
      } catch {
        // ignore
      }
    }
    setSavedDraft(null);
    if (!isPremium && typeof window !== "undefined") {
      try {
        localStorage.setItem(FREE_MOCK_KEY, "1");
        setFreeMockUsed(true);
      } catch {
        // ignore
      }
    }
  }, [haptics, isPremium, userId]);

  useEffect(() => {
    if (stage !== "exam") return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(id);
          finishExam();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [stage, finishExam]);

  const activeSubjectCode = selectedCodes[subjectIdx] || selectedCodes[0] || "ENG";
  const activeQuestions = useMemo(
    () => questionsByCode[activeSubjectCode] || [],
    [questionsByCode, activeSubjectCode]
  );
  const currentQIdx = qIndices[activeSubjectCode] || 0;
  const currentQ = activeQuestions[currentQIdx] || null;
  const currentKey = `${activeSubjectCode}:${currentQIdx}`;

  const goNext = useCallback(() => {
    if (currentQIdx < activeQuestions.length - 1) {
      setQIndices((prev) => ({ ...prev, [activeSubjectCode]: currentQIdx + 1 }));
    } else if (subjectIdx < selectedCodes.length - 1) {
      setSubjectIdx((s) => s + 1);
    } else {
      setSubmitModalOpen(true);
    }
  }, [currentQIdx, activeQuestions.length, activeSubjectCode, subjectIdx, selectedCodes.length]);

  const goPrev = useCallback(() => {
    if (currentQIdx > 0) {
      setQIndices((prev) => ({ ...prev, [activeSubjectCode]: currentQIdx - 1 }));
    } else if (subjectIdx > 0) {
      const prevCode = selectedCodes[subjectIdx - 1];
      const prevLen = (questionsByCode[prevCode] || []).length;
      setSubjectIdx((s) => s - 1);
      if (prevLen > 0) {
        setQIndices((prev) => ({ ...prev, [prevCode]: prevLen - 1 }));
      }
    }
  }, [currentQIdx, activeSubjectCode, subjectIdx, selectedCodes, questionsByCode]);

  const selectOption = useCallback(
    (optIdx: number) => {
      if (!currentQ || optIdx < 0 || optIdx >= currentQ.options.length) return;
      triggerHaptic("tap", haptics);
      setAnswers((prev) => ({ ...prev, [currentKey]: optIdx }));
    },
    [currentQ, currentKey, haptics]
  );

  const toggleFlag = useCallback(() => {
    triggerHaptic("tap", haptics);
    setFlagged((prev) => ({ ...prev, [currentKey]: !prev[currentKey] }));
  }, [currentKey, haptics]);

  // 8-key authentic CBT keyboard shortcuts
  useEffect(() => {
    if (stage !== "exam") return;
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
      else if (k === "n" || e.key === "ArrowRight") goNext();
      else if (k === "p" || e.key === "ArrowLeft") goPrev();
      else if (k === "r") toggleFlag();
      else if (k === "s") setSubmitModalOpen(true);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [stage, calcOpen, mapOpen, submitModalOpen, zoomImg, selectOption, goNext, goPrev, toggleFlag]);

  const mapSubjects = useMemo(
    () =>
      selectedCodes.map((code) => {
        const list = questionsByCode[code] || [];
        let answered = 0;
        let flagCount = 0;
        list.forEach((_, idx) => {
          if (typeof answers[`${code}:${idx}`] === "number") answered += 1;
          if (flagged[`${code}:${idx}`]) flagCount += 1;
        });
        return {
          code,
          label: SUBJECT_TITLES[code] || code,
          total: list.length,
          answered,
          flagged: flagCount,
        };
      }),
    [selectedCodes, questionsByCode, answers, flagged]
  );

  const resultStats = useMemo(() => {
    const perSubject = selectedCodes.map((code) => {
      const list = questionsByCode[code] || [];
      let correct = 0;
      list.forEach((q, idx) => {
        if (answers[`${code}:${idx}`] === q.correctIndex) correct += 1;
      });
      const score100 = list.length > 0 ? Math.round((correct / list.length) * 100) : 0;
      return {
        code,
        title: SUBJECT_TITLES[code] || code,
        correct,
        total: list.length,
        score100,
      };
    });
    const predictedTotal = perSubject.reduce((sum, s) => sum + s.score100, 0);
    const weakest = [...perSubject].sort((a, b) => a.score100 - b.score100)[0] || null;
    return { predictedTotal, perSubject, weakest };
  }, [selectedCodes, questionsByCode, answers]);

  const reviewItems = useMemo(() => {
    const items: Array<{
      code: string;
      idx: number;
      q: CbtQuestion;
      picked: number | undefined;
      isCorrect: boolean;
      isFlagged: boolean;
    }> = [];
    for (const code of selectedCodes) {
      const list = questionsByCode[code] || [];
      list.forEach((q, idx) => {
        const key = `${code}:${idx}`;
        const picked = answers[key];
        const isCorrect = picked === q.correctIndex;
        const isFlagged = Boolean(flagged[key]);
        if (reviewFilter === "missed" && isCorrect) return;
        if (reviewFilter === "flagged" && !isFlagged) return;
        items.push({ code, idx, q, picked, isCorrect, isFlagged });
      });
    }
    return items;
  }, [selectedCodes, questionsByCode, answers, flagged, reviewFilter]);

  const toggleSubject = (code: string) => {
    if (code === "ENG") return;
    triggerHaptic("tap", haptics);
    setSelectedCodes((prev) => {
      if (prev.includes(code)) return prev.filter((c) => c !== code);
      if (prev.length >= 4) return [...prev.slice(0, 3), code];
      return [...prev, code];
    });
  };

  const handleStartMock = () => {
    if (selectedCodes.length !== 4) return;
    if (!isPremium && freeMockUsed) {
      router.push("/subscription");
      return;
    }
    triggerHaptic("tap", haptics);
    const nextMap: Record<string, CbtQuestion[]> = {};
    for (const code of selectedCodes) {
      const pool = banks.find((b) => b.code === code)?.questions || [];
      const cap = mode === "mini" ? 10 : code === "ENG" ? 60 : 40;
      nextMap[code] = shuffleArray(pool).slice(0, cap);
    }
    const duration = mode === "mini" ? 30 * 60 : 120 * 60;
    setQuestionsByCode(nextMap);
    setAnswers({});
    setFlagged({});
    setSubjectIdx(0);
    setQIndices({});
    setSecondsLeft(duration);
    setStartedAt(new Date().toISOString());
    setSavedDraft(null);
    setStage("exam");
    track("quiz_started", { mode: `jamb_cbt_${mode}`, subjects: selectedCodes.join(",") });
  };

  const handleResumeDraft = () => {
    if (!savedDraft) return;
    triggerHaptic("tap", haptics);
    setMode(savedDraft.mode);
    setSelectedCodes(savedDraft.selectedCodes);
    setQuestionsByCode(savedDraft.questionsByCode);
    setAnswers(savedDraft.answers || {});
    setFlagged(savedDraft.flagged || {});
    setSubjectIdx(savedDraft.subjectIdx || 0);
    setQIndices(savedDraft.qIndices || {});
    setSecondsLeft(Math.max(30, savedDraft.secondsLeft || 600));
    setStartedAt(savedDraft.startedAt || new Date().toISOString());
    setStage("exam");
  };

  if (loading || !user || fetching) {
    return (
      <main className="flex min-h-[100dvh] items-center justify-center bg-paper text-ink">
        <HugeiconsIcon icon={Loading03Icon} size={28} className="animate-spin text-accent" />
      </main>
    );
  }

  const quarterPriceText = formatNgn(BILLING_PLANS.quarterly.amountNgn);

  if (stage === "setup") {
    const blocked = !isPremium && freeMockUsed;
    return (
      <main className="min-h-[100dvh] bg-paper px-5 py-6 pb-20 text-ink">
        <div className="mx-auto w-full max-w-md space-y-5">
          <div className="flex items-center justify-between gap-3">
            <LegalBackButton />
            <span className="rounded-full bg-accent-tint px-3 py-1 text-[11px] font-extrabold text-ink">
              CBT Simulator
            </span>
          </div>

          <header className="space-y-1.5">
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink">
              JAMB CBT Mock Exam
            </h1>
            <p className="text-xs leading-relaxed text-muted-ink">
              One question per screen with calculator, question map, flagging,
              keyboard shortcuts, and auto-save.
            </p>
          </header>

          {loadError && (
            <div className="rounded-[18px] border border-danger/40 bg-danger-tint p-4 text-xs font-bold text-danger">
              {loadError}
              <button
                type="button"
                onClick={() => void loadBanks()}
                className="ml-2 underline"
              >
                Retry
              </button>
            </div>
          )}

          {savedDraft && (
            <div
              data-squircle
              className="flex items-center justify-between gap-3 rounded-[18px] border border-accent/40 bg-accent-tint/60 p-4"
            >
              <div className="min-w-0">
                <p className="text-sm font-extrabold text-ink">Unfinished mock found</p>
                <p className="text-[11px] text-muted-ink tabular-nums">
                  {formatTimer(savedDraft.secondsLeft)} left · {savedDraft.selectedCodes.join(", ")}
                </p>
              </div>
              <button
                type="button"
                onClick={handleResumeDraft}
                className="shrink-0 rounded-full bg-accent px-4 py-2 text-xs font-extrabold text-on-accent"
              >
                Resume
              </button>
            </div>
          )}

          {/* Mode switch */}
          <div className="grid grid-cols-2 gap-2.5">
            {(
              [
                { id: "mini", title: "Quick Mini-Mock", sub: "10 Qs/subject · 30 min" },
                { id: "full", title: "Full UTME Sim", sub: "Up to 180 Qs · 120 min" },
              ] as const
            ).map((opt) => {
              const active = mode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    triggerHaptic("tap", haptics);
                    setMode(opt.id);
                  }}
                  className={`rounded-[16px] border p-3.5 text-left transition-colors ${
                    active
                      ? "border-ink bg-ink text-paper"
                      : "border-hairline bg-surface-raised text-ink"
                  }`}
                >
                  <p className="font-display text-sm font-extrabold">{opt.title}</p>
                  <p className={`mt-0.5 text-[11px] ${active ? "text-paper/80" : "text-muted-ink"}`}>
                    {opt.sub}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-ink">Pick 4 subjects</span>
              <span className="text-muted-ink tabular-nums">{selectedCodes.length} / 4</span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {banks.map((bank) => {
                const isEng = bank.code === "ENG";
                const picked = selectedCodes.includes(bank.code);
                return (
                  <button
                    key={bank.code}
                    type="button"
                    onClick={() => toggleSubject(bank.code)}
                    data-squircle
                    className={`flex items-center justify-between gap-2 rounded-[16px] border px-3 py-3 text-left transition-colors ${
                      picked
                        ? "border-ink bg-accent-tint/70"
                        : "border-hairline bg-surface-raised hover:border-ink/30"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-extrabold text-ink">{bank.title}</p>
                      <p className="text-[10.5px] text-muted-ink tabular-nums">
                        {bank.questions.length} Qs{isEng ? " · Req" : ""}
                      </p>
                    </div>
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                        picked ? "bg-accent text-on-accent" : "border border-hairline bg-chip"
                      }`}
                    >
                      {picked && <HugeiconsIcon icon={Tick02Icon} size={11} />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {blocked ? (
            <div data-squircle className="space-y-3 rounded-[20px] border border-hairline bg-surface-raised p-4">
              <p className="text-sm font-extrabold text-ink">
                You have used your 1 free JAMB mock
              </p>
              <p className="text-xs leading-relaxed text-muted-ink">
                Upgrade to Sability Pro for unlimited /400 mocks, ad-free study
                guides, and daily weak-topic drills.
              </p>
              <Link
                href="/subscription"
                className="accent-transition block w-full rounded-full bg-accent py-3 text-center text-sm font-extrabold text-on-accent"
              >
                Unlock Unlimited Mocks
              </Link>
              <Link
                href="/subscription?plan=quarterly&ask=1"
                className="block w-full rounded-full border border-hairline bg-paper py-2.5 text-center text-xs font-bold text-ink hover:bg-chip"
              >
                Ask Parent / Sponsor on WhatsApp
              </Link>
            </div>
          ) : (
            <button
              type="button"
              disabled={selectedCodes.length !== 4 || banks.length < 4}
              onClick={handleStartMock}
              className="accent-transition min-h-[54px] w-full rounded-full bg-accent text-sm font-extrabold text-on-accent shadow-xs disabled:opacity-45"
            >
              {isPremium ? "Start JAMB CBT Mock" : "Start Free Baseline Mock (/400)"}
            </button>
          )}
        </div>
      </main>
    );
  }

  if (stage === "result") {
    return (
      <main className="min-h-[100dvh] bg-paper px-5 py-6 pb-20 text-ink">
        <div className="mx-auto w-full max-w-md space-y-5">
          <div className="flex items-center justify-between gap-3">
            <LegalBackButton />
            <span className="text-xs font-bold text-muted-ink">CBT Report</span>
          </div>

          <section data-squircle className="rounded-[24px] border border-hairline bg-surface-raised p-6 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-accent-tint text-accent">
              <HugeiconsIcon icon={CheckmarkCircle02Icon} size={24} />
            </div>
            <p className="mt-3 text-xs font-bold tracking-wider text-muted-ink uppercase">
              Predicted JAMB Score
            </p>
            <p className="mt-1 font-display text-5xl font-extrabold text-ink tabular-nums">
              {resultStats.predictedTotal}
              <span className="text-xl font-bold text-muted-ink"> / 400</span>
            </p>
            {resultStats.weakest && (
              <p className="mt-2 text-xs text-muted-ink">
                Biggest boost opportunity:{" "}
                <strong className="text-ink">{resultStats.weakest.title}</strong> (
                {resultStats.weakest.score100}/100)
              </p>
            )}
          </section>

          <section data-squircle className="space-y-3 rounded-[20px] border border-hairline bg-surface-raised p-4">
            <h2 className="text-xs font-bold tracking-wider text-muted-ink uppercase">
              Subject breakdown
            </h2>
            {resultStats.perSubject.map((sub) => (
              <div key={sub.code} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-ink">{sub.title}</span>
                  <span className="text-ink tabular-nums">
                    {sub.score100}/100 ({sub.correct}/{sub.total})
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-chip">
                  <div
                    className="h-full rounded-full bg-accent transition-all"
                    style={{ width: `${Math.max(4, sub.score100)}%` }}
                  />
                </div>
              </div>
            ))}
          </section>

          {/* Review walkthrough */}
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-extrabold text-ink">
                Review answers
              </h2>
              <div className="flex gap-1">
                {(["missed", "flagged", "all"] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setReviewFilter(f)}
                    className={`rounded-full px-3 py-1 text-[11px] font-bold capitalize ${
                      reviewFilter === f
                        ? "bg-ink text-paper"
                        : "bg-chip text-muted-ink"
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
                {reviewItems.slice(0, 40).map((item) => (
                  <div
                    key={`${item.code}:${item.idx}`}
                    data-squircle
                    className="space-y-2 rounded-[18px] border border-hairline bg-surface-raised p-4"
                  >
                    <div className="flex items-center justify-between gap-2 text-[10.5px] font-bold">
                      <span className="text-muted-ink">
                        {item.code} · Q{item.idx + 1}
                      </span>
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

          {!isPremium && (
            <div data-squircle className="space-y-2.5 rounded-[20px] border border-hairline bg-accent-tint/55 p-4">
              <p className="text-sm font-extrabold text-ink">
                Want to push this past 300?
              </p>
              <p className="text-xs text-muted-ink">
                Unlock unlimited /400 mocks with the 3-month pass ({quarterPriceText}).
              </p>
              <Link
                href="/subscription"
                className="accent-transition block w-full rounded-full bg-accent py-3 text-center text-xs font-extrabold text-on-accent"
              >
                See Pro Plans
              </Link>
            </div>
          )}

          <button
            type="button"
            onClick={() => setStage("setup")}
            className="min-h-12 w-full rounded-full border border-hairline bg-surface-raised text-xs font-extrabold text-ink"
          >
            Back to Mock Setup
          </button>
        </div>
      </main>
    );
  }

  // EXAM STAGE: reuses /quiz visual design with long-passage support for CBT
  const isRedTimer = secondsLeft <= 120;
  const isAmberTimer = !isRedTimer && secondsLeft <= 600;
  const isFlagged = Boolean(flagged[currentKey]);
  const pickedOpt = answers[currentKey];
  const totalAnswered = mapSubjects.reduce((sum, s) => sum + s.answered, 0);
  const totalQuestions = mapSubjects.reduce((sum, s) => sum + s.total, 0);
  const progressPct = totalQuestions > 0 ? (totalAnswered / totalQuestions) * 100 : 0;
  const isPassageExpanded = expandedPassageKey === currentKey;
  const instructionText = currentQ?.sectionInstruction?.trim() || "";
  const isLongInstruction = instructionText.length > 180;
  const isLongStem = Boolean(currentQ && currentQ.stem.length > 380);

  return (
    <div className="fixed inset-0 flex flex-col overflow-hidden bg-paper text-ink">
      {/* Top CBT bar */}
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

          {/* Spring overall progress bar (matching /quiz) */}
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
              aria-label="Open calculator"
              title="Calculator"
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
              Submit
            </button>
          </div>
        </div>

        {/* Subject switcher pills */}
        <div className="no-scrollbar mx-auto mt-2 flex w-full max-w-lg gap-1.5 overflow-x-auto">
          {mapSubjects.map((sub, idx) => {
            const active = idx === subjectIdx;
            return (
              <button
                key={sub.code}
                type="button"
                onClick={() => {
                  triggerHaptic("tap", haptics);
                  setSubjectIdx(idx);
                }}
                className={`shrink-0 rounded-full border px-3 py-1 text-[11px] font-extrabold tabular-nums transition-colors ${
                  active
                    ? "border-ink bg-ink text-paper"
                    : "border-hairline bg-surface-raised text-ink"
                }`}
              >
                {sub.code} {sub.answered}/{sub.total}
              </button>
            );
          })}
        </div>
      </header>

      {/* Single-Question Center Stage (matching /quiz layout & OptionCard) */}
      <main className="custom-scrollbar min-h-0 flex-1 overflow-y-auto px-5 pt-3 pb-24">
        <div className="mx-auto w-full max-w-lg">
          {currentQ ? (
            <div>
              {/* Eyebrow + metadata + flag */}
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-muted-ink">
                  {SUBJECT_TITLES[activeSubjectCode] || activeSubjectCode} ·{" "}
                  <span className="tabular-nums text-ink">
                    {currentQIdx + 1}/{activeQuestions.length}
                  </span>
                </p>
                <div className="flex flex-wrap items-center gap-1.5">
                  {currentQ.examYear && (
                    <span className="rounded-full bg-chip px-2.5 py-0.5 text-[10.5px] font-bold text-muted-ink tabular-nums">
                      JAMB {currentQ.examYear}
                    </span>
                  )}
                  {currentQ.topic && (
                    <span className="rounded-full bg-accent-tint px-2.5 py-0.5 text-[10.5px] font-bold text-ink capitalize">
                      {currentQ.topic}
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

              {/* Instruction or long English comprehension passage */}
              {instructionText && (
                isLongInstruction ? (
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
                )
              )}

              {/* Diagram image */}
              {currentQ.imageUrl && (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={currentQ.imageUrl}
                  alt="Question diagram"
                  onClick={() => setZoomImg(currentQ.imageUrl!)}
                  className="mb-3 max-h-56 w-full cursor-zoom-in rounded-[16px] border border-hairline bg-surface-raised object-contain"
                />
              )}

              {/* Question Stem (normal /quiz display typography, scroll/expand for long paragraphs) */}
              <div className="space-y-1.5">
                <h1
                  className={`font-display font-bold tracking-tight text-ink text-pretty whitespace-pre-line break-words ${getQuestionSizeClass(currentQ.stem.length)} ${
                    isLongStem && !isPassageExpanded
                      ? "custom-scrollbar max-h-[32dvh] overflow-y-auto pr-1"
                      : ""
                  }`}
                >
                  <ChemText text={currentQ.stem} />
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

              {/* Options A-D reusing /quiz OptionCard with stable index keys (zero remount flicker) */}
              <div className="mt-5 space-y-2.5">
                {currentQ.options.map((opt, idx) => (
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
                Keys: A-D answer · P/← prev · N/→ next · R flag · S submit
              </p>
            </div>
          ) : (
            <p className="py-16 text-center text-sm text-muted-ink">
              No questions found for {activeSubjectCode}.
            </p>
          )}
        </div>
      </main>

      {/* Bottom CBT navigation bar */}
      <footer className="shrink-0 border-t border-hairline bg-paper px-3 py-2.5 pb-[max(0.65rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto grid w-full max-w-lg grid-cols-4 gap-2">
          <button
            type="button"
            onClick={goPrev}
            disabled={subjectIdx === 0 && currentQIdx === 0}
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
            Map {currentQIdx + 1}/{activeQuestions.length}
          </button>
          <button
            type="button"
            onClick={goNext}
            className="accent-transition min-h-12 rounded-full bg-ink text-xs font-extrabold text-paper"
          >
            {subjectIdx === selectedCodes.length - 1 &&
            currentQIdx === activeQuestions.length - 1
              ? "Done"
              : "Next"}
          </button>
        </div>
      </footer>

      <CbtCalculatorModal open={calcOpen} onClose={() => setCalcOpen(false)} />

      <CbtQuestionMapSheet
        open={mapOpen}
        subjects={mapSubjects}
        activeSubjectIdx={subjectIdx}
        activeQIdx={currentQIdx}
        answers={answers}
        flagged={flagged}
        onSelectSubject={(idx) => setSubjectIdx(idx)}
        onJump={(sIdx, qIdx) => {
          const code = selectedCodes[sIdx];
          setSubjectIdx(sIdx);
          if (code) setQIndices((prev) => ({ ...prev, [code]: qIdx }));
        }}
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
            aria-label="Submit exam confirmation"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              data-squircle
              className="w-full max-w-sm space-y-4 rounded-[24px] border border-hairline bg-paper p-5 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-extrabold text-ink">
                  Submit JAMB Mock?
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
              <div className="space-y-1.5 text-xs">
                {mapSubjects.map((s) => (
                  <div
                    key={s.code}
                    className="flex items-center justify-between rounded-xl bg-surface-raised px-3 py-2 font-bold tabular-nums"
                  >
                    <span>{s.label}</span>
                    <span className={s.answered < s.total ? "text-amber-600 dark:text-amber-400" : "text-emerald-600 dark:text-emerald-400"}>
                      {s.answered}/{s.total} answered
                    </span>
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setSubmitModalOpen(false)}
                  className="min-h-11 flex-1 rounded-full border border-hairline bg-surface-raised text-xs font-bold text-ink"
                >
                  Keep going
                </button>
                <button
                  type="button"
                  onClick={finishExam}
                  className="min-h-11 flex-1 rounded-full bg-accent text-xs font-extrabold text-on-accent"
                >
                  Submit now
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
            <img
              src={zoomImg}
              alt="Zoomed diagram"
              className="max-h-[85dvh] max-w-full rounded-xl bg-white object-contain"
            />
          </div>,
          document.body
        )}
    </div>
  );
}
