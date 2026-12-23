"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  CheckmarkCircle02Icon,
  Clock01Icon,
  Loading03Icon,
  Tick02Icon,
} from "@hugeicons/core-free-icons";
import { useAuth } from "@/components/AuthProvider";
import { ChemText } from "@/components/ChemText";
import { LegalBackButton } from "@/components/LegalBackButton";
import { supabase } from "@/lib/supabase";
import { buildWhatsAppParentPayUrl, getCourseMeta } from "@/lib/brand";
import { track } from "@/lib/telemetry";
import { triggerHaptic } from "@/lib/haptics";
import type { CourseSection, McqQuestion } from "@/types/quiz";

interface JambSubjectBank {
  code: string;
  title: string;
  questions: McqQuestion[];
}

const FREE_MOCK_KEY = "sability_jamb_free_mock_used";
const MOCK_DURATION_SEC = 40 * 60; // 40 min brisk full 4-subject mock

const JAMB_CODES = [
  "JAMB ENG",
  "JAMB MTH",
  "JAMB PHY",
  "JAMB CHM",
  "JAMB BIO",
  "JAMB ECO",
] as const;

function formatTimer(totalSec: number): string {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export default function JambMockPage() {
  const router = useRouter();
  const { user, profile, loading, firstName, usdNgnRate } = useAuth();
  const [banks, setBanks] = useState<JambSubjectBank[]>([]);
  const [fetching, setFetching] = useState(true);
  const [selectedCodes, setSelectedCodes] = useState<string[]>([
    "JAMB ENG",
    "JAMB PHY",
    "JAMB CHM",
    "JAMB BIO",
  ]);
  const [stage, setStage] = useState<"setup" | "exam" | "result">("setup");
  const [activeSubjectIdx, setActiveSubjectIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [secondsLeft, setSecondsLeft] = useState(MOCK_DURATION_SEC);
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

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/");
    }
  }, [loading, user, router]);

  useEffect(() => {
    let active = true;
    supabase
      .from("course_sections")
      .select("course_code, section_title, questions")
      .in("course_code", [...JAMB_CODES])
      .then(({ data }) => {
        if (!active) return;
        const grouped = new Map<string, McqQuestion[]>();
        ((data || []) as CourseSection[]).forEach((row) => {
          const prev = grouped.get(row.course_code) || [];
          const qs = (Array.isArray(row.questions) ? row.questions : []).filter(
            (q): q is McqQuestion => !q.type || q.type === "mcq"
          );
          grouped.set(row.course_code, [...prev, ...qs]);
        });

        const list: JambSubjectBank[] = JAMB_CODES.filter((code) =>
          grouped.has(code)
        ).map((code) => ({
          code,
          title: getCourseMeta(code, code).title,
          questions: grouped.get(code) || [],
        }));
        setBanks(list);
        setFetching(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (stage !== "exam") return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(id);
          setStage("result");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [stage]);

  const activeBanks = useMemo(
    () => selectedCodes.map((c) => banks.find((b) => b.code === c)).filter((b): b is JambSubjectBank => Boolean(b)),
    [selectedCodes, banks]
  );

  const resultStats = useMemo(() => {
    const perSubject = activeBanks.map((bank) => {
      let correct = 0;
      bank.questions.forEach((q, idx) => {
        const picked = answers[`${bank.code}:${idx}`];
        if (picked && picked === q.correct) correct += 1;
      });
      const outOf100 =
        bank.questions.length > 0
          ? Math.round((correct / bank.questions.length) * 100)
          : 0;
      return {
        code: bank.code,
        title: bank.title,
        correct,
        total: bank.questions.length,
        score100: outOf100,
      };
    });
    const predictedTotal = perSubject.reduce((sum, s) => sum + s.score100, 0);
    const weakest = [...perSubject].sort((a, b) => a.score100 - b.score100)[0];
    return { predictedTotal, perSubject, weakest };
  }, [activeBanks, answers]);

  const toggleOptionalSubject = (code: string) => {
    if (code === "JAMB ENG") return;
    triggerHaptic("tap", haptics);
    setSelectedCodes((prev) => {
      if (prev.includes(code)) {
        return prev.filter((c) => c !== code);
      }
      if (prev.length >= 4) {
        return [...prev.slice(0, 3), code];
      }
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
    setAnswers({});
    setActiveSubjectIdx(0);
    setSecondsLeft(MOCK_DURATION_SEC);
    setStage("exam");
    track("quiz_started", { mode: "jamb_mock", subjects: selectedCodes.join(",") });
  };

  const handleFinishMock = () => {
    triggerHaptic("tap", haptics);
    setStage("result");
    if (!isPremium && typeof window !== "undefined") {
      try {
        localStorage.setItem(FREE_MOCK_KEY, "1");
        setFreeMockUsed(true);
      } catch {
        // Ignore storage error
      }
    }
    track("quiz_completed", {
      mode: "jamb_mock",
      predicted_score: resultStats.predictedTotal,
    });
  };

  if (loading || !user || fetching) {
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

  const approxQuarterNaira = `₦${(Math.round((2.5 * usdNgnRate) / 50) * 50).toLocaleString("en-NG")}`;
  const parentUrl = buildWhatsAppParentPayUrl({
    name: firstName,
    trackLabel: "JAMB UTME",
    planLabel: "the 3-month Sability Pro JAMB Pass",
    priceText: `$2.50 / ~${approxQuarterNaira}`,
  });

  if (stage === "setup") {
    const blocked = !isPremium && freeMockUsed;
    return (
      <main className="min-h-[100dvh] bg-paper px-5 py-6 pb-20 text-ink">
        <div className="mx-auto w-full max-w-md space-y-5">
          <div className="flex items-center justify-between gap-3">
            <LegalBackButton />
            <span className="rounded-full bg-accent-tint px-3 py-1 text-[11px] font-extrabold text-ink">
              /400 Simulator
            </span>
          </div>

          <header className="space-y-1.5">
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink">
              JAMB CBT Mock Exam
            </h1>
            <p className="text-xs leading-relaxed text-muted-ink">
              Pick your 4-subject combination (Use of English is compulsory) to
              get a predicted score out of 400 and spot your weakest subject.
            </p>
          </header>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-ink">Choose 4 subjects</span>
              <span className="tabular-nums text-muted-ink">
                {selectedCodes.length} / 4 picked
              </span>
            </div>

            {banks.map((bank) => {
              const isEng = bank.code === "JAMB ENG";
              const picked = selectedCodes.includes(bank.code);
              return (
                <button
                  key={bank.code}
                  type="button"
                  onClick={() => toggleOptionalSubject(bank.code)}
                  data-squircle className={`flex w-full items-center justify-between gap-3 rounded-[16px] border px-4 py-3.5 text-left transition-colors ${
                    picked
                      ? "border-ink bg-accent-tint/65"
                      : "border-hairline bg-surface-raised hover:border-ink/30"
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-extrabold text-ink">
                      {bank.title}
                    </p>
                    <p className="text-[11px] text-muted-ink">
                      {bank.questions.length} syllabus questions
                      {isEng ? " · Compulsory" : ""}
                    </p>
                  </div>
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                      picked
                        ? "bg-accent text-on-accent"
                        : "border border-hairline bg-chip"
                    }`}
                  >
                    {picked && <HugeiconsIcon icon={Tick02Icon} size={13} />}
                  </span>
                </button>
              );
            })}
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
              <a
                href={parentUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="block w-full rounded-full border border-hairline bg-paper py-2.5 text-center text-xs font-bold text-ink"
              >
                Ask Parent / Sponsor on WhatsApp
              </a>
            </div>
          ) : (
            <button
              type="button"
              disabled={selectedCodes.length !== 4}
              onClick={handleStartMock}
              className="accent-transition w-full rounded-full bg-accent py-3.5 text-sm font-extrabold text-on-accent shadow-xs disabled:opacity-45"
            >
              {isPremium
                ? "Start JAMB Mock"
                : "Start Free Baseline Mock (/400)"}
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
            <span className="text-xs font-bold text-muted-ink">Mock report</span>
          </div>

          <section data-squircle className="rounded-[24px] border border-hairline bg-surface-raised p-6 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-accent-tint text-accent">
              <HugeiconsIcon icon={CheckmarkCircle02Icon} size={24} />
            </div>
            <p className="mt-3 text-xs font-bold uppercase tracking-wider text-muted-ink">
              Predicted JAMB Score
            </p>
            <p className="mt-1 font-display text-5xl font-extrabold tabular-nums text-ink">
              {resultStats.predictedTotal}
              <span className="text-xl font-bold text-muted-ink"> / 400</span>
            </p>
            {resultStats.weakest && (
              <p className="mt-2 text-xs text-muted-ink">
                Biggest boost opportunity:{" "}
                <strong className="text-ink">
                  {resultStats.weakest.title}
                </strong>{" "}
                ({resultStats.weakest.score100}/100)
              </p>
            )}
          </section>

          <section data-squircle className="space-y-3 rounded-[20px] border border-hairline bg-surface-raised p-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-muted-ink">
              Subject breakdown
            </h2>
            {resultStats.perSubject.map((sub) => (
              <div key={sub.code} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-ink">{sub.title}</span>
                  <span className="tabular-nums text-ink">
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

          {!isPremium && (
            <div data-squircle className="space-y-2.5 rounded-[20px] border border-hairline bg-accent-tint/55 p-4">
              <p className="text-sm font-extrabold text-ink">
                Want to push this past 300?
              </p>
              <p className="text-xs text-muted-ink">
                Unlock unlimited /400 mocks, ad-free AI explanations, and full
                Arena access with the 3-month JAMB Pass (~{approxQuarterNaira}).
              </p>
              <Link
                href="/subscription"
                className="accent-transition block w-full rounded-full bg-accent py-3 text-center text-xs font-extrabold text-on-accent"
              >
                See Pro Plans
              </Link>
              <a
                href={parentUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="block w-full rounded-full border border-ink/20 bg-surface-raised py-2.5 text-center text-xs font-bold text-ink"
              >
                Ask Parent / Sponsor on WhatsApp
              </a>
            </div>
          )}

          <button
            type="button"
            onClick={() => setStage("setup")}
            className="w-full rounded-full bg-chip py-3 text-xs font-extrabold text-ink"
          >
            Back to subject setup
          </button>
        </div>
      </main>
    );
  }

  const currentBank = activeBanks[activeSubjectIdx] || activeBanks[0];
  if (!currentBank) return null;

  return (
    <main className="min-h-[100dvh] bg-paper px-5 py-5 pb-28 text-ink">
      <div className="mx-auto w-full max-w-md space-y-4">
        <header className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-chip px-3.5 py-2 text-xs font-extrabold tabular-nums text-ink">
            <HugeiconsIcon icon={Clock01Icon} size={15} />
            {formatTimer(secondsLeft)}
          </span>
          <button
            type="button"
            onClick={handleFinishMock}
            className="accent-transition rounded-full bg-accent px-4 py-2 text-xs font-extrabold text-on-accent"
          >
            Submit mock
          </button>
        </header>

        {/* Subject tabs */}
        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
          {activeBanks.map((b, idx) => {
            const active = idx === activeSubjectIdx;
            const answered = b.questions.filter(
              (_, qIdx) => Boolean(answers[`${b.code}:${qIdx}`])
            ).length;
            return (
              <button
                key={b.code}
                type="button"
                onClick={() => setActiveSubjectIdx(idx)}
                className={`shrink-0 rounded-full border px-3.5 py-2 text-xs font-bold transition-colors ${
                  active
                    ? "border-ink bg-ink text-paper"
                    : "border-hairline bg-surface-raised text-ink"
                }`}
              >
                {b.code.replace("JAMB ", "")}{" "}
                <span className="tabular-nums opacity-75">
                  {answered}/{b.questions.length}
                </span>
              </button>
            );
          })}
        </div>

        <div className="space-y-4">
          {currentBank.questions.map((q, qIdx) => {
            const key = `${currentBank.code}:${qIdx}`;
            const picked = answers[key];
            return (
              <div
                key={key}
                data-squircle className="space-y-3 rounded-[18px] border border-hairline bg-surface-raised p-4"
              >
                <p className="text-sm font-bold leading-snug text-ink">
                  <span className="mr-1.5 text-muted-ink">{qIdx + 1}.</span>
                  <ChemText text={q.question} />
                </p>
                <div className="space-y-2">
                  {q.options.map((opt) => {
                    const selected = picked === opt;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => {
                          triggerHaptic("tap", haptics);
                          setAnswers((prev) => ({ ...prev, [key]: opt }));
                        }}
                        className={`flex w-full items-center justify-between gap-2 rounded-[12px] border px-3.5 py-2.5 text-left text-xs font-semibold transition-colors ${
                          selected
                            ? "border-ink bg-accent-tint text-ink font-bold"
                            : "border-hairline bg-paper text-ink hover:border-ink/30"
                        }`}
                      >
                        <span>
                          <ChemText text={opt} />
                        </span>
                        {selected && (
                          <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-accent text-on-accent">
                            <HugeiconsIcon icon={Tick02Icon} size={10} />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-3 pt-2">
          <button
            type="button"
            disabled={activeSubjectIdx === 0}
            onClick={() => {
              setActiveSubjectIdx((i) => Math.max(0, i - 1));
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className="rounded-full bg-chip px-5 py-2.5 text-xs font-bold text-ink disabled:opacity-40"
          >
            Previous subject
          </button>
          {activeSubjectIdx < activeBanks.length - 1 ? (
            <button
              type="button"
              onClick={() => {
                setActiveSubjectIdx((i) =>
                  Math.min(activeBanks.length - 1, i + 1)
                );
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className="rounded-full bg-ink px-5 py-2.5 text-xs font-bold text-paper"
            >
              Next subject
            </button>
          ) : (
            <button
              type="button"
              onClick={handleFinishMock}
              className="accent-transition rounded-full bg-accent px-5 py-2.5 text-xs font-extrabold text-on-accent"
            >
              Finish &amp; score
            </button>
          )}
        </div>
      </div>
    </main>
  );
}
