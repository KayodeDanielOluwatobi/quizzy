"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowLeft01Icon, Loading03Icon, SentIcon } from "@hugeicons/core-free-icons";
import { useAuth } from "@/components/AuthProvider";
import { AnimatedEmoji } from "@/components/arenas/AnimatedEmoji";
import { EmojiPickerSheet } from "@/components/arenas/EmojiPickerSheet";
import {
  applyMention,
  extractMentionQuery,
  isSingleEmoji,
  MentionSuggestionsBar,
  renderBotText,
  renderMentionText,
  type MentionCandidate,
} from "@/components/arenas/chatHelpers";
import {
  buildBoardText,
  buildChallengeText,
  buildHelpText,
  buildHypeText,
  buildRankText,
  buildRoastText,
  buildRulesText,
  filterSlashCommands,
  parseSlashCommand,
  SlashCommandBar,
  type SlashCommandDef,
} from "@/components/arenas/slashCommands";
import { Leaderboard } from "@/components/arenas/Leaderboard";
import { useVisualViewport } from "@/components/arenas/useVisualViewport";
import {
  ARENA_WALLPAPERS,
  dayKey,
  formatDayStamp,
  QUICK_REACTION_EMOJIS,
  WALLPAPER_STORAGE_KEY,
  type ArenaReplyRef,
  type ArenaScore,
  type ArenaWallpaper,
} from "@/components/arenas/types";
import { supabase } from "@/lib/supabase";
import { triggerHaptic } from "@/lib/haptics";
import { recordLocalArenaRead } from "@/lib/arenaReadState";

interface WrRoom {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: string;
  is_pro_only: boolean;
}

interface WrSession {
  room_id: string;
  session_id: string;
  status: "idle" | "active";
  round_number: number;
  total_rounds: number;
  current_clue: string | null;
  masked_pattern: string | null;
  first_letter: string | null;
  word_length: number | null;
  hint_used: boolean;
  hint_pattern: string | null;
  round_starts_at: string | null;
  round_ends_at: string | null;
  streak_handle: string | null;
  streak_count: number;
}

interface WrMessage {
  id: string;
  clientKey?: string;
  user_id: string | null;
  handle: string;
  body: string;
  kind: string;
  meta?: {
    round_number?: number;
    total_rounds?: number;
    masked_pattern?: string;
    hint_pattern?: string;
    answer?: string;
    streak?: number;
    reply_to?: ArenaReplyRef | null;
    reactions?: Record<string, string[]> | null;
  } | null;
  created_at: string;
  pending?: boolean;
  status?: "checking" | "sent" | "failed";
}

const SENDER_COLORS = [
  "text-emerald-600 dark:text-emerald-400",
  "text-sky-600 dark:text-sky-400",
  "text-amber-600 dark:text-amber-400",
  "text-rose-600 dark:text-rose-400",
  "text-violet-600 dark:text-violet-400",
  "text-teal-600 dark:text-teal-400",
] as const;

function senderColor(handle: string) {
  let h = 0;
  for (let i = 0; i < handle.length; i++) h = (h * 31 + handle.charCodeAt(i)) | 0;
  return SENDER_COLORS[Math.abs(h) % SENDER_COLORS.length];
}

function readStoredWallpaper(): ArenaWallpaper {
  if (typeof window === "undefined") return "doodle";
  try {
    const val = localStorage.getItem(WALLPAPER_STORAGE_KEY);
    if (val === "doodle" || val === "tinted" || val === "warm" || val === "clean") {
      return val;
    }
  } catch {
    // ignore
  }
  return "doodle";
}

function formatClock(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

export default function WordRushPage() {
  const params = useParams<{ slug: string }>();
  const slug = String(params?.slug || "");
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const viewport = useVisualViewport();
  const { user, profile, session: authSession, loading } = useAuth();

  const [room, setRoom] = useState<WrRoom | null>(null);
  const [session, setSession] = useState<WrSession | null>(null);
  const [messages, setMessages] = useState<WrMessage[]>([]);
  const [scores, setScores] = useState<ArenaScore[]>([]);
  const [muted, setMuted] = useState(false);
  const [muteBusy, setMuteBusy] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [accessError, setAccessError] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [view, setView] = useState<"chat" | "board">("chat");
  const [input, setInput] = useState("");
  const [starting, setStarting] = useState(false);
  const [hintBusy, setHintBusy] = useState(false);
  const [msLeft, setMsLeft] = useState<number | null>(null);
  const [wallpaper, setWallpaper] = useState<ArenaWallpaper>("doodle");
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [reactTargetMsgId, setReactTargetMsgId] = useState<string | null>(null);
  const [replyTarget, setReplyTarget] = useState<ArenaReplyRef | null>(null);
  const [actionMsgId, setActionMsgId] = useState<string | null>(null);
  const [hasUnread, setHasUnread] = useState(false);

  const feedRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLOListElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const hasScrolledRef = useRef(false);
  const nearBottomRef = useRef(true);
  const lastTopRef = useRef(0);
  const forceScrollRef = useRef(false);
  const roomIdRef = useRef<string | null>(null);
  const lastReadSentAtRef = useRef(0);
  const lastTickSecRef = useRef<number | null>(null);
  const clockOffsetRef = useRef(0);
  const tempSeqRef = useRef(0);
  const userId = user?.id ?? null;
  const haptics = Boolean(profile?.haptics_enabled);
  const myHandle = profile?.username
    ? `@${profile.username}`
    : profile?.preferred_name || "Scholar";

  useEffect(() => {
    const t = window.setTimeout(() => setWallpaper(readStoredWallpaper()), 0);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!loading && !user) router.replace("/");
  }, [loading, user, router]);

  useEffect(() => {
    if (!actionMsgId) return;
    const close = () => setActionMsgId(null);
    window.addEventListener("pointerdown", close);
    return () => window.removeEventListener("pointerdown", close);
  }, [actionMsgId]);

  useEffect(() => {
    if (!errorMsg) return;
    const id = setTimeout(() => setErrorMsg(null), 3500);
    return () => clearTimeout(id);
  }, [errorMsg]);

  const mergeMessage = useCallback((prev: WrMessage[], incoming: WrMessage): WrMessage[] => {
    if (prev.some((m) => m.id === incoming.id)) {
      return prev.map((m) =>
        m.id === incoming.id
          ? { ...m, ...incoming, pending: false, status: "sent" as const }
          : m
      );
    }
    return [...prev.slice(-59), { ...incoming, clientKey: incoming.clientKey ?? incoming.id }];
  }, []);

  const loadState = useCallback(async () => {
    if (!slug || !userId) return;
    const { data, error } = await supabase.rpc("arena_word_rush_state", { p_slug: slug });
    const payload = (data || {}) as {
      ok?: boolean;
      error?: string;
      room?: WrRoom;
      session?: WrSession;
      messages?: WrMessage[];
      scores?: ArenaScore[];
      muted?: boolean;
      serverTime?: string;
    };
    if (error || payload.ok === false) {
      setAccessError(payload.error || error?.message || "Could not load Word Rush.");
      setFetching(false);
      return;
    }
    if (payload.serverTime) {
      clockOffsetRef.current = Date.parse(payload.serverTime) - Date.now();
    }
    setRoom(payload.room ?? null);
    setSession(payload.session ?? null);
    setMessages(Array.isArray(payload.messages) ? payload.messages : []);
    setScores(Array.isArray(payload.scores) ? payload.scores : []);
    setMuted(Boolean(payload.muted));
    setFetching(false);
  }, [slug, userId]);

  useEffect(() => {
    const t = window.setTimeout(() => void loadState(), 0);
    return () => window.clearTimeout(t);
  }, [loadState]);

  const markReadNow = useCallback((rid: string | null | undefined, force = false) => {
    if (!rid || !userId) return;
    recordLocalArenaRead(rid, "word_rush");
    const now = Date.now();
    if (!force && now - lastReadSentAtRef.current < 1500) return;
    lastReadSentAtRef.current = now;
    void supabase.rpc("arena_mark_room_read", { p_room_id: rid, p_mode: "word_rush" });
  }, [userId]);

  const handleBack = useCallback(async () => {
    const rid = roomIdRef.current;
    if (rid) {
      recordLocalArenaRead(rid, "word_rush");
      try {
        await Promise.race([
          supabase.rpc("arena_mark_room_read", { p_room_id: rid, p_mode: "word_rush" }),
          new Promise((resolve) => setTimeout(resolve, 400)),
        ]);
      } catch {
        // ignore and navigate
      }
    }
    router.replace("/?tab=arena");
  }, [router]);

  const lastMessage = messages[messages.length - 1];
  const lastMsgSig = lastMessage ? `${lastMessage.id}:${lastMessage.created_at}` : "";

  useEffect(() => {
    roomIdRef.current = room?.id ?? null;
  }, [room?.id]);

  useEffect(() => {
    if (!room?.id || !userId) return;
    markReadNow(room.id, false);
  }, [room?.id, userId, lastMsgSig, markReadNow]);

  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === "hidden" && roomIdRef.current) {
        markReadNow(roomIdRef.current, true);
      }
    };
    document.addEventListener("visibilitychange", onHide);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      if (roomIdRef.current) {
        markReadNow(roomIdRef.current, true);
      }
    };
  }, [markReadNow]);

  useEffect(() => {
    if (!room?.id || !userId) return;
    const ch = supabase
      .channel(`wr:${room.id}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "arena_messages",
          filter: `room_id=eq.${room.id}`,
        },
        (payload) => {
          const msg = payload.new as WrMessage;
          if (!msg.kind.startsWith("wr_")) return;
          setMessages((prev) => mergeMessage(prev, { ...msg, pending: false, status: "sent" }));
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "arena_messages",
          filter: `room_id=eq.${room.id}`,
        },
        (payload) => {
          const updated = payload.new as WrMessage;
          if (!updated?.id) return;
          setMessages((prev) =>
            prev.map((m) => (m.id === updated.id ? { ...m, meta: updated.meta ?? m.meta } : m))
          );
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
        (payload) => {
          const row = payload.new as ArenaScore | undefined;
          if (!row?.user_id) return;
          setScores((prev) => {
            const next = [...prev.filter((s) => s.user_id !== row.user_id), row];
            next.sort((a, b) => b.points - a.points || b.wins - a.wins);
            return next.slice(0, 10);
          });
        }
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(ch);
    };
  }, [room?.id, userId, mergeMessage]);

  useEffect(() => {
    if (!session || session.status !== "active" || !session.round_ends_at || !slug) {
      return;
    }
    const endMs = Date.parse(session.round_ends_at);
    let expiredOnce = false;
    const tick = () => {
      const rem = Math.max(0, endMs - (Date.now() + clockOffsetRef.current));
      setMsLeft(rem);
      if (rem === 0 && !expiredOnce) {
        expiredOnce = true;
        void (async () => {
          const { data } = await supabase.rpc("arena_word_rush_expire", {
            p_slug: slug,
            p_session_id: session.session_id,
            p_round_number: session.round_number,
          });
          const payload = (data || {}) as {
            ok?: boolean;
            skipped?: boolean;
            session?: WrSession;
            newMessages?: WrMessage[];
            serverTime?: string;
          };
          if (payload.ok && !payload.skipped) {
            if (payload.serverTime) {
              clockOffsetRef.current = Date.parse(payload.serverTime) - Date.now();
            }
            if (payload.session) setSession(payload.session);
            if (Array.isArray(payload.newMessages)) {
              setMessages((prev) => {
                let next = prev;
                for (const m of payload.newMessages!) next = mergeMessage(next, m);
                return next;
              });
            }
          }
        })();
      }
    };
    const raf = window.requestAnimationFrame(tick);
    const id = setInterval(tick, 150);
    return () => {
      window.cancelAnimationFrame(raf);
      clearInterval(id);
    };
  }, [session, slug, mergeMessage]);

  useLayoutEffect(() => {
    if (fetching || view !== "chat" || hasScrolledRef.current) return;
    const el = feedRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
    hasScrolledRef.current = true;
    nearBottomRef.current = true;
  }, [fetching, view, lastMsgSig]);

  useEffect(() => {
    if (!hasScrolledRef.current || view !== "chat" || !lastMsgSig) return;
    const isBotMsg = Boolean(lastMessage && lastMessage.kind !== "wr_chat");
    const el0 = feedRef.current;
    const dist0 = el0 ? el0.scrollHeight - el0.scrollTop - el0.clientHeight : 0;
    const shouldPin =
      forceScrollRef.current ||
      nearBottomRef.current ||
      lastMessage?.user_id === userId ||
      (isBotMsg && dist0 < 360);

    if (!shouldPin) {
      const raf = window.requestAnimationFrame(() => setHasUnread(true));
      return () => window.cancelAnimationFrame(raf);
    }

    forceScrollRef.current = false;
    const pinNow = () => {
      const el = feedRef.current;
      if (!el) return;
      nearBottomRef.current = true;
      setHasUnread(false);
      el.scrollTop = el.scrollHeight;
      lastTopRef.current = el.scrollTop;
    };
    pinNow();
    let raf2 = 0;
    const raf1 = window.requestAnimationFrame(() => {
      pinNow();
      raf2 = window.requestAnimationFrame(pinNow);
    });
    const t1 = window.setTimeout(pinNow, 140);
    const t2 = window.setTimeout(pinNow, 300);
    return () => {
      window.cancelAnimationFrame(raf1);
      if (raf2) window.cancelAnimationFrame(raf2);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [lastMsgSig, lastMessage, userId, view]);

  useEffect(() => {
    if (view !== "chat" || !nearBottomRef.current) return;
    const el = feedRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
    lastTopRef.current = el.scrollTop;
  }, [viewport?.height, view, emojiOpen, replyTarget]);

  useEffect(() => {
    if (view !== "chat") return;
    const feedEl = feedRef.current;
    const listEl = listRef.current;
    if (!feedEl && !listEl) return;
    const observer = new ResizeObserver(() => {
      if ((nearBottomRef.current || forceScrollRef.current) && feedRef.current) {
        feedRef.current.scrollTop = feedRef.current.scrollHeight;
        lastTopRef.current = feedRef.current.scrollTop;
      }
    });
    if (feedEl) observer.observe(feedEl);
    if (listEl) observer.observe(listEl);
    return () => observer.disconnect();
  }, [view, fetching]);

  const cycleWallpaper = () => {
    const idx = ARENA_WALLPAPERS.findIndex((wp) => wp.id === wallpaper);
    const next = ARENA_WALLPAPERS[(idx + 1) % ARENA_WALLPAPERS.length].id;
    setWallpaper(next);
    triggerHaptic("tap", haptics);
    try {
      localStorage.setItem(WALLPAPER_STORAGE_KEY, next);
    } catch {
      // ignore
    }
  };

  const handleToggleMute = async () => {
    if (!room?.id || muteBusy) return;
    const nextMuted = !muted;
    setMuted(nextMuted);
    setMuteBusy(true);
    triggerHaptic("tap", haptics);
    const { error } = await supabase.rpc("arena_toggle_mute", {
      p_room_id: room.id,
      p_muted: nextMuted,
    });
    if (error) setMuted(!nextMuted);
    setMuteBusy(false);
  };

  const handleStart = async () => {
    if (starting || !slug) return;
    setStarting(true);
    triggerHaptic("tap", haptics);
    const { data, error } = await supabase.rpc("arena_word_rush_start", { p_slug: slug });
    const payload = (data || {}) as {
      ok?: boolean;
      error?: string;
      session?: WrSession;
      newMessages?: WrMessage[];
      serverTime?: string;
    };
    if (error || payload.ok === false) {
      setErrorMsg(payload.error || error?.message || "Could not start Word Rush.");
    } else {
      if (payload.serverTime) {
        clockOffsetRef.current = Date.parse(payload.serverTime) - Date.now();
      }
      if (payload.session) setSession(payload.session);
      if (Array.isArray(payload.newMessages)) {
        setMessages((prev) => {
          let next = prev;
          for (const m of payload.newMessages!) next = mergeMessage(next, m);
          return next;
        });
      }
    }
    setStarting(false);
  };

  const handleHint = async () => {
    if (hintBusy || !slug) return;
    setHintBusy(true);
    triggerHaptic("tap", haptics);
    const { data, error } = await supabase.rpc("arena_word_rush_hint", { p_slug: slug });
    const payload = (data || {}) as {
      ok?: boolean;
      error?: string;
      session?: WrSession;
      newMessages?: WrMessage[];
      myScore?: ArenaScore;
    };
    if (error || payload.ok === false) {
      setErrorMsg(payload.error || error?.message || "Could not unlock hint.");
    } else {
      if (payload.session) setSession(payload.session);
      if (Array.isArray(payload.newMessages)) {
        setMessages((prev) => {
          let next = prev;
          for (const m of payload.newMessages!) next = mergeMessage(next, m);
          return next;
        });
      }
      if (payload.myScore) {
        setScores((prev) => {
          const next = [...prev.filter((s) => s.user_id !== payload.myScore!.user_id), payload.myScore!];
          next.sort((a, b) => b.points - a.points || b.wins - a.wins);
          return next.slice(0, 10);
        });
      }
    }
    setHintBusy(false);
  };

  const handleReact = async (messageId: string, emoji: string) => {
    if (!userId) return;
    triggerHaptic("tap", haptics);
    const { data, error } = await supabase.rpc("arena_toggle_reaction", {
      p_message_id: messageId,
      p_emoji: emoji,
    });
    const res = (data || {}) as { ok?: boolean; reactions?: Record<string, string[]> };
    if (!error && res.ok && res.reactions) {
      setMessages((prev) =>
        prev.map((m) => (m.id === messageId ? { ...m, meta: { ...(m.meta || {}), reactions: res.reactions } } : m))
      );
    }
  };

  const pushLocalUserCommand = (body: string) => {
    if (!userId) return;
    const id = `local-wr-cmd-${++tempSeqRef.current}`;
    forceScrollRef.current = true;
    setMessages((prev) => [
      ...prev.slice(-59),
      {
        id,
        clientKey: id,
        user_id: userId,
        handle: myHandle,
        body,
        kind: "wr_chat",
        meta: {},
        created_at: new Date().toISOString(),
        pending: false,
        status: "sent",
      },
    ]);
  };

  const pushLocalBotNote = (body: string) => {
    const id = `local-wr-bot-${++tempSeqRef.current}`;
    forceScrollRef.current = true;
    setMessages((prev) => [
      ...prev.slice(-59),
      {
        id,
        clientKey: id,
        user_id: null,
        handle: "Word Rush Bot",
        body,
        kind: "wr_bot",
        meta: {},
        created_at: new Date().toISOString(),
        pending: false,
        status: "sent",
      },
    ]);
  };

  const askBotFromSlash = async (promptText: string) => {
    const token = authSession?.access_token;
    if (!token) {
      pushLocalBotNote("*Sign in first* to ask me a question.");
      return;
    }
    const lastWin = [...messages].reverse().find((m) => m.kind === "wr_winner");
    try {
      const res = await fetch("/api/arena/bot-reply", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          slug,
          mode: "word_rush",
          text: promptText.slice(0, 140),
          replyTo: lastWin
            ? { id: lastWin.id, handle: lastWin.handle, body: lastWin.body }
            : null,
        }),
      });
      const aiData = (await res.json().catch(() => null)) as {
        ok?: boolean;
        message?: WrMessage;
        error?: string;
      } | null;
      if (aiData?.ok && aiData.message) {
        setMessages((prev) => mergeMessage(prev, aiData.message!));
      } else {
        pushLocalBotNote(aiData?.error || "Give me a second and try again!");
      }
    } catch {
      pushLocalBotNote("*Network hiccup.* Try again in a moment!");
    }
  };

  const executeSlashCommand = (cleaned: string): boolean => {
    const parsedCmd = parseSlashCommand(cleaned);
    if (!parsedCmd || !userId) return false;
    setInput("");
    setReplyTarget(null);
    setEmojiOpen(false);
    triggerHaptic("tap", haptics);
    pushLocalUserCommand(cleaned);
    const { cmd, arg } = parsedCmd;
    if (cmd === "start") {
      void handleStart();
      return true;
    }
    if (cmd === "hint") {
      void handleHint();
      return true;
    }
    if (cmd === "skip") {
      pushLocalBotNote(
        isActive
          ? "*No skipping mid-timer!* Drop a guess or type **/hint** (**-10 pts**) to reveal a letter."
          : "No active round right now. Type **/start** for a fresh match!"
      );
      return true;
    }
    if (cmd === "help") {
      pushLocalBotNote(buildHelpText("word_rush"));
      return true;
    }
    if (cmd === "rules") {
      pushLocalBotNote(buildRulesText("word_rush"));
      return true;
    }
    if (cmd === "rank" || cmd === "me") {
      pushLocalBotNote(buildRankText(scores, userId, myHandle));
      return true;
    }
    if (cmd === "board" || cmd === "top") {
      pushLocalBotNote(buildBoardText(scores));
      return true;
    }
    if (cmd === "hype") {
      pushLocalBotNote(buildHypeText(myHandle, room?.name || "Word Rush"));
      return true;
    }
    if (cmd === "roast") {
      pushLocalBotNote(buildRoastText(myHandle, arg));
      return true;
    }
    if (cmd === "challenge") {
      pushLocalBotNote(buildChallengeText(myHandle, arg));
      return true;
    }
    if (cmd === "mute" || cmd === "unmute") {
      const wantMuted = cmd === "mute";
      if (muted !== wantMuted) void handleToggleMute();
      pushLocalBotNote(
        wantMuted
          ? "Notifications **muted** for this room. Type **/unmute** anytime."
          : "Notifications **back on** for this room!"
      );
      return true;
    }
    if (cmd === "ask") {
      if (!arg) {
        pushLocalBotNote("Usage: **/ask** *your question here*");
        return true;
      }
      void askBotFromSlash(arg);
      return true;
    }
    if (cmd === "explain") {
      void askBotFromSlash("Explain the last completed word clue briefly.");
      return true;
    }
    pushLocalBotNote(`*Unknown command* **/${cmd}**. Type **/help** to see what I can do.`);
    return true;
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = input.trim();
    if (!cleaned || !userId) return;
    if (executeSlashCommand(cleaned)) return;
    const activeReply = replyTarget;
    setInput("");
    setReplyTarget(null);
    setEmojiOpen(false);
    inputRef.current?.focus({ preventScroll: true });
    window.requestAnimationFrame(() => {
      inputRef.current?.focus({ preventScroll: true });
    });
    triggerHaptic("tap", haptics);

    const tempId = `temp-${++tempSeqRef.current}`;
    forceScrollRef.current = true;
    setMessages((prev) => [
      ...prev.slice(-59),
      {
        id: tempId,
        clientKey: tempId,
        user_id: userId,
        handle: myHandle,
        body: cleaned,
        kind: "wr_chat",
        meta: activeReply ? { reply_to: activeReply } : {},
        created_at: new Date().toISOString(),
        pending: true,
        status: "checking",
      },
    ]);

    const { data, error } = await supabase.rpc("arena_word_rush_guess", {
      p_slug: slug,
      p_text: cleaned,
      p_reply_to: activeReply,
    });
    const payload = (data || {}) as {
      ok?: boolean;
      won?: boolean;
      error?: string;
      message?: WrMessage;
      newMessages?: WrMessage[];
      session?: WrSession;
      myScore?: ArenaScore | null;
      serverTime?: string;
    };

    if (error || payload.ok === false) {
      setMessages((prev) =>
        prev.map((m) => (m.id === tempId ? { ...m, pending: false, status: "failed" } : m))
      );
      setErrorMsg(payload.error || error?.message || "Could not send.");
      return;
    }
    if (payload.serverTime) {
      clockOffsetRef.current = Date.parse(payload.serverTime) - Date.now();
    }
    setMessages((prev) => {
      let next = prev.map((m) =>
        m.id === tempId && payload.message
          ? { ...payload.message, clientKey: tempId, pending: false, status: "sent" as const }
          : m
      );
      if (Array.isArray(payload.newMessages)) {
        for (const m of payload.newMessages) next = mergeMessage(next, m);
      }
      return next;
    });
    if (payload.session) setSession(payload.session);
    if (payload.won) {
      triggerHaptic("correct", haptics);
      if (payload.myScore) {
        setScores((prev) => {
          const next = [...prev.filter((s) => s.user_id !== payload.myScore!.user_id), payload.myScore!];
          next.sort((a, b) => b.points - a.points || b.wins - a.wins);
          return next.slice(0, 10);
        });
      }
    }
  };

  const openEmojiBank = useCallback(() => {
    inputRef.current?.blur();
    if (typeof document !== "undefined") {
      (document.activeElement as HTMLElement | null)?.blur?.();
    }
    setEmojiOpen(true);
  }, []);

  const mentionCandidates = useMemo<MentionCandidate[]>(() => {
    const out: MentionCandidate[] = [
      { handle: "bot", label: "Word Rush Bot", isBot: true },
    ];
    const seen = new Set<string>(["bot"]);
    const mine = myHandle.replace(/^@+/, "").trim().toLowerCase();
    const pushHandle = (raw?: string | null) => {
      if (!raw) return;
      const clean = raw.replace(/^@+/, "").trim();
      const key = clean.toLowerCase();
      if (!clean || key === mine || key.includes("bot") || seen.has(key)) return;
      if (!/^[A-Za-z0-9_]{2,24}$/.test(clean)) return;
      seen.add(key);
      out.push({ handle: clean, label: "" });
    };
    for (const s of scores) pushHandle(s.handle);
    for (const m of messages) {
      if (m.kind === "wr_chat") pushHandle(m.handle);
    }
    return out;
  }, [messages, scores, myHandle]);

  const mentionSuggestions = useMemo(() => {
    const match = extractMentionQuery(input);
    if (!match) return [];
    return mentionCandidates
      .filter((c) => c.handle.toLowerCase().includes(match.query))
      .slice(0, 6);
  }, [input, mentionCandidates]);

  const slashSuggestions = useMemo(
    () => filterSlashCommands(input, "word_rush"),
    [input]
  );

  const handlePickSlashCommand = (item: SlashCommandDef) => {
    triggerHaptic("tap", haptics);
    if (item.needsArg) {
      setInput(`/${item.cmd} `);
      inputRef.current?.focus();
      return;
    }
    executeSlashCommand(`/${item.cmd}`);
  };

  const tickSecondsLeft =
    session?.status === "active" && msLeft != null ? Math.ceil(msLeft / 1000) : null;
  useEffect(() => {
    if (
      session?.status !== "active" ||
      tickSecondsLeft == null ||
      tickSecondsLeft > 5 ||
      tickSecondsLeft <= 0 ||
      reduceMotion ||
      !haptics
    ) {
      if (tickSecondsLeft == null || tickSecondsLeft > 5) lastTickSecRef.current = null;
      return;
    }
    if (lastTickSecRef.current !== tickSecondsLeft) {
      lastTickSecRef.current = tickSecondsLeft;
      try {
        navigator.vibrate?.(18);
      } catch {
        // ignore
      }
    }
  }, [session?.status, tickSecondsLeft, reduceMotion, haptics]);

  if (loading || !user || fetching) {
    return (
      <main className="flex min-h-[100dvh] items-center justify-center bg-paper text-ink">
        <HugeiconsIcon icon={Loading03Icon} size={28} className="animate-spin text-accent" />
      </main>
    );
  }

  if (accessError) {
    return (
      <main className="flex min-h-[100dvh] flex-col items-center justify-center gap-3 bg-paper px-6 text-center text-ink">
        <p className="font-display text-lg font-extrabold">{accessError}</p>
        <button
          type="button"
          onClick={() => router.replace("/?tab=arena")}
          className="rounded-full bg-accent px-5 py-2.5 text-xs font-extrabold text-on-accent"
        >
          Back to Arena
        </button>
      </main>
    );
  }

  const isActive = session?.status === "active";
  const secondsLeft = isActive && msLeft != null ? Math.ceil(msLeft / 1000) : null;
  const progressPct =
    isActive && msLeft != null ? Math.max(0, Math.min(100, (msLeft / 30_000) * 100)) : 0;
  const isUrgent = secondsLeft != null && secondsLeft <= 5;
  const isAmber = secondsLeft != null && secondsLeft <= 10 && !isUrgent;
  const myScore = scores.find((s) => s.user_id === user.id);
  const myRank = myScore ? scores.indexOf(myScore) + 1 : undefined;
  const activeWallpaperLabel =
    ARENA_WALLPAPERS.find((wp) => wp.id === wallpaper)?.label || "Wallpaper";

  return (
    <div
      style={viewport ? { top: viewport.offsetTop, height: viewport.height } : { top: 0, height: "100dvh" }}
      className="fixed inset-x-0 flex flex-col overflow-hidden bg-paper text-ink"
    >
      <header className="relative z-20 w-full shrink-0 border-b border-hairline bg-paper px-2 py-2 pt-[max(0.45rem,env(safe-area-inset-top))]">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => void handleBack()}
            aria-label="Back to Arena"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink hover:bg-chip active:scale-95"
          >
            <HugeiconsIcon icon={ArrowLeft01Icon} size={22} />
          </button>
          <span
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-display text-xs font-extrabold text-[#14130F]"
            style={{ backgroundColor: "#FFC83D" }}
          >
            WR
          </span>
          <div className="min-w-0 flex-1">
            <h1 className="truncate font-display text-[15.5px] leading-tight font-extrabold">
              {room?.name || "Word Rush"}
            </h1>
            <p className="truncate text-[11px] font-semibold text-muted-ink tabular-nums">
              {isActive
                ? `Round ${session.round_number} of ${session.total_rounds}`
                : "Word Rush · 15 rounds · 30s each"}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleToggleMute()}
            disabled={muteBusy}
            aria-label={muted ? "Unmute" : "Mute"}
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border ${
              muted
                ? "border-danger/35 bg-danger-tint text-danger"
                : "border-hairline bg-surface-raised text-ink"
            }`}
          >
            {muted ? (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                <path d="M18.63 13A17.89 17.89 0 0 1 18 8" />
                <path d="M6.26 6.26A5.86 5.86 0 0 0 6 8c0 7-3 9-3 9h14" />
                <path d="M18 8a6 6 0 0 0-9.33-5" />
                <line x1="1" y1="1" x2="23" y2="23" />
              </svg>
            ) : (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                <path d="M13.73 21a2 2 0 0 1-3.46 0" />
              </svg>
            )}
          </button>
          <button
            type="button"
            onClick={cycleWallpaper}
            aria-label="Switch wallpaper"
            title={`Wallpaper: ${activeWallpaperLabel}`}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-hairline bg-surface-raised text-ink active:scale-95"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="18" height="18" rx="4" />
              <circle cx="8.5" cy="8.5" r="1.5" />
              <path d="m21 15-5-5L5 21" />
            </svg>
          </button>
          <button
            type="button"
            onClick={() => setView((v) => (v === "chat" ? "board" : "chat"))}
            className={`inline-flex h-9 shrink-0 items-center gap-1 rounded-full border px-2.5 text-xs font-extrabold ${
              view === "board"
                ? "border-ink bg-ink text-paper"
                : "border-hairline bg-surface-raised text-ink"
            }`}
          >
            <span>{view === "board" ? "Chat" : "Board"}</span>
            {view === "chat" && myRank ? (
              <span className="rounded-full bg-accent px-1.5 py-0.5 text-[10px] text-on-accent tabular-nums">
                #{myRank}
              </span>
            ) : null}
          </button>
        </div>
      </header>

      {isActive && secondsLeft != null && (
        <div className="relative z-10 w-full shrink-0 border-b border-hairline bg-surface px-3.5 py-2">
          <div className="flex items-center justify-between gap-2 text-xs font-extrabold tabular-nums">
            <span className="truncate text-muted-ink">
              Round {session.round_number} of {session.total_rounds}
              {session?.streak_count && session.streak_count >= 2 && session.streak_handle
                ? ` · 🔥 ${session.streak_handle} (${session.streak_count}x)`
                : ""}
            </span>
            <span
              className={`shrink-0 rounded-full px-3 py-1 text-sm leading-none font-extrabold tabular-nums transition-colors ${
                isUrgent
                  ? `bg-danger text-white shadow-sm ${reduceMotion ? "" : "animate-pulse"}`
                  : isAmber
                    ? "bg-amber-500 text-[#14130F] shadow-xs"
                    : "bg-accent text-on-accent shadow-xs"
              }`}
            >
              {secondsLeft}s
            </span>
          </div>
          <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-chip">
            <div
              className={`h-full rounded-full transition-[width] duration-150 ease-linear ${
                isUrgent ? "bg-danger" : isAmber ? "bg-amber-500" : "bg-accent"
              }`}
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      )}

      {isActive && session?.current_clue && (
        <div className="relative z-10 w-full shrink-0 border-b border-hairline bg-surface px-3.5 py-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <p className="text-[12.5px] font-extrabold text-ink">
                {session.current_clue}
              </p>
              <p className="mt-1 font-display text-lg font-extrabold tracking-[0.14em] text-accent">
                {session.hint_used && session.hint_pattern
                  ? session.hint_pattern
                  : session.masked_pattern}
              </p>
            </div>
            {!session.hint_used && (
              <button
                type="button"
                disabled={hintBusy}
                onClick={() => void handleHint()}
                className="shrink-0 rounded-full border border-hairline bg-surface-raised px-3 py-1.5 text-[11px] font-extrabold text-ink hover:bg-chip disabled:opacity-50"
              >
                {hintBusy ? "..." : "Hint (-10)"}
              </button>
            )}
          </div>
        </div>
      )}

      <div data-wallpaper={wallpaper} className="arena-whatsapp-bg relative min-h-0 w-full flex-1">
        <div
          ref={feedRef}
          onScroll={(e) => {
            if (view !== "chat") return;
            const el = e.currentTarget;
            const dist = el.scrollHeight - el.scrollTop - el.clientHeight;
            if (dist < 140) {
              nearBottomRef.current = true;
              setHasUnread(false);
            } else if (el.scrollTop < lastTopRef.current - 4 && dist > 220) {
              nearBottomRef.current = false;
            }
            lastTopRef.current = el.scrollTop;
          }}
          className="custom-scrollbar h-full w-full overflow-y-auto overscroll-contain px-2.5 py-2.5 sm:px-5"
        >
          {view === "board" ? (
            <div className="mx-auto w-full max-w-md py-2">
              <Leaderboard
                scores={scores}
                me={myScore ? { rank: myRank || 1, points: myScore.points, wins: myScore.wins } : null}
                myId={user.id}
                myHandle={myHandle}
                onBack={() => setView("chat")}
              />
            </div>
          ) : (
            <ol ref={listRef} className="flex flex-col gap-1.5 pb-2">
              {messages.length === 0 && (
                <li className="py-10 text-center text-xs font-semibold text-muted-ink">
                  No rounds yet. Tap Start Word Rush below!
                </li>
              )}
              {messages.map((msg, idx) => {
                const prev = idx > 0 ? messages[idx - 1] : null;
                const currDay = dayKey(msg.created_at);
                const prevDay = prev ? dayKey(prev.created_at) : "";
                const showStamp = Boolean(currDay && currDay !== prevDay);
                const isMine = msg.user_id === user.id;
                const isBot = msg.kind !== "wr_chat";
                const time = formatClock(msg.created_at);
                const reactions = msg.meta?.reactions
                  ? Object.entries(msg.meta.reactions).filter(([, us]) => Array.isArray(us) && us.length > 0)
                  : [];

                return (
                  <motion.li
                    key={msg.clientKey ?? msg.id}
                    initial={reduceMotion ? false : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`relative flex flex-col ${isMine ? "items-end" : "items-start"} ${reactions.length > 0 ? "mb-2.5" : ""}`}
                  >
                    {showStamp && (
                      <div className="my-2 flex w-full justify-center">
                        <span className="rounded-full border border-hairline bg-surface-raised/95 px-3 py-0.5 text-[10.5px] font-bold text-muted-ink shadow-xs">
                          {formatDayStamp(msg.created_at)}
                        </span>
                      </div>
                    )}
                    {actionMsgId === msg.id && (
                      <div
                        onPointerDown={(e) => e.stopPropagation()}
                        className={`absolute -top-12 z-30 flex items-center gap-0.5 rounded-full border border-hairline bg-surface-raised px-1.5 py-1 shadow-lg ${
                          isMine ? "right-0" : "left-2"
                        }`}
                      >
                        {QUICK_REACTION_EMOJIS.map((em) => (
                          <button
                            key={em}
                            type="button"
                            onClick={() => {
                              void handleReact(msg.id, em);
                              setActionMsgId(null);
                            }}
                            className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-chip active:scale-90"
                          >
                            <AnimatedEmoji emoji={em} size={24} animateOnceMs={0} />
                          </button>
                        ))}
                        <button
                          type="button"
                          aria-label="More reactions"
                          onClick={() => {
                            const targetId = msg.id;
                            setActionMsgId(null);
                            setReactTargetMsgId(targetId);
                            openEmojiBank();
                          }}
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-chip text-ink transition-transform hover:bg-accent-tint active:scale-90"
                        >
                          <svg
                            width="16"
                            height="16"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <line x1="12" y1="5" x2="12" y2="19" />
                            <line x1="5" y1="12" x2="19" y2="12" />
                          </svg>
                        </button>
                      </div>
                    )}
                    {!isBot && msg.status !== "failed" && !msg.meta?.reply_to && isSingleEmoji(msg.body) ? (
                      <div className={`flex flex-col ${isMine ? "items-end" : "items-start"} rounded-[16px] px-1 py-0.5 select-none`}>
                        {!isMine && (
                          <p className={`mb-0.5 rounded-full bg-surface-raised/85 px-2 py-0.5 text-[11px] font-extrabold shadow-xs ${senderColor(msg.handle)}`}>
                            {msg.handle}
                          </p>
                        )}
                        <AnimatedEmoji emoji={msg.body.trim()} size={58} animateOnceMs={3600} replayOnTap />
                        <span className="mt-0.5 inline-flex items-center gap-1 rounded-full bg-surface-raised/85 px-1.5 py-0.5 text-[10px] leading-none font-semibold text-muted-ink shadow-xs tabular-nums">
                          <span>{time}</span>
                          {isMine && (
                            <span className={msg.pending ? "opacity-70" : "tracking-[-0.18em]"}>
                              {msg.pending ? "✓" : "✓✓"}
                            </span>
                          )}
                        </span>
                      </div>
                    ) : (
                      <div
                        onContextMenu={(e) => {
                          e.preventDefault();
                          if (!msg.id.startsWith("temp-")) setActionMsgId(msg.id);
                        }}
                        className={`max-w-[84%] rounded-[12px] px-3 py-2 shadow-xs select-none sm:max-w-[68%] ${
                          isMine
                            ? msg.status === "failed"
                              ? "border border-danger/50 bg-danger-tint text-danger"
                              : "arena-bubble-out"
                            : isBot
                              ? msg.kind === "wr_winner"
                                ? "border border-accent/40 bg-accent-tint/90 text-ink"
                                : "border border-hairline bg-surface-raised text-ink"
                              : "border border-hairline bg-surface-raised text-ink"
                        }`}
                      >
                        {!isMine && (
                          <p className={`mb-0.5 text-[11.5px] font-extrabold ${isBot ? "arena-accent-ink" : senderColor(msg.handle)}`}>
                            {msg.handle}
                          </p>
                        )}
                        <p className={`text-[14px] leading-snug break-words ${isBot ? "font-normal" : "font-semibold"}`}>
                          {isBot ? renderBotText(msg.body) : renderMentionText(msg.body, isMine && msg.status !== "failed")}
                        </p>
                        {msg.kind === "wr_clue" && msg.meta?.masked_pattern && (
                          <p className="mt-1 font-display text-base font-extrabold tracking-[0.14em] text-accent">
                            {msg.meta.masked_pattern}
                          </p>
                        )}
                        <div className="mt-0.5 flex justify-end gap-1 text-[10px] opacity-80 tabular-nums">
                          <span>{time}</span>
                          {isMine && msg.status !== "failed" && (
                            <span className={msg.pending ? "opacity-70" : "tracking-[-0.18em]"}>
                              {msg.pending ? "✓" : "✓✓"}
                            </span>
                          )}
                        </div>
                      </div>
                    )}
                    {reactions.length > 0 && (
                      <div className={`relative z-10 -mt-2.5 flex flex-wrap gap-1 ${isMine ? "justify-end pr-2" : "justify-start pl-2"}`}>
                        {reactions.map(([em, us]) => (
                          <button
                            key={em}
                            type="button"
                            onClick={() => void handleReact(msg.id, em)}
                            className={`inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 leading-none font-bold shadow-sm ring-2 ring-paper/85 ${
                              us.includes(user.id)
                                ? "border-accent/60 bg-accent-tint text-ink"
                                : "border-hairline bg-surface-raised text-ink"
                            }`}
                          >
                            <AnimatedEmoji emoji={em} size={18} animateOnceMs={3200} />
                            {us.length > 1 && <span className="text-[11px] font-extrabold tabular-nums">{us.length}</span>}
                          </button>
                        ))}
                      </div>
                    )}
                  </motion.li>
                );
              })}
            </ol>
          )}
        </div>
        {view === "chat" && hasUnread && (
          <button
            type="button"
            onClick={() => {
              const el = feedRef.current;
              if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
              nearBottomRef.current = true;
              setHasUnread(false);
            }}
            className="absolute bottom-2 left-1/2 min-h-10 -translate-x-1/2 rounded-full bg-ink px-4 text-xs font-extrabold text-paper shadow-md"
          >
            New messages ↓
          </button>
        )}
      </div>

      <footer className="relative z-20 w-full shrink-0 space-y-2 border-t border-hairline bg-paper px-3 pt-2.5 pb-[max(0.6rem,env(safe-area-inset-bottom))]">
        {errorMsg && (
          <p role="alert" className="rounded-xl bg-danger-tint px-3 py-1.5 text-xs font-bold text-danger">
            {errorMsg}
          </p>
        )}

        {view === "chat" && !isActive && (
          <button
            type="button"
            disabled={starting}
            onClick={() => void handleStart()}
            className="min-h-[56px] w-full rounded-full text-sm font-extrabold shadow-sm transition-transform active:scale-[0.98] disabled:opacity-50"
            style={{ backgroundColor: "#FFC83D", color: "#14130F" }}
          >
            {starting ? "Starting Word Rush..." : "Start Word Rush"}
          </button>
        )}

        <SlashCommandBar
          commands={slashSuggestions}
          onPick={handlePickSlashCommand}
        />

        <MentionSuggestionsBar
          suggestions={mentionSuggestions}
          onPick={(handle) => {
            setInput((cur) => applyMention(cur, handle));
            inputRef.current?.focus();
          }}
        />

        <form onSubmit={handleSend} className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              if (emojiOpen) {
                setReactTargetMsgId(null);
                setEmojiOpen(false);
              } else {
                openEmojiBank();
              }
            }}
            onMouseDown={(e) => e.preventDefault()}
            aria-label="Open emoji picker"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-hairline bg-surface-raised text-muted-ink hover:text-ink"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <path d="M8 14s1.5 2 4 2 4-2 4-2" />
              <line x1="9" y1="9" x2="9.01" y2="9" />
              <line x1="15" y1="9" x2="15.01" y2="9" />
            </svg>
          </button>
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onFocus={() => {
              if (emojiOpen) {
                setReactTargetMsgId(null);
                setEmojiOpen(false);
              }
              setTimeout(() => {
                if (nearBottomRef.current && feedRef.current) {
                  feedRef.current.scrollTop = feedRef.current.scrollHeight;
                }
              }, 160);
              setTimeout(() => {
                if (nearBottomRef.current && feedRef.current) {
                  feedRef.current.scrollTop = feedRef.current.scrollHeight;
                }
              }, 320);
            }}
            placeholder={isActive ? "Type the word..." : "Chat or type /start..."}
            maxLength={140}
            className="min-h-11 min-w-0 flex-1 rounded-full border-2 border-hairline bg-surface-raised px-4 text-base font-semibold text-ink placeholder:text-[13px] placeholder:text-muted-ink focus:border-accent focus:outline-none"
          />
          <button
            type="submit"
            aria-disabled={!input.trim()}
            onMouseDown={(e) => e.preventDefault()}
            aria-label="Send message"
            className={`accent-transition flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent text-on-accent active:scale-90 ${
              !input.trim() ? "opacity-45" : ""
            }`}
          >
            <HugeiconsIcon icon={SentIcon} size={19} className="-translate-x-px translate-y-px" />
          </button>
        </form>

        <EmojiPickerSheet
          open={emojiOpen}
          title={reactTargetMsgId ? "React with emoji" : "Emojis"}
          onPick={(emoji) => {
            if (reactTargetMsgId) {
              const target = reactTargetMsgId;
              setReactTargetMsgId(null);
              setEmojiOpen(false);
              void handleReact(target, emoji);
              return;
            }
            setInput((cur) => `${cur}${emoji}`.slice(0, 140));
          }}
          onClose={() => {
            setReactTargetMsgId(null);
            setEmojiOpen(false);
          }}
        />
      </footer>
    </div>
  );
}
