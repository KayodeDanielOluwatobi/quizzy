"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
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
import {
  ARENA_WALLPAPERS,
  WALLPAPER_STORAGE_KEY,
  type ArenaWallpaper,
} from "@/components/arenas/types";
import { supabase } from "@/lib/supabase";
import { triggerHaptic } from "@/lib/haptics";

interface SoloQuestion {
  text: string;
  options: string[];
  imageUrl?: string | null;
}

type SoloMsg =
  | { id: string; sender: "bot"; kind: "question"; qNum: number; q: SoloQuestion; time: string }
  | {
      id: string;
      sender: "bot";
      kind: "correct" | "checkpoint" | "missed" | "info" | "summary";
      title?: string;
      body: string;
      answerLine?: string;
      time: string;
    }
  | { id: string; sender: "user"; body: string; time: string };

interface SoloStartResponse {
  ok?: boolean;
  error?: string;
  sessionId?: string;
  roomName?: string;
  status?: "playing" | "missed" | "finished";
  qIndex?: number;
  checkpoint?: number;
  bestQuestion?: number;
  points?: number;
  questionEndsAt?: string;
  durationSec?: number;
  serverTime?: string;
  question?: SoloQuestion;
}

interface SoloAnswerResponse {
  ok?: boolean;
  error?: string;
  result?: "correct" | "wrong" | "timeout";
  clearedQuestion?: number;
  reachedCheckpoint?: boolean;
  correctLetter?: string;
  correctText?: string;
  explanation?: string;
  status?: "playing" | "missed" | "finished";
  qIndex?: number;
  points?: number;
  bestQuestion?: number;
  checkpoint?: number;
  questionEndsAt?: string;
  durationSec?: number;
  serverTime?: string;
  nextQuestion?: SoloQuestion;
}

interface SoloCashoutResponse {
  ok?: boolean;
  error?: string;
  points?: number;
  earnedXp?: number;
  checkpoint?: number;
  bestQuestion?: number;
  xp?: number;
}

const LETTERS = ["A", "B", "C", "D"] as const;
const DEFAULT_DURATION_MS = 20_000;

function nowClock(): string {
  return new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

function nextId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

function parseUserOption(input: string, options: string[]): number | null {
  const cleaned = input.trim();
  const letterMatch = cleaned.match(/^(?:option\s+)?([a-dA-D])[.)\s]*$/);
  if (letterMatch) {
    const idx = LETTERS.indexOf(
      letterMatch[1].toUpperCase() as (typeof LETTERS)[number]
    );
    if (idx >= 0 && idx < options.length) return idx;
  }
  const lower = cleaned.toLowerCase();
  const exactIdx = options.findIndex((o) => o.trim().toLowerCase() === lower);
  return exactIdx >= 0 ? exactIdx : null;
}

function BotHeader() {
  return (
    <div className="mb-0.5 flex items-center gap-1.5">
      <span className="arena-accent-ink text-[11.5px] font-extrabold">
        Sability Bot
      </span>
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
  const { user, profile, loading, refreshProfile } = useAuth();
  const viewport = useVisualViewport();

  const [sessionId, setSessionId] = useState<string | null>(null);
  const [roomName, setRoomName] = useState("Solo Checkpoints");
  const [fetching, setFetching] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [messages, setMessages] = useState<SoloMsg[]>([]);
  const [qIndex, setQIndex] = useState(1);
  const [checkpoint, setCheckpoint] = useState(0);
  const [bestQuestion, setBestQuestion] = useState(0);
  const [points, setPoints] = useState(0);
  const [currentQ, setCurrentQ] = useState<SoloQuestion | null>(null);
  const [durationMs, setDurationMs] = useState(DEFAULT_DURATION_MS);
  const [status, setStatus] = useState<"playing" | "missed" | "finished">(
    "playing"
  );
  const [botReplying, setBotReplying] = useState(false);
  const [msLeft, setMsLeft] = useState(DEFAULT_DURATION_MS);
  const [input, setInput] = useState("");
  const [cashingOut, setCashingOut] = useState(false);
  const [wallpaper, setWallpaper] = useState<ArenaWallpaper>("doodle");

  const feedRef = useRef<HTMLDivElement>(null);
  const hasInitialScrolledRef = useRef(false);
  const nextTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const deadlineRef = useRef<number>(0);
  const timedOutRef = useRef(false);
  const sessionIdRef = useRef<string | null>(null);
  const haptics = Boolean(profile?.haptics_enabled);

  useEffect(() => {
    const t = window.setTimeout(() => {
      try {
        const val = localStorage.getItem(WALLPAPER_STORAGE_KEY);
        if (ARENA_WALLPAPERS.some((w) => w.id === val)) {
          setWallpaper(val as ArenaWallpaper);
        }
      } catch {
        // ignore
      }
    }, 0);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    sessionIdRef.current = sessionId;
  }, [sessionId]);

  useEffect(() => {
    if (!loading && !user) router.replace("/");
  }, [loading, user, router]);

  useEffect(() => {
    return () => {
      if (nextTimerRef.current) clearTimeout(nextTimerRef.current);
    };
  }, []);

  const syncTimerFromServer = useCallback(
    (endsAtIso?: string, serverTimeIso?: string, durSec?: number) => {
      const fallbackDur = Math.max(10_000, (durSec || 20) * 1000);
      setDurationMs(fallbackDur);
      timedOutRef.current = false;
      if (endsAtIso) {
        const endsMs = Date.parse(endsAtIso);
        const srvMs = serverTimeIso ? Date.parse(serverTimeIso) : Date.now();
        const skew = Number.isFinite(srvMs) ? Date.now() - srvMs : 0;
        const target = Number.isFinite(endsMs)
          ? endsMs + skew
          : Date.now() + fallbackDur;
        deadlineRef.current = target;
        setMsLeft(Math.max(0, target - Date.now()));
      } else {
        deadlineRef.current = Date.now() + fallbackDur;
        setMsLeft(fallbackDur);
      }
    },
    []
  );

  const startSession = useCallback(
    async (introTitle: string, introBody: string, showSpinner = true) => {
      if (showSpinner) {
        setFetching(true);
        setLoadError(null);
      }
      const { data, error } = await supabase.rpc("arena_solo_start", {
        p_slug: slug,
      });
      const res = (data || {}) as SoloStartResponse;
      if (error || !res.ok || !res.sessionId || !res.question) {
        setLoadError(
          res.error || error?.message || "Could not start this solo room."
        );
        setFetching(false);
        return;
      }

      setSessionId(res.sessionId);
      setRoomName(res.roomName || "Solo Checkpoints");
      setQIndex(res.qIndex || 1);
      setCheckpoint(res.checkpoint || 0);
      setBestQuestion(res.bestQuestion || 0);
      setPoints(res.points || 0);
      setCurrentQ(res.question);
      setStatus("playing");
      syncTimerFromServer(
        res.questionEndsAt,
        res.serverTime,
        res.durationSec
      );
      setMessages([
        {
          id: nextId("intro"),
          sender: "bot",
          kind: "info",
          title: introTitle,
          body: introBody,
          time: nowClock(),
        },
        {
          id: nextId("q"),
          sender: "bot",
          kind: "question",
          qNum: res.qIndex || 1,
          q: res.question,
          time: nowClock(),
        },
      ]);
      setFetching(false);
    },
    [slug, syncTimerFromServer]
  );

  useEffect(() => {
    if (!slug || !user) return;
    const t = window.setTimeout(() => {
      void startSession(
        "Solo Checkpoints",
        "20s per question. Type A, B, C, or D to lock in your ONE shot. Checkpoints unlock every 5 correct answers (Q5, Q10, Q15...).",
        false
      );
    }, 0);
    return () => window.clearTimeout(t);
  }, [slug, user, startSession]);

  const sendAnswerToServer = useCallback(
    async (choiceIndex: number) => {
      const sid = sessionIdRef.current;
      if (!sid) return;
      setBotReplying(true);
      timedOutRef.current = true;

      const { data, error } = await supabase.rpc("arena_solo_answer", {
        p_session_id: sid,
        p_choice_index: choiceIndex,
      });
      const res = (data || {}) as SoloAnswerResponse;
      if (error || !res.ok) {
        setBotReplying(false);
        setMessages((prev) => [
          ...prev,
          {
            id: nextId("err"),
            sender: "bot",
            kind: "info",
            body: res.error || "Network hiccup. Please try again.",
            time: nowClock(),
          },
        ]);
        return;
      }

      const answerLine = res.correctLetter
        ? `${res.correctLetter}. ${res.correctText || ""}`
        : undefined;

      if (res.result === "correct" && res.nextQuestion) {
        triggerHaptic("correct", haptics);
        setPoints(res.points ?? 0);
        setBestQuestion(res.bestQuestion ?? 0);
        setCheckpoint(res.checkpoint ?? 0);

        const additions: SoloMsg[] = [
          {
            id: nextId("ok"),
            sender: "bot",
            kind: "correct",
            title: "Correct! +10 pts",
            answerLine,
            body: res.explanation || "",
            time: nowClock(),
          },
        ];
        if (res.reachedCheckpoint && res.clearedQuestion) {
          additions.push({
            id: nextId("cp"),
            sender: "bot",
            kind: "checkpoint",
            title: `Checkpoint reached: Q${res.clearedQuestion}`,
            body: `Q${res.clearedQuestion} is now locked in. If you miss later, you can jump right back here.`,
            time: nowClock(),
          });
        }
        setMessages((prev) => [...prev, ...additions]);

        if (nextTimerRef.current) clearTimeout(nextTimerRef.current);
        nextTimerRef.current = setTimeout(() => {
          setBotReplying(false);
          setQIndex(res.qIndex || 1);
          setCurrentQ(res.nextQuestion || null);
          syncTimerFromServer(
            res.questionEndsAt,
            res.serverTime,
            res.durationSec
          );
          if (res.nextQuestion) {
            setMessages((prev) => [
              ...prev,
              {
                id: nextId("q"),
                sender: "bot",
                kind: "question",
                qNum: res.qIndex || 1,
                q: res.nextQuestion as SoloQuestion,
                time: nowClock(),
              },
            ]);
          }
        }, 420);
        return;
      }

      triggerHaptic("wrong", haptics);
      setBotReplying(false);
      setStatus("missed");
      setPoints(res.points ?? 0);
      setBestQuestion(res.bestQuestion ?? 0);
      setCheckpoint(res.checkpoint ?? 0);
      setMessages((prev) => [
        ...prev,
        {
          id: nextId(res.result === "timeout" ? "timeout" : "miss"),
          sender: "bot",
          kind: "missed",
          title:
            res.result === "timeout"
              ? "Time's up!"
              : "Missed! One shot only.",
          answerLine: answerLine ? `Answer: ${answerLine}` : undefined,
          body:
            res.explanation ||
            "Choose below to retry from your checkpoint or round up your score.",
          time: nowClock(),
        },
      ]);
    },
    [haptics, syncTimerFromServer]
  );

  useEffect(() => {
    if (fetching || status !== "playing" || !currentQ || botReplying) return;
    if (!deadlineRef.current) {
      deadlineRef.current = Date.now() + durationMs;
    }

    const id = setInterval(() => {
      const rem = Math.max(0, deadlineRef.current - Date.now());
      setMsLeft(rem);
      if (rem === 0 && !timedOutRef.current) {
        timedOutRef.current = true;
        clearInterval(id);
        void sendAnswerToServer(-1);
      }
    }, 100);

    return () => clearInterval(id);
  }, [fetching, status, currentQ, botReplying, durationMs, sendAnswerToServer]);

  useLayoutEffect(() => {
    if (fetching || hasInitialScrolledRef.current) return;
    const el = feedRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
    hasInitialScrolledRef.current = true;
  }, [fetching, messages.length]);

  useEffect(() => {
    if (!hasInitialScrolledRef.current) return;
    const el = feedRef.current;
    if (!el) return;
    const raf = window.requestAnimationFrame(() => {
      el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    });
    return () => window.cancelAnimationFrame(raf);
  }, [messages.length, botReplying]);

  useEffect(() => {
    const el = feedRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [viewport?.height]);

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
      setMessages((prev) => [
        ...prev,
        userMsg,
        {
          id: nextId("hint"),
          sender: "bot",
          kind: "info",
          body: "Type A, B, C, or D to lock in your answer for this question.",
          time: nowClock(),
        },
      ]);
      return;
    }

    setMessages((prev) => [...prev, userMsg]);
    void sendAnswerToServer(chosenIdx);
  };

  const handleReturnToCheckpoint = async () => {
    const sid = sessionIdRef.current;
    if (!sid) return;
    triggerHaptic("tap", haptics);
    setBotReplying(true);
    const { data, error } = await supabase.rpc("arena_solo_resume", {
      p_session_id: sid,
    });
    const res = (data || {}) as SoloStartResponse;
    setBotReplying(false);
    if (error || !res.ok || !res.question) {
      setMessages((prev) => [
        ...prev,
        {
          id: nextId("err"),
          sender: "bot",
          kind: "info",
          body: res.error || "Could not resume from checkpoint.",
          time: nowClock(),
        },
      ]);
      return;
    }
    const resumeNum = res.qIndex || checkpoint + 1;
    setQIndex(resumeNum);
    setPoints(res.points ?? checkpoint * 10);
    setCheckpoint(res.checkpoint ?? checkpoint);
    setBestQuestion(res.bestQuestion ?? bestQuestion);
    setCurrentQ(res.question);
    setStatus("playing");
    syncTimerFromServer(res.questionEndsAt, res.serverTime, res.durationSec);
    setMessages((prev) => [
      ...prev,
      {
        id: nextId("resume"),
        sender: "bot",
        kind: "info",
        body:
          (res.checkpoint ?? 0) > 0
            ? `Back at Checkpoint Q${res.checkpoint}. Let's go again from Q${resumeNum}!`
            : "Restarting from Q1. Lock in and reach Q5!",
        time: nowClock(),
      },
      {
        id: nextId("q"),
        sender: "bot",
        kind: "question",
        qNum: resumeNum,
        q: res.question as SoloQuestion,
        time: nowClock(),
      },
    ]);
  };

  const handleCashOut = async () => {
    const sid = sessionIdRef.current;
    if (cashingOut || !sid) return;
    setCashingOut(true);
    triggerHaptic("tap", haptics);
    const { data, error } = await supabase.rpc("arena_solo_cashout", {
      p_session_id: sid,
    });
    const res = (data || {}) as SoloCashoutResponse;
    if (error || !res.ok) {
      setMessages((prev) => [
        ...prev,
        {
          id: nextId("err"),
          sender: "bot",
          kind: "info",
          body: res.error || "Could not round up this session yet.",
          time: nowClock(),
        },
      ]);
      setCashingOut(false);
      return;
    }
    const earnedXp = res.earnedXp ?? 0;
    const finalPts = res.points ?? points;
    const finalCp = res.checkpoint ?? checkpoint;
    const finalBest = res.bestQuestion ?? bestQuestion;
    setStatus("finished");
    setMessages((prev) => [
      ...prev,
      {
        id: nextId("sum"),
        sender: "bot",
        kind: "summary",
        title: "Session rounded up!",
        body: `Score: ${finalPts} pts · Highest checkpoint: Q${finalCp} · Best question cleared: Q${finalBest}${earnedXp > 0 ? ` · +${earnedXp} XP banked` : ""}`,
        time: nowClock(),
      },
    ]);
    await refreshProfile();
    setCashingOut(false);
  };

  const handlePlayAgain = () => {
    triggerHaptic("tap", haptics);
    void startSession(
      "New Solo Run",
      "20s per question, one shot only. Hit Q5 to unlock your first checkpoint!"
    );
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

  if (loadError) {
    return (
      <main className="flex min-h-[100dvh] flex-col items-center justify-center gap-3 bg-paper px-6 text-center text-ink">
        <p className="font-display text-lg font-extrabold">{loadError}</p>
        <button
          type="button"
          onClick={() => router.replace("/arenas")}
          className="accent-transition rounded-full bg-accent px-5 py-2.5 text-sm font-extrabold text-on-accent"
        >
          Back to Arenas
        </button>
      </main>
    );
  }

  const roomInitial = Array.from(roomName)[0]?.toUpperCase() ?? "S";
  const nextCheckpoint = Math.ceil(qIndex / 5) * 5;
  const secondsLeft = Math.ceil(msLeft / 1000);
  const progressPct = Math.max(0, Math.min(100, (msLeft / durationMs) * 100));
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
      style={
        viewport
          ? { top: viewport.offsetTop, height: viewport.height }
          : { top: 0, height: "100dvh" }
      }
      className="fixed inset-x-0 flex flex-col overflow-hidden bg-paper text-ink"
    >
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
                ? "Sability Bot is checking..."
                : `Solo Checkpoints · Q${qIndex} · ${points} pts`}
            </p>
          </div>

          <span className="shrink-0 rounded-full bg-accent-tint px-3 py-1 text-[11px] font-extrabold text-ink tabular-nums">
            {checkpoint > 0 ? `Q${checkpoint}` : "Start"}
          </span>
        </div>
      </header>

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
            {status === "playing"
              ? `${secondsLeft}s left`
              : status === "missed"
                ? "Paused"
                : "Done"}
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

      <div data-wallpaper={wallpaper} className="arena-whatsapp-bg relative min-h-0 w-full flex-1">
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
                      } arena-bubble-out px-2.5 py-1.5 shadow-xs`}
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
                    className={`${spacingClass} flex items-start gap-1.5 justify-start`}
                  >
                    {!sameSender ? (
                      <span aria-hidden="true" className="mt-0.5 flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full border border-accent/40 bg-card-strong text-[11px] font-extrabold text-white shadow-xs">
                        S
                      </span>
                    ) : (
                      <span aria-hidden="true" className="w-[26px] shrink-0" />
                    )}
                    <div
                      className={`arena-chem max-w-[84%] sm:max-w-[68%] rounded-[12px] ${
                        sameSender ? "" : "wa-bubble-in"
                      } border border-hairline bg-surface-raised px-3 py-2 text-ink shadow-xs`}
                    >
                      {!sameSender && <BotHeader />}
                      <p className="text-[14px] leading-snug font-bold">
                        <span className="mr-1.5 text-accent">Q{msg.qNum}.</span>
                        <ChemText text={msg.q.text} />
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
                        <span className="font-semibold">
                          Type A, B, C, or D · One shot
                        </span>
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
                  className={`${spacingClass} flex items-start gap-1.5 justify-start`}
                >
                  {!sameSender ? (
                    <span aria-hidden="true" className="mt-0.5 flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full border border-accent/40 bg-card-strong text-[11px] font-extrabold text-white shadow-xs">
                      S
                    </span>
                  ) : (
                    <span aria-hidden="true" className="w-[26px] shrink-0" />
                  )}
                  <div
                    className={`arena-chem max-w-[84%] sm:max-w-[68%] rounded-[12px] ${
                      sameSender ? "" : "wa-bubble-in"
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

      <footer className="w-full shrink-0 border-t border-hairline bg-paper px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:px-4">
        {status === "playing" && (
          <form onSubmit={handleSubmit} className="flex items-center gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onFocus={() => {
                setTimeout(() => {
                  if (feedRef.current) feedRef.current.scrollTop = feedRef.current.scrollHeight;
                }, 160);
                setTimeout(() => {
                  if (feedRef.current) feedRef.current.scrollTop = feedRef.current.scrollHeight;
                }, 320);
              }}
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
              <HugeiconsIcon
                icon={SentIcon}
                size={20}
                className="-translate-x-px translate-y-px"
              />
            </button>
          </form>
        )}

        {status === "missed" && (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              type="button"
              disabled={botReplying}
              onClick={() => void handleReturnToCheckpoint()}
              className="accent-transition min-h-11 rounded-full bg-accent px-4 text-xs font-extrabold text-on-accent active:scale-[0.98] disabled:opacity-50"
            >
              {checkpoint > 0
                ? `Back to Checkpoint (Q${checkpoint})`
                : "Restart from Q1"}
            </button>
            <button
              type="button"
              disabled={cashingOut || botReplying}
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
