"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowLeft01Icon,
  Loading03Icon,
  SentIcon,
} from "@hugeicons/core-free-icons";
import { useAuth } from "@/components/AuthProvider";
import { ChemText } from "@/components/ChemText";
import { useVisualViewport } from "@/components/arenas/useVisualViewport";
import { getSoloMcqSeeds } from "@/lib/arenaQuestions";
import { supabase } from "@/lib/supabase";
import { triggerHaptic } from "@/lib/haptics";
import { isGermanQuestion, isMtfQuestion, type CourseSection } from "@/types/quiz";

interface SoloQuestion {
  question: string;
  options: [string, string, string, string] | string[];
  correctIndex: number;
  explanation: string;
}

type SoloMsg =
  | { id: string; sender: "bot"; kind: "question"; qNum: number; q: SoloQuestion; time: string }
  | { id: string; sender: "bot"; kind: "correct" | "checkpoint" | "missed" | "info" | "summary"; title?: string; body: string; answerLine?: string; time: string }
  | { id: string; sender: "user"; body: string; time: string };

const LETTERS = ["A", "B", "C", "D"] as const;
const QUESTION_DURATION_MS = 20_000;

const SLUG_TO_COURSES: Record<string, string[]> = {
  "general-knowledge": ["JAMB ENG", "JAMB PHY", "JAMB CHM", "JAMB BIO"],
  "physics-lab": ["JAMB PHY"],
  "chemistry-clash": ["JAMB CHM"],
  "english-lexis": ["JAMB ENG"],
  "biology-sprint": ["JAMB BIO"],
  "futa-biochem": ["BCH 301", "BCH 303", "BCH 307"],
};

function nowClock(): string {
  return new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

function shuffle<T>(items: T[]): T[] {
  const arr = items.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function nextId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

function parseUserOption(input: string, options: string[]): number | null {
  const cleaned = input.trim();
  const letterMatch = cleaned.match(/^(?:option\s+)?([a-dA-D])[.)\s]*$/);
  if (letterMatch) {
    const idx = LETTERS.indexOf(letterMatch[1].toUpperCase() as (typeof LETTERS)[number]);
    if (idx >= 0 && idx < options.length) return idx;
  }
  const lower = cleaned.toLowerCase();
  const exactIdx = options.findIndex((o) => o.trim().toLowerCase() === lower);
  return exactIdx >= 0 ? exactIdx : null;
}

function BotHeader() {
  return (
    <div className="mb-0.5 flex items-center gap-1.5">
      <span className="arena-accent-ink text-[11.5px] font-extrabold">Sability Bot</span>
      <span className="rounded bg-accent-tint px-1 py-px text-[9px] font-extrabold tracking-wide text-ink uppercase">
        Bot
      </span>
    </div>
  );
}

export default function SoloCheckpointArenaPage() {
  const params = useParams<{ slug: string }>();
  const slug = String(params?.slug || "");
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const { user, profile, loading, updateProfile } = useAuth();
  const viewport = useVisualViewport();

  const [roomName, setRoomName] = useState("Solo Checkpoints");
  const [pool, setPool] = useState<SoloQuestion[]>([]);
  const [fetching, setFetching] = useState(true);

  const [messages, setMessages] = useState<SoloMsg[]>([]);
  const [qIndex, setQIndex] = useState(1);
  const [checkpoint, setCheckpoint] = useState(0);
  const [bestQuestion, setBestQuestion] = useState(0);
  const [points, setPoints] = useState(0);
  const [currentQ, setCurrentQ] = useState<SoloQuestion | null>(null);
  const [status, setStatus] = useState<"playing" | "missed" | "finished">("playing");
  const [botReplying, setBotReplying] = useState(false);
  const [msLeft, setMsLeft] = useState(QUESTION_DURATION_MS);
  const [input, setInput] = useState("");
  const [cashingOut, setCashingOut] = useState(false);

  const deckPosRef = useRef(0);
  const feedRef = useRef<HTMLDivElement>(null);
  const replyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const nextTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const deadlineRef = useRef<number>(0);
  const timedOutRef = useRef(false);
  const currentQRef = useRef<SoloQuestion | null>(null);
  const haptics = Boolean(profile?.haptics_enabled);

  useEffect(() => {
    currentQRef.current = currentQ;
  }, [currentQ]);

  useEffect(() => {
    if (!loading && !user) router.replace("/");
  }, [loading, user, router]);

  const drawQuestion = useCallback((sourcePool: SoloQuestion[]): SoloQuestion => {
    const q = sourcePool[deckPosRef.current % sourcePool.length];
    deckPosRef.current += 1;
    return q;
  }, []);

  const resetTimer = useCallback(() => {
    timedOutRef.current = false;
    deadlineRef.current = Date.now() + QUESTION_DURATION_MS;
    setMsLeft(QUESTION_DURATION_MS);
  }, []);

  // Clear pending timers on unmount
  useEffect(() => {
    return () => {
      if (replyTimerRef.current) clearTimeout(replyTimerRef.current);
      if (nextTimerRef.current) clearTimeout(nextTimerRef.current);
    };
  }, []);

  // Load room metadata and objective MCQ pool from Supabase + seed fallback
  useEffect(() => {
    if (!slug) return;
    let active = true;
    const courseCodes = SLUG_TO_COURSES[slug] || ["JAMB ENG", "JAMB PHY", "JAMB CHM", "JAMB BIO"];

    Promise.all([
      supabase
        .from("arena_rooms")
        .select("name")
        .eq("slug", slug)
        .maybeSingle(),
      supabase
        .from("course_sections")
        .select("course_code, questions")
        .in("course_code", courseCodes),
    ]).then(([roomRes, secRes]) => {
      if (!active) return;
      if (roomRes.data?.name) setRoomName(roomRes.data.name);

      // Always lead with crisp 1-2 word built-in MCQ seeds so fast chat rounds never lag
      const loaded: SoloQuestion[] = [];
      const seeds = getSoloMcqSeeds(slug);
      for (const seed of seeds) {
        if (!seed.options || seed.options.length < 2) continue;
        const firstLetter = String(seed.acceptedAnswers[0] || "A").toUpperCase();
        const cIdx = Math.max(0, LETTERS.indexOf(firstLetter as (typeof LETTERS)[number]));
        loaded.push({
          question: seed.text,
          options: seed.options.slice(0, 4),
          correctIndex: cIdx,
          explanation: seed.explanation || "",
        });
      }

      // Only add course_sections MCQs when every option is short (max ~2 words / 28 chars)
      const rows = (secRes.data || []) as Pick<CourseSection, "course_code" | "questions">[];
      for (const row of rows) {
        const qs = Array.isArray(row.questions) ? row.questions : [];
        for (const q of qs) {
          if (
            isMtfQuestion(q) ||
            isGermanQuestion(q) ||
            !Array.isArray(q.options) ||
            q.options.length < 2
          ) continue;
          if (q.question.length > 120) continue;
          const opts = q.options.slice(0, 4);
          if (opts.some((o) => o.trim().length > 28)) continue;
          let correctIdx = opts.findIndex(
            (o) => o.trim().toLowerCase() === String(q.correct || "").trim().toLowerCase()
          );
          if (correctIdx < 0) {
            const letterIdx = LETTERS.indexOf(
              String(q.correct || "").trim().toUpperCase() as (typeof LETTERS)[number]
            );
            if (letterIdx >= 0 && letterIdx < opts.length) correctIdx = letterIdx;
          }
          if (correctIdx < 0) continue;
          if (!loaded.some((x) => x.question === q.question)) {
            loaded.push({
              question: q.question,
              options: opts,
              correctIndex: correctIdx,
              explanation: q.explanation || "",
            });
          }
        }
      }

      const shuffled = shuffle(loaded);
      setPool(shuffled);
      if (shuffled.length > 0) {
        deckPosRef.current = 1;
        const firstQ = shuffled[0];
        setCurrentQ(firstQ);
        timedOutRef.current = false;
        deadlineRef.current = Date.now() + QUESTION_DURATION_MS;
        setMsLeft(QUESTION_DURATION_MS);
        setMessages([
          {
            id: nextId("intro"),
            sender: "bot",
            kind: "info",
            title: "Solo Checkpoints",
            body: "20s per question. Type A, B, C, or D to lock in your ONE shot. Checkpoints unlock every 5 correct answers (Q5, Q10, Q15...).",
            time: nowClock(),
          },
          {
            id: nextId("q"),
            sender: "bot",
            kind: "question",
            qNum: 1,
            q: firstQ,
            time: nowClock(),
          },
        ]);
      }
      setFetching(false);
    });

    return () => {
      active = false;
    };
  }, [slug]);

  // Live per-question countdown timer (pauses while bot is replying or session paused)
  useEffect(() => {
    if (fetching || status !== "playing" || !currentQ || botReplying) return;
    if (!deadlineRef.current) {
      deadlineRef.current = Date.now() + QUESTION_DURATION_MS;
    }

    const id = setInterval(() => {
      const rem = Math.max(0, deadlineRef.current - Date.now());
      setMsLeft(rem);
      if (rem === 0 && !timedOutRef.current) {
        timedOutRef.current = true;
        clearInterval(id);
        const q = currentQRef.current;
        if (!q) return;
        const correctLetter = LETTERS[q.correctIndex];
        const correctText = q.options[q.correctIndex];
        triggerHaptic("wrong", haptics);
        setBotReplying(true);
        if (replyTimerRef.current) clearTimeout(replyTimerRef.current);
        replyTimerRef.current = setTimeout(() => {
          setBotReplying(false);
          setStatus("missed");
          setMessages((prev) => [
            ...prev,
            {
              id: nextId("timeout"),
              sender: "bot",
              kind: "missed",
              title: "Time's up!",
              answerLine: `Answer: ${correctLetter}. ${correctText}`,
              body:
                q.explanation ||
                "Choose below to retry from your checkpoint or round up your score.",
              time: nowClock(),
            },
          ]);
        }, 220);
      }
    }, 100);

    return () => clearInterval(id);
  }, [fetching, status, currentQ, botReplying, haptics]);

  useEffect(() => {
    const el = feedRef.current;
    if (!el) return;
    const raf = window.requestAnimationFrame(() => {
      el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    });
    return () => window.cancelAnimationFrame(raf);
  }, [messages.length, botReplying]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (status !== "playing" || !currentQ || botReplying) return;
    const raw = input.trim();
    if (!raw) return;
    setInput("");
    triggerHaptic("tap", haptics);

    const userMsg: SoloMsg = {
      id: nextId("u"),
      sender: "user",
      body: raw,
      time: nowClock(),
    };

    const chosenIdx = parseUserOption(raw, currentQ.options);
    if (chosenIdx === null) {
      setMessages((prev) => [...prev, userMsg]);
      setBotReplying(true);
      if (replyTimerRef.current) clearTimeout(replyTimerRef.current);
      replyTimerRef.current = setTimeout(() => {
        setBotReplying(false);
        setMessages((prev) => [
          ...prev,
          {
            id: nextId("hint"),
            sender: "bot",
            kind: "info",
            body: "Type A, B, C, or D to lock in your answer for this question.",
            time: nowClock(),
          },
        ]);
      }, 220);
      return;
    }

    const correctLetter = LETTERS[currentQ.correctIndex];
    const correctText = currentQ.options[currentQ.correctIndex];

    // Show the user's bubble at 0ms, then choreograph the bot reply beat
    setMessages((prev) => [...prev, userMsg]);
    setBotReplying(true);
    timedOutRef.current = true;

    if (chosenIdx === currentQ.correctIndex) {
      const clearedQ = qIndex;
      const reachedCheckpoint = clearedQ % 5 === 0;
      const explanation = currentQ.explanation;
      const nextQNum = clearedQ + 1;
      const nextQ = drawQuestion(pool);

      if (replyTimerRef.current) clearTimeout(replyTimerRef.current);
      replyTimerRef.current = setTimeout(() => {
        triggerHaptic("correct", haptics);
        setPoints((p) => p + 10);
        setBestQuestion((b) => Math.max(b, clearedQ));
        if (reachedCheckpoint) setCheckpoint(clearedQ);

        const additions: SoloMsg[] = [
          {
            id: nextId("ok"),
            sender: "bot",
            kind: "correct",
            title: "Correct! +10 pts",
            answerLine: `${correctLetter}. ${correctText}`,
            body: explanation,
            time: nowClock(),
          },
        ];
        if (reachedCheckpoint) {
          additions.push({
            id: nextId("cp"),
            sender: "bot",
            kind: "checkpoint",
            title: `Checkpoint reached: Q${clearedQ}`,
            body: `Q${clearedQ} is now locked in. If you miss later, you can jump right back here.`,
            time: nowClock(),
          });
        }
        setMessages((prev) => [...prev, ...additions]);

        if (nextTimerRef.current) clearTimeout(nextTimerRef.current);
        nextTimerRef.current = setTimeout(() => {
          setBotReplying(false);
          setQIndex(nextQNum);
          setCurrentQ(nextQ);
          resetTimer();
          setMessages((prev) => [
            ...prev,
            {
              id: nextId("q"),
              sender: "bot",
              kind: "question",
              qNum: nextQNum,
              q: nextQ,
              time: nowClock(),
            },
          ]);
        }, 480);
      }, 240);
    } else {
      const explanation = currentQ.explanation;
      if (replyTimerRef.current) clearTimeout(replyTimerRef.current);
      replyTimerRef.current = setTimeout(() => {
        triggerHaptic("wrong", haptics);
        setBotReplying(false);
        setStatus("missed");
        setMessages((prev) => [
          ...prev,
          {
            id: nextId("miss"),
            sender: "bot",
            kind: "missed",
            title: "Missed! One shot only.",
            answerLine: `Answer: ${correctLetter}. ${correctText}`,
            body:
              explanation ||
              "Choose below to retry from your checkpoint or round up your score.",
            time: nowClock(),
          },
        ]);
      }, 280);
    }
  };

  const handleReturnToCheckpoint = () => {
    if (pool.length === 0) return;
    triggerHaptic("tap", haptics);
    const resumeNum = checkpoint + 1;
    const nextQ = drawQuestion(pool);
    setQIndex(resumeNum);
    setCurrentQ(nextQ);
    setStatus("playing");
    resetTimer();
    setMessages((prev) => [
      ...prev,
      {
        id: nextId("resume"),
        sender: "bot",
        kind: "info",
        body:
          checkpoint > 0
            ? `Back at Checkpoint Q${checkpoint}. Let's go again from Q${resumeNum}!`
            : "Restarting from Q1. Lock in and reach Q5!",
        time: nowClock(),
      },
      {
        id: nextId("q"),
        sender: "bot",
        kind: "question",
        qNum: resumeNum,
        q: nextQ,
        time: nowClock(),
      },
    ]);
  };

  const handleCashOut = async () => {
    if (cashingOut) return;
    setCashingOut(true);
    triggerHaptic("tap", haptics);
    const earnedXp = Math.max(0, points);
    if (earnedXp > 0 && profile) {
      await updateProfile({ xp: (profile.xp || 0) + earnedXp });
    }
    setStatus("finished");
    setMessages((prev) => [
      ...prev,
      {
        id: nextId("sum"),
        sender: "bot",
        kind: "summary",
        title: "Session rounded up!",
        body: `Score: ${points} pts · Highest checkpoint: Q${checkpoint} · Best question cleared: Q${bestQuestion}${earnedXp > 0 ? ` · +${earnedXp} XP banked` : ""}`,
        time: nowClock(),
      },
    ]);
    setCashingOut(false);
  };

  const handlePlayAgain = () => {
    if (pool.length === 0) return;
    triggerHaptic("tap", haptics);
    const fresh = shuffle(pool);
    setPool(fresh);
    deckPosRef.current = 1;
    const firstQ = fresh[0];
    setQIndex(1);
    setCheckpoint(0);
    setBestQuestion(0);
    setPoints(0);
    setCurrentQ(firstQ);
    setStatus("playing");
    resetTimer();
    setMessages([
      {
        id: nextId("intro"),
        sender: "bot",
        kind: "info",
        title: "New Solo Run",
        body: "20s per question, one shot only. Hit Q5 to unlock your first checkpoint!",
        time: nowClock(),
      },
      {
        id: nextId("q"),
        sender: "bot",
        kind: "question",
        qNum: 1,
        q: firstQ,
        time: nowClock(),
      },
    ]);
  };

  if (loading || !user || fetching) {
    return (
      <main className="flex min-h-[100dvh] items-center justify-center bg-paper text-ink">
        <HugeiconsIcon icon={Loading03Icon} size={28} className="animate-spin text-accent" />
      </main>
    );
  }

  const roomInitial = Array.from(roomName)[0]?.toUpperCase() ?? "S";
  const nextCheckpoint = Math.ceil(qIndex / 5) * 5;
  const secondsLeft = Math.ceil(msLeft / 1000);
  const progressPct = Math.max(0, Math.min(100, (msLeft / QUESTION_DURATION_MS) * 100));
  const isUrgent = status === "playing" && secondsLeft <= 5;
  const bubbleAnim = reduceMotion
    ? {}
    : {
        initial: { opacity: 0, y: 10, scale: 0.96 },
        animate: { opacity: 1, y: 0, scale: 1 },
        transition: { type: "spring" as const, stiffness: 420, damping: 28 },
      };

  return (
    <div
      style={viewport ? { top: viewport.offsetTop, height: viewport.height } : { top: 0, height: "100dvh" }}
      className="fixed inset-x-0 flex flex-col overflow-hidden bg-paper text-ink"
    >
      {/* Full-width WhatsApp header */}
      <header className="w-full shrink-0 border-b border-hairline bg-paper px-2 py-1.5 pt-[max(0.4rem,env(safe-area-inset-top))]">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => router.replace("/arenas")}
            aria-label="Back to arenas"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-ink transition-colors hover:bg-chip active:scale-95"
          >
            <HugeiconsIcon icon={ArrowLeft01Icon} size={22} />
          </button>

          <span
            aria-hidden="true"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent font-display text-sm font-extrabold text-on-accent"
          >
            {roomInitial}
          </span>

          <div className="min-w-0 flex-1">
            <h1 className="truncate font-display text-[16px] leading-tight font-extrabold">
              {roomName}
            </h1>
            <p className="truncate text-[11px] font-semibold text-muted-ink tabular-nums">
              {botReplying
                ? "Sability Bot is typing..."
                : `Solo Checkpoints · Q${qIndex} · ${points} pts`}
            </p>
          </div>

          <span className="shrink-0 rounded-full bg-accent-tint px-3 py-1 text-[11px] font-extrabold text-ink tabular-nums">
            🏁 {checkpoint > 0 ? `Q${checkpoint}` : "Start"}
          </span>
        </div>
      </header>

      {/* Slim live timer & checkpoint bar */}
      <div className="w-full shrink-0 border-b border-hairline bg-surface px-3 py-1">
        <div className="flex items-center justify-between text-[11px] font-bold">
          <span className="text-muted-ink">
            One shot · Next checkpoint: Q{nextCheckpoint}
          </span>
          <span
            className={`tabular-nums font-extrabold ${
              isUrgent ? "text-danger" : "text-ink"
            }`}
          >
            {status === "playing" ? `${secondsLeft}s left` : status === "missed" ? "Paused" : "Done"}
          </span>
        </div>
        <div className="mt-1 h-[2.5px] w-full overflow-hidden rounded-full bg-chip">
          <div
            className={`h-full rounded-full transition-[width] duration-100 ease-linear ${
              isUrgent ? "bg-danger" : "bg-accent"
            }`}
            style={{ width: `${status === "playing" ? progressPct : 0}%` }}
          />
        </div>
      </div>

      {/* Full-width WhatsApp chat canvas with vector doodle wallpaper */}
      <div className="arena-whatsapp-bg relative min-h-0 w-full flex-1">
        <div
          ref={feedRef}
          className="custom-scrollbar h-full w-full overflow-y-auto overscroll-contain px-2 py-2 sm:px-5"
        >
          <ol className="flex flex-col pb-1">
            {messages.map((msg, idx) => {
              const prev = idx > 0 ? messages[idx - 1] : null;
              const sameSender = Boolean(prev && prev.sender === msg.sender);
              const spacingClass = idx === 0 ? "" : sameSender ? "mt-0.5" : "mt-2";

              if (msg.sender === "user") {
                return (
                  <motion.li
                    key={msg.id}
                    {...bubbleAnim}
                    className={`${spacingClass} flex justify-end`}
                  >
                    <div
                      className={`max-w-[82%] sm:max-w-[65%] rounded-[12px] ${
                        sameSender ? "" : "rounded-tr-[2px]"
                      } bg-accent px-2.5 py-1.5 text-on-accent shadow-xs`}
                    >
                      <p className="text-[14px] leading-snug font-medium break-words">
                        <span>{msg.body}</span>
                        <span className="ml-2 inline-flex items-center gap-0.5 align-bottom text-[10px] leading-none opacity-75 tabular-nums">
                          {msg.time}
                          <span aria-hidden="true" className="tracking-[-0.18em]">
                            ✓✓
                          </span>
                        </span>
                      </p>
                    </div>
                  </motion.li>
                );
              }

              if (msg.kind === "question") {
                return (
                  <motion.li
                    key={msg.id}
                    {...bubbleAnim}
                    className={`${spacingClass} flex justify-start`}
                  >
                    <div
                      className={`arena-chem max-w-[88%] sm:max-w-[70%] rounded-[12px] ${
                        sameSender ? "" : "rounded-tl-[2px]"
                      } border border-hairline bg-surface-raised px-3 py-2 text-ink shadow-xs`}
                    >
                      {!sameSender && <BotHeader />}
                      <p className="text-[14px] leading-snug font-bold">
                        <span className="mr-1.5 text-accent">Q{msg.qNum}.</span>
                        <ChemText text={msg.q.question} />
                      </p>
                      <div className="mt-1.5 space-y-0.5 border-t border-hairline/70 pt-1.5 text-[13px] leading-snug font-semibold">
                        {msg.q.options.map((opt, i) => (
                          <p key={`${msg.id}-opt-${i}`}>
                            <span className="mr-1.5 font-display font-extrabold text-muted-ink">
                              {LETTERS[i]}.
                            </span>
                            <ChemText text={opt} />
                          </p>
                        ))}
                      </div>
                      <div className="mt-1 flex items-center justify-between gap-4 text-[10px] text-muted-ink">
                        <span className="font-semibold">Type A, B, C, or D · One shot</span>
                        <span className="shrink-0 tabular-nums">{msg.time}</span>
                      </div>
                    </div>
                  </motion.li>
                );
              }

              const bubbleClass =
                msg.kind === "checkpoint" || msg.kind === "summary"
                  ? "border-accent/40 bg-accent-tint/75"
                  : msg.kind === "missed"
                    ? "border-danger/35 bg-surface-raised"
                    : msg.kind === "correct"
                      ? "border-emerald-500/35 bg-surface-raised"
                      : "border-hairline bg-surface-raised";

              return (
                <motion.li
                  key={msg.id}
                  {...bubbleAnim}
                  className={`${spacingClass} flex justify-start`}
                >
                  <div
                    className={`arena-chem max-w-[88%] sm:max-w-[70%] rounded-[12px] ${
                      sameSender ? "" : "rounded-tl-[2px]"
                    } border px-3 py-2 text-ink shadow-xs ${bubbleClass}`}
                  >
                    {!sameSender && <BotHeader />}
                    {msg.title && (
                      <p
                        className={`text-[13.5px] leading-snug font-extrabold ${
                          msg.kind === "missed"
                            ? "text-danger"
                            : msg.kind === "correct"
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-ink"
                        }`}
                      >
                        {msg.title}
                      </p>
                    )}
                    {msg.answerLine && (
                      <p className="mt-0.5 text-[13px] font-bold">
                        <ChemText text={msg.answerLine} />
                      </p>
                    )}
                    {msg.body && (
                      <p className="mt-0.5 text-[12.5px] leading-relaxed text-ink/85">
                        <ChemText text={msg.body} />
                      </p>
                    )}
                    <div className="mt-0.5 flex justify-end text-[10px] text-muted-ink tabular-nums">
                      {msg.time}
                    </div>
                  </div>
                </motion.li>
              );
            })}

            {botReplying && (
              <motion.li
                initial={reduceMotion ? false : { opacity: 0, y: 6, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.16 }}
                className="mt-2 flex justify-start"
              >
                <div className="inline-flex items-center gap-1 rounded-[12px] rounded-tl-[2px] border border-hairline bg-surface-raised px-3 py-2.5 shadow-xs">
                  {[0, 140, 280].map((delayMs) => (
                    <span
                      key={delayMs}
                      style={{ animationDelay: `${delayMs}ms` }}
                      className="sability-typing-dot h-1.5 w-1.5 rounded-full bg-muted-ink"
                    />
                  ))}
                </div>
              </motion.li>
            )}
          </ol>
        </div>
      </div>

      {/* Footer: Composer OR Locked Miss Actions OR Finished Summary CTA */}
      <footer className="w-full shrink-0 border-t border-hairline bg-paper px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:px-4">
        {status === "playing" && (
          <form onSubmit={handleSubmit} className="flex items-center gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              aria-label="Type A, B, C, or D"
              placeholder="Type A, B, C, or D..."
              maxLength={80}
              autoComplete="off"
              enterKeyHint="send"
              className="min-h-12 min-w-0 flex-1 rounded-full border-2 border-hairline bg-surface-raised px-4 text-base font-semibold text-ink placeholder:text-[13px] placeholder:text-muted-ink focus:border-accent focus:outline-none"
            />
            <button
              type="submit"
              disabled={!input.trim() || botReplying}
              onMouseDown={(e) => e.preventDefault()}
              aria-label="Lock in answer"
              className="accent-transition flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-accent text-on-accent active:scale-90 disabled:opacity-45"
            >
              <HugeiconsIcon icon={SentIcon} size={20} className="-translate-x-px translate-y-px" />
            </button>
          </form>
        )}

        {status === "missed" && (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={handleReturnToCheckpoint}
              className="accent-transition min-h-11 rounded-full bg-accent px-4 text-xs font-extrabold text-on-accent active:scale-[0.98]"
            >
              {checkpoint > 0
                ? `Back to Checkpoint (Q${checkpoint})`
                : "Restart from Q1"}
            </button>
            <button
              type="button"
              disabled={cashingOut}
              onClick={() => void handleCashOut()}
              className="min-h-11 rounded-full border border-hairline bg-surface-raised px-4 text-xs font-extrabold text-ink active:scale-[0.98] disabled:opacity-50"
            >
              {cashingOut ? "Rounding up..." : "Cash out & end session"}
            </button>
          </div>
        )}

        {status === "finished" && (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => router.replace("/arenas")}
              className="min-h-11 rounded-full bg-chip px-4 text-xs font-extrabold text-ink active:scale-[0.98]"
            >
              Back to Arenas
            </button>
            <button
              type="button"
              onClick={handlePlayAgain}
              className="accent-transition min-h-11 rounded-full bg-accent px-4 text-xs font-extrabold text-on-accent active:scale-[0.98]"
            >
              Play again
            </button>
          </div>
        )}
      </footer>
    </div>
  );
}
