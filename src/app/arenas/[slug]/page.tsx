"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowLeft01Icon,
  Loading03Icon,
  SentIcon,
} from "@hugeicons/core-free-icons";
import { useAuth } from "@/components/AuthProvider";
import { supabase } from "@/lib/supabase";
import { triggerHaptic } from "@/lib/haptics";
import { ChatFeed } from "@/components/arenas/ChatFeed";
import { HandleSheet } from "@/components/arenas/HandleSheet";
import { Leaderboard } from "@/components/arenas/Leaderboard";
import { QuestionCard } from "@/components/arenas/QuestionCard";
import { TypingBar } from "@/components/arenas/TypingBar";
import { useVisualViewport } from "@/components/arenas/useVisualViewport";
import {
  LETTERS,
  type ArenaMessage,
  type ArenaRoom,
  type ArenaRound,
  type ArenaScore,
  type ArenaStanding,
} from "@/components/arenas/types";

export default function ArenaRoomPage() {
  const params = useParams<{ slug: string }>();
  const slug = String(params?.slug || "");
  const router = useRouter();
  const { user, session, profile, loading, refreshProfile } = useAuth();

  const [room, setRoom] = useState<ArenaRoom | null>(null);
  const [round, setRound] = useState<ArenaRound | null>(null);
  const [messages, setMessages] = useState<ArenaMessage[]>([]);
  const [scores, setScores] = useState<ArenaScore[]>([]);
  const [fetching, setFetching] = useState(true);
  const [view, setView] = useState<"chat" | "board">("chat");
  const [onlineCount, setOnlineCount] = useState(1);

  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [msLeft, setMsLeft] = useState<{ roundId: string; ms: number } | null>(null);
  const [me, setMe] = useState<ArenaStanding | null>(null);
  const [roundNumber, setRoundNumber] = useState<number | null>(null);
  const [winner, setWinner] = useState<{ handle: string; mine: boolean } | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [wrong, setWrong] = useState<{ roundId: string; picks: number[] }>({ roundId: "", picks: [] });
  const [hasUnread, setHasUnread] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const viewport = useVisualViewport();
  const [typingHandles, setTypingHandles] = useState<string[]>([]);

  const feedRef = useRef<HTMLDivElement>(null);
  const atBottomRef = useRef(true);
  const lastTopRef = useRef(0);
  const clockOffsetRef = useRef(0);
  const requestRef = useRef(0);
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
    const request = ++requestRef.current;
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
        me?: ArenaStanding | null;
        roundNumber?: number | null;
        serverTime?: string;
      };
      // A slower, older response must not overwrite a newer one.
      if (request !== requestRef.current) return;
      if (data.serverTime) {
        clockOffsetRef.current = Date.parse(data.serverTime) - Date.now();
      }
      setMe(data.me ?? null);
      setRoundNumber(data.roundNumber ?? null);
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
          if (msg.kind === "bot_winner") {
            const handle = msg.meta?.winner_handle ?? "Someone";
            setWinner({ handle, mine: handle === myHandle });
          }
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

  // Countdown synced to the server clock, not the phone's clock.
  useEffect(() => {
    if (!round?.ends_at) return;
    const endMs = Date.parse(round.ends_at);
    let lastReload = 0;
    const tick = () => {
      const now = Date.now();
      const ms = Math.max(0, endMs - (now + clockOffsetRef.current));
      setMsLeft({ roundId: round.id, ms });
      if (ms === 0 && now - lastReload > 2500) {
        lastReload = now;
        void loadRoom();
      }
    };
    const first = window.requestAnimationFrame(tick);
    const id = setInterval(tick, 200);
    return () => {
      window.cancelAnimationFrame(first);
      clearInterval(id);
    };
  }, [round?.id, round?.ends_at, loadRoom]);

  useEffect(() => {
    if (!winner) return;
    const id = setTimeout(() => setWinner(null), 3000);
    return () => clearTimeout(id);
  }, [winner]);

  useEffect(() => {
    if (!errorMsg) return;
    const id = setTimeout(() => setErrorMsg(null), 3500);
    return () => clearTimeout(id);
  }, [errorMsg]);

  const scrollToBottom = useCallback((behavior: ScrollBehavior = "smooth") => {
    const el = feedRef.current;
    if (!el) return;
    atBottomRef.current = true;
    setHasUnread(false);
    el.scrollTo({ top: el.scrollHeight, behavior });
  }, []);

  // Keyed on the last message id: the list length stops growing at its cap.
  const lastMessage = messages[messages.length - 1];
  useEffect(() => {
    if (view !== "chat" || !lastMessage?.id) return;
    const id = window.requestAnimationFrame(() => {
      if (atBottomRef.current || lastMessage.user_id === user?.id) scrollToBottom();
      else setHasUnread(true);
    });
    return () => window.cancelAnimationFrame(id);
  }, [lastMessage?.id, lastMessage?.user_id, user?.id, view, scrollToBottom]);

  // Stay pinned to the newest message when the keyboard or question card resizes the feed.
  const attachFeed = useCallback((el: HTMLDivElement | null) => {
    feedRef.current = el;
    if (!el) return;
    const observer = new ResizeObserver(() => {
      if (atBottomRef.current && el.dataset.view === "chat") el.scrollTop = el.scrollHeight;
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (view === "chat") scrollToBottom("auto");
    else feedRef.current?.scrollTo({ top: 0 });
  }, [view, scrollToBottom]);

  const submitGuess = async (text: string, optionIndex: number | null = null) => {
    const cleaned = text.trim();
    if (!cleaned || sending || !session?.access_token) return;
    clearTyping();
    triggerHaptic("tap", haptics);
    setSending(true);
    setPicked(optionIndex);
    setErrorMsg(null);
    if (optionIndex === null) setInput("");
    // Put a rejected message back, unless the student already typed something new.
    const restore = () => {
      if (optionIndex === null) setInput((current) => current || text);
    };
    const roundId = round?.id || "";

    try {
      const res = await fetch("/api/arena/submit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ slug, roundId, text: cleaned }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        won?: boolean;
        alreadyWon?: boolean;
        expired?: boolean;
        error?: string;
        nextRound?: ArenaRound | null;
      };
      if (!res.ok) {
        restore();
        setErrorMsg(data.error || "Could not send.");
      } else if (data.won) {
        triggerHaptic("correct", haptics);
        setWinner({ handle: myHandle, mine: true });
        if (data.nextRound) setRound(data.nextRound);
      } else if (optionIndex !== null && !data.alreadyWon && !data.expired) {
        triggerHaptic("wrong", haptics);
        setWrong((prev) => ({
          roundId,
          picks: prev.roundId === roundId ? [...prev.picks, optionIndex] : [optionIndex],
        }));
      }
    } catch {
      restore();
      setErrorMsg("Network error. Your message did not send.");
    } finally {
      setSending(false);
      setPicked(null);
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

  const myScore = scores.find((s) => s.user_id === user.id);
  const myRank = myScore ? scores.indexOf(myScore) + 1 : me?.rank;
  const keyboardOpen = Boolean(viewport && viewport.height < 560);
  const needsHandle = !profile?.username;

  return (
    <div
      style={viewport ? { top: viewport.offsetTop, height: viewport.height } : { top: 0, height: "100dvh" }}
      className="fixed inset-x-0 flex flex-col overflow-hidden bg-paper text-ink"
    >
      <header className="mx-auto w-full max-w-md shrink-0 px-3 pt-[max(0.5rem,env(safe-area-inset-top))]">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => router.replace("/arenas")}
            aria-label="Back to arenas"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-hairline bg-surface-raised active:scale-95"
          >
            <HugeiconsIcon icon={ArrowLeft01Icon} size={20} />
          </button>
          <div className="min-w-0 flex-1">
            <h1 className="truncate font-display text-lg leading-tight font-extrabold">{room?.name || "Quiz Arena"}</h1>
            <p className="flex items-center gap-1.5 text-xs font-semibold text-muted-ink tabular-nums">
              <span aria-hidden="true" className="h-2 w-2 animate-pulse rounded-full bg-accent" />
              {onlineCount} playing now
            </p>
          </div>
        </div>

        {/* Tabs step aside while typing with the keyboard up, to keep the feed visible. */}
        <div role="group" aria-label="Room view" className={`mt-2 grid-cols-2 gap-1 rounded-full bg-chip p-1 ${keyboardOpen && view === "chat" ? "hidden" : "grid"}`}>
          {(["chat", "board"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              aria-pressed={view === tab}
              onClick={() => setView(tab)}
              className={`flex min-h-11 items-center justify-center gap-2 rounded-full text-sm font-extrabold ${
                view === tab ? "bg-surface-raised text-ink shadow-sm" : "text-muted-ink"
              }`}
            >
              {tab === "chat" ? "Chat" : "Board"}
              {tab === "board" && myRank ? (
                <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] text-on-accent tabular-nums">
                  #{myRank} · {myScore?.points ?? me?.points} pts
                </span>
              ) : null}
            </button>
          ))}
        </div>
      </header>

      {round && msLeft?.roundId === round.id && (
        <div className={`mx-auto w-full max-w-md shrink-0 overflow-y-auto px-3 pt-2 ${keyboardOpen ? "max-h-[48%]" : "max-h-[58%]"}`}>
          <QuestionCard
            round={round}
            roundNumber={roundNumber}
            msLeft={msLeft.ms}
            sending={sending || needsHandle}
            pickedIndex={picked}
            wrongPicks={wrong.roundId === round.id ? wrong.picks : []}
            winner={winner}
            compact={view === "board" || keyboardOpen}
            onExpand={view === "board" ? () => setView("chat") : undefined}
            onPick={(index) => void submitGuess(LETTERS[index], index)}
          />
        </div>
      )}

      <div className="relative mx-auto min-h-0 w-full max-w-md flex-1">
        <div
          ref={attachFeed}
          data-view={view}
          onScroll={(e) => {
            if (view !== "chat") return;
            const el = e.currentTarget;
            // Only an upward scroll unpins, so our own smooth scroll never does.
            const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
            if (nearBottom) {
              atBottomRef.current = true;
              setHasUnread(false);
            } else if (el.scrollTop < lastTopRef.current) {
              atBottomRef.current = false;
            }
            lastTopRef.current = el.scrollTop;
          }}
          className="custom-scrollbar h-full overflow-y-auto overscroll-contain px-3 py-3"
        >
          {view === "board" ? (
            <Leaderboard scores={scores} me={me} myId={user.id} myHandle={myHandle} onBack={() => setView("chat")} />
          ) : (
            <ChatFeed messages={messages} myId={user.id} myHandle={myHandle} />
          )}
        </div>
        {view === "chat" && hasUnread && (
          <button
            type="button"
            onClick={() => scrollToBottom()}
            className="absolute bottom-2 left-1/2 min-h-11 -translate-x-1/2 rounded-full bg-ink px-4 text-xs font-extrabold text-paper"
          >
            New messages ↓
          </button>
        )}
      </div>

      <footer className="mx-auto w-full max-w-md shrink-0 border-t border-hairline bg-paper px-3 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        {view === "chat" && <TypingBar handles={typingHandles} />}
        {errorMsg && (
          <p role="alert" className="mb-2 rounded-2xl bg-danger-tint px-3 py-2 text-xs font-bold text-danger">
            {errorMsg}
          </p>
        )}
        {needsHandle ? (
          <button type="button" onClick={() => setSheetOpen(true)} className="min-h-12 w-full rounded-full bg-accent text-sm font-extrabold text-on-accent">
            Claim your @handle to play
          </button>
        ) : (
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
              aria-label="Your answer or message"
              placeholder={round?.mode === "mcq" ? "Tap A/B/C/D above or type a message..." : "Type your fast answer..."}
              maxLength={140}
              autoComplete="off"
              enterKeyHint="send"
              className="min-h-12 min-w-0 flex-1 rounded-full border-2 border-hairline bg-surface-raised px-4 text-base font-semibold text-ink placeholder:text-[13px] placeholder:text-muted-ink focus:border-accent focus:outline-none"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              // Sending must not close the keyboard between guesses.
              onMouseDown={(e) => e.preventDefault()}
              aria-label="Send answer"
              className="accent-transition flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-accent text-on-accent active:scale-90 disabled:opacity-45"
            >
              <HugeiconsIcon icon={sending ? Loading03Icon : SentIcon} size={20} className={sending ? "animate-spin" : undefined} />
            </button>
          </form>
        )}
      </footer>

      <HandleSheet
        open={sheetOpen}
        initial={(profile?.preferred_name ?? "").slice(0, 14)}
        token={session?.access_token}
        submitLabel="Save and play"
        onClose={() => setSheetOpen(false)}
        onSaved={async () => {
          await refreshProfile();
          setSheetOpen(false);
        }}
      />
    </div>
  );
}
