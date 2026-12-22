"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowLeft01Icon,
  Award01Icon,
  Loading03Icon,
  SentIcon,
  UserGroupIcon,
} from "@hugeicons/core-free-icons";
import { useAuth } from "@/components/AuthProvider";
import { supabase } from "@/lib/supabase";
import { triggerHaptic } from "@/lib/haptics";

interface ArenaRoom {
  id: string;
  slug: string;
  name: string;
  mode: "type" | "mcq" | "mixed";
}

interface ArenaRound {
  id: string;
  question_text: string;
  mode: "type" | "mcq";
  options: string[] | null;
  starts_at: string;
  ends_at: string;
  status: string;
}

interface ArenaMessage {
  id: string;
  user_id: string | null;
  handle: string;
  body: string;
  kind: string;
  created_at: string;
}

interface ArenaScore {
  user_id: string;
  handle: string;
  points: number;
  wins: number;
}

const LETTERS = ["A", "B", "C", "D"] as const;

export default function ArenaRoomPage() {
  const params = useParams<{ slug: string }>();
  const slug = String(params?.slug || "");
  const router = useRouter();
  const { user, session, profile, loading } = useAuth();

  const [room, setRoom] = useState<ArenaRoom | null>(null);
  const [round, setRound] = useState<ArenaRound | null>(null);
  const [messages, setMessages] = useState<ArenaMessage[]>([]);
  const [scores, setScores] = useState<ArenaScore[]>([]);
  const [fetching, setFetching] = useState(true);
  const [showScores, setShowScores] = useState(false);
  const [onlineCount, setOnlineCount] = useState(1);

  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [typingHandles, setTypingHandles] = useState<string[]>([]);

  const endRef = useRef<HTMLDivElement>(null);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const isTypingRef = useRef(false);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const haptics = Boolean(profile?.haptics_enabled);
  const myHandle = profile?.username
    ? `@${profile.username}`
    : profile?.preferred_name || "Scholar";

  const setTypingState = useCallback(
    (active: boolean) => {
      if (isTypingRef.current === active) return;
      isTypingRef.current = active;
      if (channelRef.current) {
        void channelRef.current.track({
          handle: myHandle,
          isTyping: active,
        });
      }
    },
    [myHandle]
  );

  const handleInputChange = (val: string) => {
    setInput(val);
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = null;
    }
    if (!val.trim()) {
      setTypingState(false);
      return;
    }
    setTypingState(true);
    typingTimeoutRef.current = setTimeout(() => {
      typingTimeoutRef.current = null;
      setTypingState(false);
    }, 2200);
  };

  const clearTyping = useCallback(() => {
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = null;
    }
    setTypingState(false);
  }, [setTypingState]);

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/");
    }
  }, [loading, user, router]);

  const loadRoom = useCallback(async () => {
    if (!session?.access_token || !slug) return;
    try {
      const res = await fetch(
        `/api/arena/room?slug=${encodeURIComponent(slug)}`,
        {
          headers: { Authorization: `Bearer ${session.access_token}` },
        }
      );
      if (!res.ok) {
        setErrorMsg("Arena room could not be loaded.");
        setFetching(false);
        return;
      }
      const data = (await res.json()) as {
        room: ArenaRoom;
        round: ArenaRound | null;
        messages: ArenaMessage[];
        scores: ArenaScore[];
      };
      setRoom(data.room);
      setRound(data.round);
      setMessages(data.messages || []);
      setScores(data.scores || []);
      setFetching(false);
    } catch {
      setErrorMsg("Network error loading room.");
      setFetching(false);
    }
  }, [session?.access_token, slug]);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      void loadRoom();
    });
    return () => window.cancelAnimationFrame(raf);
  }, [loadRoom]);

  // Subscribe to Realtime messages, scores, and room presence
  useEffect(() => {
    if (!room?.id || !user?.id) return;

    const channel = supabase
      .channel(`arena:${room.id}`, {
        config: { presence: { key: user.id } },
      })
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "arena_messages",
          filter: `room_id=eq.${room.id}`,
        },
        (payload) => {
          const msg = payload.new as ArenaMessage;
          setMessages((prev) =>
            prev.some((m) => m.id === msg.id) ? prev : [...prev.slice(-49), msg]
          );
          if (msg.kind === "bot_winner" || msg.kind === "bot_question") {
            void loadRoom();
          }
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "arena_scores",
          filter: `room_id=eq.${room.id}`,
        },
        () => {
          void loadRoom();
        }
      )
      .on("presence", { event: "sync" }, () => {
        const state = channel.presenceState<{
          handle?: string;
          isTyping?: boolean;
        }>();
        setOnlineCount(Math.max(1, Object.keys(state).length));
        const typing: string[] = [];
        for (const [key, entries] of Object.entries(state)) {
          if (key === user.id) continue;
          if (entries.some((entry) => Boolean(entry.isTyping))) {
            typing.push(entries[0]?.handle || "Someone");
          }
        }
        setTypingHandles(typing);
      })
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          await channel.track({
            handle: myHandle,
            isTyping: false,
          });
        }
      });

    channelRef.current = channel;

    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = null;
      }
      isTypingRef.current = false;
      channelRef.current = null;
      setTypingHandles([]);
      void supabase.removeChannel(channel);
    };
  }, [room?.id, user?.id, myHandle, loadRoom]);

  // Countdown timer synced to round.ends_at
  useEffect(() => {
    if (!round?.ends_at) return;
    const endMs = Date.parse(round.ends_at);
    const tick = () => {
      const rem = Math.max(0, Math.ceil((endMs - Date.now()) / 1000));
      setSecondsLeft(rem);
      if (rem === 0) {
        void loadRoom();
      }
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [round?.ends_at, loadRoom]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  const submitGuess = async (text: string) => {
    const cleaned = text.trim();
    if (!cleaned || sending || !session?.access_token) return;
    clearTyping();
    triggerHaptic("tap", haptics);
    setSending(true);
    setErrorMsg(null);
    setInput("");

    try {
      const res = await fetch("/api/arena/submit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          slug,
          roundId: round?.id || "",
          text: cleaned,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        won?: boolean;
        error?: string;
        nextRound?: ArenaRound | null;
      };
      if (!res.ok) {
        setErrorMsg(data.error || "Could not send.");
      } else if (data.won) {
        triggerHaptic("correct", haptics);
        if (data.nextRound) setRound(data.nextRound);
      }
    } catch {
      setErrorMsg("Network error.");
    } finally {
      setSending(false);
    }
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

  return (
    <div className="flex h-[100dvh] flex-col bg-paper text-ink">
      {/* Header */}
      <header className="mx-auto flex w-full max-w-md shrink-0 items-center justify-between gap-2 border-b border-hairline bg-paper px-4 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            onClick={() => router.push("/arenas")}
            aria-label="Back to arenas"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-hairline bg-surface-raised text-ink active:scale-95"
          >
            <HugeiconsIcon icon={ArrowLeft01Icon} size={20} />
          </button>
          <div className="min-w-0">
            <h1 className="truncate font-display text-base font-extrabold text-ink">
              {room?.name || "Quiz Arena"}
            </h1>
            <p className="inline-flex items-center gap-1 text-[11px] font-semibold text-muted-ink">
              <HugeiconsIcon icon={UserGroupIcon} size={12} className="text-accent" />
              {onlineCount} playing now
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowScores((s) => !s)}
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-2 text-xs font-extrabold transition-colors ${
            showScores
              ? "border-ink bg-ink text-paper"
              : "border-hairline bg-surface-raised text-ink"
          }`}
        >
          <HugeiconsIcon icon={Award01Icon} size={14} />
          <span>Board</span>
        </button>
      </header>

      {/* Pinned Live Bot Question Card */}
      {round && (
        <div className="mx-auto w-full max-w-md shrink-0 px-4 pt-3">
          <div className="rounded-[18px] border border-accent/35 bg-surface-raised p-3.5 shadow-xs">
            <div className="flex items-center justify-between gap-2 text-[10px] font-extrabold uppercase tracking-wider">
              <span className="text-accent">
                Sability Bot · {round.mode === "mcq" ? "Speed MCQ" : "Fast-Type"}
              </span>
              <span className="rounded-full bg-chip px-2 py-0.5 tabular-nums text-ink">
                {secondsLeft}s left
              </span>
            </div>
            <p className="mt-1.5 text-sm font-extrabold leading-snug text-ink">
              {round.question_text}
            </p>
            {round.mode === "mcq" && Array.isArray(round.options) && (
              <div className="mt-2.5 grid grid-cols-2 gap-1.5">
                {round.options.slice(0, 4).map((opt, idx) => (
                  <button
                    key={opt}
                    type="button"
                    disabled={sending}
                    onClick={() => void submitGuess(LETTERS[idx])}
                    className="truncate rounded-[10px] border border-hairline bg-paper px-2.5 py-2 text-left text-xs font-bold text-ink transition-colors hover:border-accent hover:bg-accent-tint/50 active:scale-[0.98]"
                  >
                    <span className="mr-1.5 text-accent">{LETTERS[idx]}.</span>
                    {opt}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Main Feed or Scoreboard */}
      <div className="custom-scrollbar mx-auto min-h-0 w-full max-w-md flex-1 overflow-y-auto px-4 py-3">
        {showScores ? (
          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-muted-ink">
              Room leaders
            </p>
            {scores.length === 0 ? (
              <p className="py-8 text-center text-xs text-muted-ink">
                No wins yet. Answer the question above to take #1!
              </p>
            ) : (
              scores.map((s, idx) => (
                <div
                  key={s.user_id}
                  className={`flex items-center justify-between rounded-[14px] px-3.5 py-2.5 ${
                    s.user_id === user.id
                      ? "border border-accent/40 bg-accent-tint/55"
                      : "border border-hairline bg-surface-raised"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span className="w-5 text-center text-xs font-extrabold tabular-nums text-muted-ink">
                      {idx + 1}
                    </span>
                    <span className="text-xs font-extrabold text-ink">
                      {s.handle}
                    </span>
                  </div>
                  <span className="text-xs font-extrabold tabular-nums text-ink">
                    {s.points} pts · {s.wins} {s.wins === 1 ? "win" : "wins"}
                  </span>
                </div>
              ))
            )}
          </div>
        ) : (
          <div className="space-y-2">
            {messages.map((msg) => {
              const isMine = msg.user_id === user.id;
              const isWinner = msg.kind === "bot_winner";
              const isTimeout = msg.kind === "bot_timeout";
              const isQuestion = msg.kind === "bot_question";

              if (isWinner) {
                return (
                  <div
                    key={msg.id}
                    className="rounded-[14px] border border-accent/35 bg-accent-tint/55 px-3.5 py-2.5 text-xs font-bold leading-relaxed text-ink"
                  >
                    {msg.body}
                  </div>
                );
              }
              if (isTimeout || isQuestion) {
                return (
                  <div
                    key={msg.id}
                    className="rounded-[14px] bg-chip/70 px-3.5 py-2 text-[11px] font-semibold leading-relaxed text-muted-ink"
                  >
                    <span className="font-extrabold text-ink">Bot: </span>
                    {msg.body}
                  </div>
                );
              }

              return (
                <div
                  key={msg.id}
                  className={`flex ${isMine ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[82%] rounded-[16px] px-3.5 py-2 text-xs ${
                      isMine
                        ? "bg-ink text-paper"
                        : "border border-hairline bg-surface-raised text-ink"
                    }`}
                  >
                    <p
                      className={`text-[10px] font-bold ${
                        isMine ? "text-paper/65" : "text-accent"
                      }`}
                    >
                      {isMine ? "You" : msg.handle}
                    </p>
                    <p className="mt-0.5 font-semibold break-words">
                      {msg.body}
                    </p>
                  </div>
                </div>
              );
            })}
            <div ref={endRef} />
          </div>
        )}
      </div>

      {/* Input Bar */}
      <footer className="mx-auto w-full max-w-md shrink-0 border-t border-hairline bg-paper px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        {!showScores && typingHandles.length > 0 && (() => {
          const isAggressive = typingHandles.length >= 3;
          const label =
            typingHandles.length === 1
              ? `${typingHandles[0]} is typing`
              : typingHandles.length === 2
                ? `${typingHandles[0]} and ${typingHandles[1]} are typing`
                : `${typingHandles.length} people are typing aggressively`;
          const delays = isAggressive ? [0, 90, 180] : [0, 140, 280];

          return (
            <div
              role="status"
              aria-live="polite"
              className="mb-2 flex items-center gap-2 px-1"
            >
              <span
                aria-hidden="true"
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1.5 ${
                  isAggressive
                    ? "border-accent/40 bg-accent-tint/60"
                    : "border-hairline bg-surface-raised"
                }`}
              >
                {delays.map((delayMs) => (
                  <span
                    key={delayMs}
                    style={{ animationDelay: `${delayMs}ms` }}
                    className={`h-1.5 w-1.5 rounded-full ${
                      isAggressive
                        ? "sability-typing-dot-aggressive bg-accent"
                        : "sability-typing-dot bg-muted-ink"
                    }`}
                  />
                ))}
              </span>
              <span
                className={`truncate text-[11px] ${
                  isAggressive
                    ? "font-extrabold text-accent"
                    : "font-semibold text-muted-ink"
                }`}
              >
                {label}
              </span>
            </div>
          );
        })()}
        {errorMsg && (
          <p className="mb-2 text-[11px] font-semibold text-danger">
            {errorMsg}
          </p>
        )}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submitGuess(input);
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => handleInputChange(e.target.value)}
            onBlur={clearTyping}
            placeholder={
              round?.mode === "mcq"
                ? "Tap A/B/C/D above or type a message..."
                : "Type your fast answer..."
            }
            maxLength={140}
            className="min-w-0 flex-1 rounded-full border border-hairline bg-surface-raised px-4 py-3 text-base font-medium text-ink placeholder:text-muted-ink focus:border-ink focus:outline-none sm:text-sm"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            aria-label="Send answer"
            className="accent-transition flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent text-on-accent disabled:opacity-45"
          >
            <HugeiconsIcon
              icon={sending ? Loading03Icon : SentIcon}
              size={18}
              className={sending ? "animate-spin" : undefined}
            />
          </button>
        </form>
      </footer>
    </div>
  );
}
