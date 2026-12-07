"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Cancel01Icon,
  Tick02Icon,
  Share08Icon,
  RotateLeft01Icon,
  Loading03Icon,
} from "@hugeicons/core-free-icons";
import { useAuth } from "@/components/AuthProvider";
import { ChemText } from "@/components/ChemText";
import { APP_NAME, getAccentSwatch, getCourseMeta } from "@/lib/brand";
import {
  isMtfQuestion,
  scoreQuestion,
  type CourseFormat,
  type CourseSection,
  type MtfAnswerMap,
  type UserAnswerValue,
} from "@/types/quiz";

interface SavedReviewPayload {
  courseCode: string;
  courseTitle: string;
  courseFormat?: CourseFormat;
  mode: "tutor" | "exam";
  studentName: string;
  sections: CourseSection[];
  userAnswers: Record<number, UserAnswerValue>;
  elapsedSeconds?: number;
  xpEarned?: number;
  lastOpener?: string;
}

function formatDuration(secs: number): string {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${m}:${s < 10 ? "0" : ""}${s}`;
}

function ResultsContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { profile, firstName } = useAuth();

  const urlCourse = searchParams.get("course") || "BCH 301";
  const urlTitle = searchParams.get("title") || "";
  const urlMode = searchParams.get("mode") === "exam" ? "exam" : "tutor";
  const urlFormat = searchParams.get("format") as CourseFormat | null;
  const urlScore = parseFloat(searchParams.get("score") || "0") || 0;
  const urlTotal = parseInt(searchParams.get("total") || "0", 10) || 0;

  const [reviewData, setReviewData] = useState<SavedReviewPayload | null>(null);
  const [showReviewList, setShowReviewList] = useState(false);
  const [displayScore, setDisplayScore] = useState(0);
  const [shareNote, setShareNote] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const raw = localStorage.getItem("quizzy_lastReview");
    if (raw) {
      try {
        setReviewData(JSON.parse(raw) as SavedReviewPayload);
      } catch {
        // Ignore
      }
    }
  }, []);

  const courseCode = reviewData?.courseCode || urlCourse;
  const meta = getCourseMeta(courseCode, urlTitle);
  const courseTitle = reviewData?.courseTitle || urlTitle || meta.title;
  const courseFormat: CourseFormat =
    reviewData?.courseFormat || urlFormat || meta.format;
  const mode = reviewData?.mode || urlMode;
  const studentName = firstName || reviewData?.studentName || "Scholar";

  const flatItems = useMemo(() => {
    if (!reviewData?.sections) return [];
    const list: {
      idx: number;
      sectionTitle: string;
      q: CourseSection["questions"][number];
      ans: UserAnswerValue | undefined;
      res: ReturnType<typeof scoreQuestion>;
    }[] = [];
    let g = 0;
    reviewData.sections.forEach((sec) => {
      sec.questions.forEach((q) => {
        const ans = reviewData.userAnswers[g];
        list.push({
          idx: g,
          sectionTitle: sec.section_title,
          q,
          ans,
          res: scoreQuestion(q, ans),
        });
        g++;
      });
    });
    return list;
  }, [reviewData]);

  const topicBars = useMemo(() => {
    if (!reviewData?.sections) return [];
    let offset = 0;
    return reviewData.sections.map((sec) => {
      let earned = 0;
      sec.questions.forEach((q, i) => {
        earned += scoreQuestion(q, reviewData.userAnswers[offset + i]).earned;
      });
      offset += sec.questions.length;
      const pct =
        sec.questions.length > 0
          ? Math.round((earned / sec.questions.length) * 100)
          : 0;
      return {
        title: sec.section_title,
        pct,
        isStrong: pct >= 70,
      };
    });
  }, [reviewData]);

  const total = flatItems.length || urlTotal;
  const earnedScore =
    flatItems.length > 0
      ? Number(
          flatItems.reduce((acc, item) => acc + item.res.earned, 0).toFixed(1)
        )
      : Math.round(urlScore * 10) / 10;
  const percentage = total > 0 ? Math.round((earnedScore / total) * 100) : 0;

  // Count up score from 0 over 900ms per Screen Specs
  useEffect(() => {
    const start = performance.now();
    const duration = 900;
    let frameId = 0;

    function tick(now: number) {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayScore(Math.round(earnedScore * eased));
      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      } else {
        setDisplayScore(Math.round(earnedScore));
      }
    }

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [earnedScore]);

  const headline = useMemo(() => {
    if (percentage >= 80) return "omoooo, you sabi";
    if (percentage >= 65) return `clean work, ${studentName}`;
    if (percentage >= 50) return "steady progress, keep going";
    return "no stress, review & bounce back";
  }, [percentage, studentName]);

  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (percentage / 100) * circumference;

  const xpEarned = reviewData?.xpEarned || Math.max(10, Math.round(earnedScore * 10));
  const streakCount = profile?.streak_count || 1;
  const timeTakenText = formatDuration(reviewData?.elapsedSeconds || 60);

  const handleShareCard = async () => {
    const swatch = getAccentSwatch(profile?.accent_color);
    const canvas = document.createElement("canvas");
    canvas.width = 900;
    canvas.height = 1120;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Paper background
    ctx.fillStyle = "#F4F1EC";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle accent glow at bottom
    const grad = ctx.createRadialGradient(450, 980, 40, 450, 980, 420);
    grad.addColorStop(0, swatch.tint);
    grad.addColorStop(1, "rgba(244,241,236,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 560, 900, 560);

    // Brand header
    ctx.fillStyle = "#1C1B19";
    ctx.font = "bold 36px sans-serif";
    ctx.fillText(APP_NAME, 64, 92);

    ctx.fillStyle = "#6B6760";
    ctx.font = "600 24px sans-serif";
    ctx.fillText(`${courseCode} · ${courseTitle}`, 64, 146);

    // Score card
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.roundRect(64, 195, 772, 360, 28);
    ctx.fill();

    ctx.fillStyle = swatch.hex;
    ctx.font = "bold 120px sans-serif";
    ctx.fillText(`${percentage}%`, 112, 345);

    ctx.fillStyle = "#1C1B19";
    ctx.font = "bold 38px sans-serif";
    ctx.fillText(`${earnedScore}/${total} · ${headline}`, 112, 420);

    ctx.fillStyle = "#6B6760";
    ctx.font = "500 24px sans-serif";
    ctx.fillText(
      `${studentName} · ${streakCount} day streak · +${xpEarned} XP`,
      112,
      486
    );

    // Topic highlights
    ctx.fillStyle = "#1C1B19";
    ctx.font = "bold 26px sans-serif";
    ctx.fillText("Topic highlights", 64, 630);

    topicBars.slice(0, 4).forEach((bar, i) => {
      const y = 680 + i * 82;
      ctx.fillStyle = "#1C1B19";
      ctx.font = "600 22px sans-serif";
      ctx.fillText(bar.title.slice(0, 42), 64, y);

      ctx.fillStyle = "#E3E0DB";
      ctx.beginPath();
      ctx.roundRect(64, y + 16, 772, 16, 8);
      ctx.fill();

      ctx.fillStyle = bar.isStrong ? swatch.hex : "#1C1B19";
      ctx.beginPath();
      ctx.roundRect(64, y + 16, Math.max(24, (772 * bar.pct) / 100), 16, 8);
      ctx.fill();
    });

    canvas.toBlob(async (blob) => {
      if (!blob) return;
      const file = new File([blob], `${courseCode}-result.png`, {
        type: "image/png",
      });

      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({
            title: `${APP_NAME} · ${courseCode}`,
            text: `Scored ${percentage}% on ${courseCode}!`,
            files: [file],
          });
          return;
        } catch {
          // Fall through to download
        }
      }

      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${courseCode.replace(/\s+/g, "-")}-quizzy-result.png`;
      a.click();
      URL.revokeObjectURL(url);
      setShareNote("Result card downloaded! Share it on WhatsApp or X.");
    }, "image/png");
  };

  return (
    <div className="relative flex min-h-[100dvh] flex-col bg-paper text-ink">
      {/* Ambient bottom glow behind pinned bar */}
      <div
        className="pointer-events-none fixed bottom-0 left-1/2 h-[220px] w-[420px] -translate-x-1/2 rounded-full blur-[72px] opacity-60"
        style={{ background: "var(--accent-glow)" }}
        aria-hidden="true"
      />

      {/* Header */}
      <header className="relative z-10 mx-auto flex w-full max-w-md items-center gap-3 px-5 pt-5 pb-2">
        <button
          type="button"
          onClick={() => {
            if (typeof window !== "undefined") {
              try {
                sessionStorage.setItem("quizzy_active_tab", "home");
              } catch {
                // Ignore storage errors
              }
            }
            router.replace("/?tab=home");
          }}
          aria-label="Close results"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-ink/20 bg-surface text-ink transition-transform active:scale-95"
        >
          <HugeiconsIcon icon={Cancel01Icon} size={17} />
        </button>
        <h1 className="font-display text-lg font-extrabold text-ink">
          Results
        </h1>
      </header>

      <main className="relative z-10 mx-auto w-full max-w-md flex-1 px-5 pt-4 pb-32 space-y-6">
        {/* Progress Ring & Score */}
        <section className="flex flex-col items-center text-center">
          <div className="relative flex items-center justify-center">
            <svg className="h-40 w-40 -rotate-90" viewBox="0 0 156 156">
              <circle
                cx="78"
                cy="78"
                r={radius}
                fill="none"
                stroke="#E3E0DB"
                strokeWidth="12"
              />
              <motion.circle
                cx="78"
                cy="78"
                r={radius}
                fill="none"
                stroke="var(--accent)"
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray={circumference}
                initial={{ strokeDashoffset: circumference }}
                animate={{ strokeDashoffset: dashOffset }}
                transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
              />
            </svg>
            <div className="absolute flex flex-col items-center">
              <div className="flex items-baseline font-display leading-none">
                <span className="text-[40px] font-extrabold tabular-nums text-ink">
                  {displayScore}
                </span>
                <span className="text-lg font-bold text-muted-ink">
                  /{total}
                </span>
              </div>
              <span className="mt-1 text-sm font-semibold text-muted-ink tabular-nums">
                {percentage}%
              </span>
            </div>
          </div>

          <h2 className="mt-4 font-display text-[28px] font-extrabold tracking-tight text-ink">
            {headline}
          </h2>
          <p className="mt-1 text-sm text-muted-ink">
            {courseCode} · {courseTitle}{" "}
            {courseFormat !== "cbt" ? "(Study practice)" : ""}
          </p>
        </section>

        {/* Three Stat Cards */}
        <section className="grid grid-cols-3 gap-2.5">
          <div className="rounded-[16px] border border-hairline bg-surface p-3.5 text-center">
            <p className="font-display text-xl font-extrabold tabular-nums text-ink">
              +{xpEarned}
            </p>
            <p className="mt-0.5 text-[11px] font-medium text-muted-ink">
              XP earned
            </p>
          </div>
          <div className="rounded-[16px] border border-hairline bg-surface p-3.5 text-center">
            <p className="font-display text-xl font-extrabold tabular-nums text-ink">
              {streakCount}
            </p>
            <p className="mt-0.5 text-[11px] font-medium text-muted-ink">
              day streak
            </p>
          </div>
          <div className="rounded-[16px] border border-hairline bg-surface p-3.5 text-center">
            <p className="font-display text-xl font-extrabold tabular-nums text-ink">
              {timeTakenText}
            </p>
            <p className="mt-0.5 text-[11px] font-medium text-muted-ink">
              time taken
            </p>
          </div>
        </section>

        {/* By Topic Breakdown */}
        {topicBars.length > 0 && (
          <section className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted-ink">
              By topic
            </h3>
            <div className="space-y-3 rounded-[18px] border border-hairline bg-surface p-4">
              {topicBars.map((topic) => (
                <div key={topic.title} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="truncate font-bold text-ink">
                      {topic.title}
                    </span>
                    {topic.isStrong ? (
                      <span className="shrink-0 font-semibold text-muted-ink">
                        Strong
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          router.push(
                            `/quiz?course=${encodeURIComponent(courseCode)}&title=${encodeURIComponent(courseTitle)}&section=${encodeURIComponent(topic.title)}&mode=tutor&format=${courseFormat}`
                          )
                        }
                        className="shrink-0 font-bold text-accent underline underline-offset-2"
                      >
                        Needs work
                      </button>
                    )}
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-chip">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.max(6, topic.pct)}%` }}
                      transition={{ duration: 0.7, ease: "easeOut" }}
                      className={`h-full rounded-full ${
                        topic.isStrong ? "bg-accent" : "bg-ink"
                      }`}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {shareNote && (
          <p className="text-center text-xs font-semibold text-ink">
            {shareNote}
          </p>
        )}

        {/* Expandable Answer Review */}
        {showReviewList && flatItems.length > 0 && (
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-muted-ink">
                Answer review
              </h3>
              <button
                type="button"
                onClick={() =>
                  router.push(
                    `/quiz?course=${encodeURIComponent(courseCode)}&title=${encodeURIComponent(courseTitle)}&mode=${mode}&format=${courseFormat}&fresh=1`
                  )
                }
                className="inline-flex items-center gap-1 text-xs font-bold text-accent"
              >
                <HugeiconsIcon icon={RotateLeft01Icon} size={13} />
                <span>Retake</span>
              </button>
            </div>

            <div className="space-y-3">
              {flatItems.map(({ idx, sectionTitle, q, ans, res }) => (
                <div
                  key={idx}
                  className={`rounded-[16px] border p-4 ${
                    res.isFullyCorrect
                      ? "border-ink/25 bg-surface"
                      : "border-danger/35 bg-danger-tint/45"
                  }`}
                >
                  <p className="text-[11px] font-semibold text-muted-ink">
                    Q{idx + 1} · {sectionTitle}
                  </p>
                  <p className="mt-1 text-sm font-bold text-ink">
                    <ChemText text={q.question} />
                  </p>

                  {!isMtfQuestion(q) ? (
                    <div className="mt-2.5 space-y-1 text-xs">
                      <p
                        className={
                          res.isFullyCorrect
                            ? "font-semibold text-ink"
                            : "font-semibold text-danger"
                        }
                      >
                        Your answer:{" "}
                        <ChemText
                          text={typeof ans === "string" ? ans : "Skipped"}
                        />
                      </p>
                      {!res.isFullyCorrect && (
                        <p className="font-semibold text-ink">
                          <HugeiconsIcon
                            icon={Tick02Icon}
                            size={12}
                            className="mr-1 inline"
                          />
                          Correct: <ChemText text={q.correct} />
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="mt-2 space-y-1 text-xs">
                      {q.options.map((stmt, sIdx) => {
                        const picks = (
                          ans && typeof ans === "object" ? ans : {}
                        ) as MtfAnswerMap;
                        const uPick = picks[sIdx] || "Skip";
                        const cPick = q.correct[sIdx];
                        return (
                          <p key={sIdx} className="text-ink/85">
                            {String.fromCharCode(65 + sIdx)}.{" "}
                            <ChemText text={stmt} /> ({uPick} / {cPick})
                          </p>
                        );
                      })}
                    </div>
                  )}

                  {q.explanation && (
                    <p className="mt-2.5 border-t border-hairline pt-2 text-xs leading-relaxed text-muted-ink">
                      <ChemText text={q.explanation} />
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}
      </main>

      {/* Pinned Bottom Glass Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-20 mx-auto w-full max-w-md px-5 pb-6 pt-3">
        <div className="glass-light grid grid-cols-2 gap-2.5 rounded-full p-2">
          <button
            type="button"
            onClick={() => setShowReviewList((v) => !v)}
            className="rounded-full border border-ink/25 bg-surface py-3 text-sm font-bold text-ink transition-transform active:scale-[0.97]"
          >
            {showReviewList ? "Hide review" : "Review answers"}
          </button>
          <button
            type="button"
            onClick={handleShareCard}
            className="accent-transition inline-flex items-center justify-center gap-1.5 rounded-full bg-accent py-3 text-sm font-bold text-on-accent shadow-sm transition-transform active:scale-[0.97]"
          >
            <HugeiconsIcon icon={Share08Icon} size={15} />
            <span>Share result</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default function ResultsPage() {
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
      <ResultsContent />
    </Suspense>
  );
}
