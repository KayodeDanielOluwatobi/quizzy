"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowLeft01Icon,
  Loading03Icon,
  SentIcon,
  Timer01Icon,
} from "@hugeicons/core-free-icons";
import { useAuth } from "@/components/AuthProvider";
import { ChemText } from "@/components/ChemText";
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
import { useVisualViewport } from "@/components/arenas/useVisualViewport";
import {
  ARENA_WALLPAPERS,
  dayKey,
  formatDayStamp,
  QUICK_REACTION_EMOJIS,
  WALLPAPER_STORAGE_KEY,
  type ArenaReplyRef,
  type ArenaWallpaper,
} from "@/components/arenas/types";
import { supabase } from "@/lib/supabase";
import { triggerHaptic } from "@/lib/haptics";
import { recordLocalArenaRead } from "@/lib/arenaReadState";

const LETTERS = ["A", "B", "C", "D"] as const;

function readStoredWallpaper(): ArenaWallpaper {
  if (typeof window === "undefined") return "doodle";
  try {
    const val = localStorage.getItem(WALLPAPER_STORAGE_KEY);
    if (ARENA_WALLPAPERS.some((w) => w.id === val)) return val as ArenaWallpaper;
  } catch {
    // ignore
  }
  return "doodle";
}

function handleInitial(handle: string) {
  const clean = handle.replace(/^@+/, "").trim();
  return Array.from(clean)[0]?.toUpperCase() || "S";
}

function avatarBg(handle: string) {
  const bgs = [
    "bg-emerald-600",
    "bg-sky-600",
    "bg-amber-600",
    "bg-rose-600",
    "bg-violet-600",
    "bg-teal-600",
  ] as const;
  let hash = 0;
  for (let i = 0; i < handle.length; i++) hash = (hash * 31 + handle.charCodeAt(i)) | 0;
  return bgs[Math.abs(hash) % bgs.length];
}

async function copyOgaText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fallback below
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

interface OgaRoom {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: string;
  track_scope: string;
  is_pro_only: boolean;
}

interface OgaSession {
  room_id: string;
  session_id: string;
  player_user_id: string | null;
  player_handle: string | null;
  q_index: number;
  points: number;
  safe_points: number;
  question_text: string | null;
  question_image_url: string | null;
  options: string[] | null;
  eliminated_indices: number[];
  lifeline_5050_used: boolean;
  lifeline_ask_used: boolean;
  ask_ends_at: string | null;
  question_ends_at: string | null;
  status: "idle" | "active";
}

interface OgaQueueEntry {
  id?: string;
  user_id: string;
  handle: string;
  joined_at: string;
}

interface OgaMessage {
  id: string;
  clientKey?: string;
  user_id: string | null;
  handle: string;
  body: string;
  kind: string;
  meta?: {
    q_index?: number;
    options?: string[];
    image_url?: string | null;
    reply_to?: ArenaReplyRef | null;
    reactions?: Record<string, string[]> | null;
  } | null;
  created_at: string;
  pending?: boolean;
  status?: "checking" | "sent" | "failed";
  retryChoiceIndex?: number;
  retryText?: string;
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

export default function OgaPassOgaPage() {
  const params = useParams<{ slug: string }>();
  const slug = String(params?.slug || "");
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const viewport = useVisualViewport();
  const { user, session: authSession, profile, loading } = useAuth();
  const accessToken = authSession?.access_token;

  const [room, setRoom] = useState<OgaRoom | null>(null);
  const [oga, setOga] = useState<OgaSession | null>(null);
  const [queue, setQueue] = useState<OgaQueueEntry[]>([]);
  const [messages, setMessages] = useState<OgaMessage[]>([]);
  const [votes, setVotes] = useState<[number, number, number, number]>([0, 0, 0, 0]);
  const [totalVotes, setTotalVotes] = useState(0);
  const [myVote, setMyVote] = useState<number | null>(null);
  const [onlineCount, setOnlineCount] = useState(1);
  const [fetching, setFetching] = useState(true);
  const [accessError, setAccessError] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState(false);
  const [checkingChoice, setCheckingChoice] = useState<number | null>(null);
  const [input, setInput] = useState("");
  const [msLeft, setMsLeft] = useState<number | null>(null);
  const [timerTotalMs, setTimerTotalMs] = useState<number>(20_000);
  const [askSecondsLeft, setAskSecondsLeft] = useState<number>(0);
  const [wallpaper, setWallpaper] = useState<ArenaWallpaper>("doodle");
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [reactTargetMsgId, setReactTargetMsgId] = useState<string | null>(null);
  const [replyTarget, setReplyTarget] = useState<ArenaReplyRef | null>(null);
  const [actionMsgId, setActionMsgId] = useState<string | null>(null);
  const [copiedToast, setCopiedToast] = useState(false);
  const [botThinking, setBotThinking] = useState(false);
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const highlightTimerRef = useRef<number | null>(null);

  const jumpToMessage = (id: string) => {
    const el = document.querySelector(`[data-msg-id="${CSS.escape(id)}"]`) as HTMLElement | null;
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    setHighlightId(id);
    if (highlightTimerRef.current !== null) window.clearTimeout(highlightTimerRef.current);
    highlightTimerRef.current = window.setTimeout(() => setHighlightId(null), 1500);
  };
  const [swipeState, setSwipeState] = useState<{ id: string; offset: number } | null>(null);
  const [muted, setMuted] = useState(false);
  const [muteBusy, setMuteBusy] = useState(false);
  const [hasUnread, setHasUnread] = useState(false);
  const [initialMessageIds, setInitialMessageIds] = useState<Set<string>>(
    () => new Set()
  );

  const feedRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLOListElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const hasInitialScrolledRef = useRef(false);
  const initialCapturedRef = useRef(false);
  const nearBottomRef = useRef(true);
  const lastTopRef = useRef(0);
  const forceScrollRef = useRef(false);
  const roomIdRef = useRef<string | null>(null);
  const lastReadSentAtRef = useRef(0);
  const lastTickSecRef = useRef<number | null>(null);
  const pressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const gestureRef = useRef<{
    id: string;
    x: number;
    y: number;
    locked: boolean;
    crossed: boolean;
    msg: OgaMessage;
  } | null>(null);
  const clockOffsetRef = useRef(0);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const votesByUserRef = useRef<Map<string, number>>(new Map());
  const activeVoteKeyRef = useRef<string>("");
  const tempSeqRef = useRef(0);
  const userId = user?.id ?? null;
  const haptics = Boolean(profile?.haptics_enabled);

  useEffect(() => {
    const t = window.setTimeout(() => setWallpaper(readStoredWallpaper()), 0);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!actionMsgId) return;
    const close = () => setActionMsgId(null);
    window.addEventListener("pointerdown", close);
    return () => window.removeEventListener("pointerdown", close);
  }, [actionMsgId]);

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
  const myHandle = profile?.username
    ? `@${profile.username}`
    : profile?.preferred_name || "Scholar";

  useEffect(() => {
    if (!loading && !user) router.replace("/");
  }, [loading, user, router]);

  const recomputeVotesFromMap = useCallback(() => {
    const counts: [number, number, number, number] = [0, 0, 0, 0];
    let mine: number | null = null;
    for (const [uid, choice] of votesByUserRef.current.entries()) {
      if (choice >= 0 && choice <= 3) counts[choice] += 1;
      if (userId && uid === userId) mine = choice;
    }
    setVotes(counts);
    setTotalVotes(counts[0] + counts[1] + counts[2] + counts[3]);
    setMyVote(mine);
  }, [userId]);

  const applyPayload = useCallback(
    (data: {
      room?: OgaRoom;
      session?: OgaSession | null;
      queue?: OgaQueueEntry[];
      messages?: OgaMessage[];
      votes?: [number, number, number, number];
      voteRows?: { user_id: string; choice_index: number }[];
      totalVotes?: number;
      myVote?: number | null;
      serverTime?: string;
    }) => {
      if (data.serverTime) {
        clockOffsetRef.current = Date.parse(data.serverTime) - Date.now();
      }
      if (data.room) setRoom(data.room);
      if ("session" in data) {
        const nextSess = data.session ?? null;
        setOga(nextSess);
        const nextKey =
          nextSess?.status === "active"
            ? `${nextSess.session_id}:${nextSess.q_index}`
            : "";
        if (nextKey !== activeVoteKeyRef.current) {
          activeVoteKeyRef.current = nextKey;
          votesByUserRef.current = new Map();
        }
      }
      if (data.queue) setQueue(data.queue);
      if (data.messages) {
        const incomingList = data.messages;
        if (!initialCapturedRef.current) {
          initialCapturedRef.current = true;
          const idSet = new Set<string>();
          for (const m of incomingList) {
            idSet.add(m.id);
            if (m.clientKey) idSet.add(m.clientKey);
          }
          setInitialMessageIds(idSet);
        }
        setMessages((prev) => {
          const matchedPrevKeys = new Set<string>();
          const reconciled = incomingList.map((srv) => {
            const byId = prev.find((p) => p.id === srv.id);
            if (byId) {
              const key = byId.clientKey ?? byId.id;
              matchedPrevKeys.add(byId.id);
              return { ...srv, clientKey: key, pending: false, status: "sent" as const };
            }
            if ((srv.kind === "oga_chat" || srv.kind === "oga_answer") && srv.user_id) {
              const srvTime = Date.parse(srv.created_at) || Date.now();
              const echo = prev.find(
                (p) =>
                  !matchedPrevKeys.has(p.id) &&
                  p.kind === srv.kind &&
                  (p.id.startsWith("temp-") || p.id.startsWith("bc-")) &&
                  p.user_id === srv.user_id &&
                  p.body === srv.body &&
                  Math.abs(srvTime - (Date.parse(p.created_at) || srvTime)) < 8000
              );
              if (echo) {
                const key = echo.clientKey ?? echo.id;
                matchedPrevKeys.add(echo.id);
                return { ...srv, clientKey: key, pending: false, status: "sent" as const };
              }
            }
            return { ...srv, clientKey: srv.clientKey ?? srv.id, pending: false, status: "sent" as const };
          });

          const stillPending = prev.filter(
            (p) =>
              (p.pending || p.status === "failed") &&
              p.id.startsWith("temp-") &&
              (p.kind === "oga_chat" || p.kind === "oga_answer") &&
              !matchedPrevKeys.has(p.id)
          );
          return [...reconciled, ...stillPending];
        });
      }
      if (Array.isArray(data.voteRows)) {
        const map = new Map<string, number>();
        for (const r of data.voteRows) {
          map.set(r.user_id, r.choice_index);
        }
        votesByUserRef.current = map;
      }
      if (data.votes) setVotes(data.votes);
      if (typeof data.totalVotes === "number") setTotalVotes(data.totalVotes);
      if ("myVote" in data) setMyVote(data.myVote ?? null);
    },
    []
  );

  const loadState = useCallback(async () => {
    if (!accessToken || !slug) return;
    try {
      const res = await fetch(`/api/arena/oga?slug=${encodeURIComponent(slug)}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAccessError(data.error || "Unable to load Oga Pass Oga.");
        setFetching(false);
        return;
      }
      applyPayload(data);
      setFetching(false);
    } catch {
      setErrorMsg("Network error loading room.");
      setFetching(false);
    }
  }, [accessToken, slug, applyPayload]);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      void loadState();
    });
    return () => window.cancelAnimationFrame(raf);
  }, [loadState]);

  const mergeMessage = useCallback((prev: OgaMessage[], incoming: OgaMessage): OgaMessage[] => {
    const byId = prev.findIndex((m) => m.id === incoming.id);
    if (byId >= 0) {
      const next = prev.slice();
      next[byId] = {
        ...incoming,
        clientKey: prev[byId].clientKey ?? prev[byId].id,
        pending: false,
      };
      return next;
    }
    if ((incoming.kind === "oga_chat" || incoming.kind === "oga_answer") && incoming.user_id) {
      const inTime = Date.parse(incoming.created_at) || Date.now();
      const echo = prev.findIndex(
        (m) =>
          m.kind === incoming.kind &&
          (m.id.startsWith("temp-") || m.id.startsWith("bc-")) &&
          m.user_id === incoming.user_id &&
          m.body === incoming.body &&
          Math.abs(inTime - (Date.parse(m.created_at) || inTime)) < 8000
      );
      if (echo >= 0) {
        const next = prev.slice();
        next[echo] = {
          ...incoming,
          clientKey: prev[echo].clientKey ?? prev[echo].id,
          pending: false,
        };
        return next;
      }
    }
    return [...prev.slice(-59), { ...incoming, clientKey: incoming.clientKey ?? incoming.id }];
  }, []);

  const markReadNow = useCallback((rid: string | null | undefined, force = false) => {
    if (!rid || !userId) return;
    recordLocalArenaRead(rid, "oga");
    const now = Date.now();
    if (!force && now - lastReadSentAtRef.current < 1500) return;
    lastReadSentAtRef.current = now;
    void supabase.rpc("arena_mark_room_read", { p_room_id: rid, p_mode: "oga" });
  }, [userId]);

  const handleBack = useCallback(async () => {
    const rid = roomIdRef.current;
    if (rid) {
      recordLocalArenaRead(rid, "oga");
      try {
        await Promise.race([
          supabase.rpc("arena_mark_room_read", { p_room_id: rid, p_mode: "oga" }),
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

  // Delta-only Realtime subscriptions: zero full-state HTTP reloads on game actions
  useEffect(() => {
    if (!room?.id || !user?.id) return;
    const roomId = room.id;
    markReadNow(roomId, true);
    const channel = supabase
      .channel(`oga:${room.id}`, { config: { presence: { key: user.id } } })
      .on("broadcast", { event: "oga_fast_chat" }, ({ payload }) => {
        const p = payload as {
          tempId?: string;
          user_id?: string;
          handle?: string;
          body?: string;
          created_at?: string;
          reply_to?: ArenaReplyRef | null;
        };
        if (!p?.body || !p.user_id || p.user_id === user.id) return;
        const bcId = `bc-${p.tempId || ++tempSeqRef.current}`;
        setMessages((prev) =>
          mergeMessage(prev, {
            id: bcId,
            clientKey: bcId,
            user_id: p.user_id!,
            handle: p.handle || "Scholar",
            body: p.body!,
            kind: "oga_chat",
            meta: p.reply_to ? { reply_to: p.reply_to } : {},
            created_at: p.created_at || new Date().toISOString(),
          })
        );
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
          const msg = payload.new as OgaMessage;
          if (!msg.kind.startsWith("oga_")) return;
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
          const updated = payload.new as OgaMessage;
          if (!updated?.id) return;
          setMessages((prev) =>
            prev.map((m) =>
              m.id === updated.id ? { ...m, meta: updated.meta ?? m.meta } : m
            )
          );
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "arena_oga_sessions",
          filter: `room_id=eq.${room.id}`,
        },
        (payload) => {
          const next = payload.new as OgaSession | undefined;
          if (!next?.room_id) return;
          setOga(next);
          const nextKey =
            next.status === "active" ? `${next.session_id}:${next.q_index}` : "";
          if (nextKey !== activeVoteKeyRef.current) {
            activeVoteKeyRef.current = nextKey;
            votesByUserRef.current = new Map();
            setVotes([0, 0, 0, 0]);
            setTotalVotes(0);
            setMyVote(null);
          }
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "arena_oga_queue",
          filter: `room_id=eq.${room.id}`,
        },
        (payload) => {
          if (payload.eventType === "DELETE") {
            const oldRow = payload.old as Partial<OgaQueueEntry> | undefined;
            if (!oldRow) return;
            setQueue((prev) =>
              prev.filter(
                (q) =>
                  (oldRow.id ? q.id !== oldRow.id : true) &&
                  (oldRow.user_id ? q.user_id !== oldRow.user_id : true)
              )
            );
            return;
          }
          const newRow = payload.new as OgaQueueEntry | undefined;
          if (!newRow?.user_id) return;
          setQueue((prev) => {
            const next = [...prev.filter((q) => q.user_id !== newRow.user_id), newRow];
            next.sort((a, b) => Date.parse(a.joined_at) - Date.parse(b.joined_at));
            return next;
          });
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "arena_oga_votes" },
        (payload) => {
          const activeKey = activeVoteKeyRef.current;
          if (!activeKey) return;
          const [activeSessId, activeQStr] = activeKey.split(":");
          const activeQ = Number(activeQStr);

          if (payload.eventType === "DELETE") {
            const oldRow = payload.old as {
              session_id?: string;
              q_index?: number;
              user_id?: string;
            };
            if (oldRow?.user_id) {
              votesByUserRef.current.delete(oldRow.user_id);
              recomputeVotesFromMap();
            }
            return;
          }
          const row = payload.new as {
            session_id?: string;
            q_index?: number;
            user_id?: string;
            choice_index?: number;
          };
          if (
            row?.user_id &&
            row.session_id === activeSessId &&
            Number(row.q_index) === activeQ &&
            typeof row.choice_index === "number"
          ) {
            votesByUserRef.current.set(row.user_id, row.choice_index);
            recomputeVotesFromMap();
          }
        }
      )
      .on("presence", { event: "sync" }, () => {
        setOnlineCount(Math.max(1, Object.keys(channel.presenceState()).length));
      })
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          await channel.track({ handle: myHandle });
        }
      });

    channelRef.current = channel;
    return () => {
      channelRef.current = null;
      void supabase.removeChannel(channel);
    };
  }, [room?.id, user?.id, myHandle, mergeMessage, recomputeVotesFromMap, markReadNow]);

  const applyOgaDelta = useCallback(
    (payload: {
      session?: OgaSession | null;
      newMessages?: OgaMessage[];
      queue?: OgaQueueEntry[];
      votes?: [number, number, number, number];
      totalVotes?: number;
      myVote?: number | null;
      serverTime?: string;
    }) => {
      if (payload.serverTime) {
        clockOffsetRef.current = Date.parse(payload.serverTime) - Date.now();
      }
      if ("session" in payload && payload.session) {
        setOga(payload.session);
        const nextKey =
          payload.session.status === "active"
            ? `${payload.session.session_id}:${payload.session.q_index}`
            : "";
        if (nextKey !== activeVoteKeyRef.current) {
          activeVoteKeyRef.current = nextKey;
          votesByUserRef.current = new Map();
        }
      }
      if (payload.queue) setQueue(payload.queue);
      if (Array.isArray(payload.newMessages) && payload.newMessages.length > 0) {
        setMessages((prev) => {
          let next = prev;
          for (const msg of payload.newMessages!) {
            next = mergeMessage(next, { ...msg, pending: false, status: "sent" });
          }
          return next;
        });
      }
      if (payload.votes) setVotes(payload.votes);
      if (typeof payload.totalVotes === "number") setTotalVotes(payload.totalVotes);
      if ("myVote" in payload) setMyVote(payload.myVote ?? null);
    },
    [mergeMessage]
  );

  // Countdown timers synced to server clock; settles expired turn via 1 Postgres RPC
  useEffect(() => {
    if (!oga || oga.status !== "active" || !oga.question_ends_at || !slug) return;
    const endMs = Date.parse(oga.question_ends_at);
    const askMs = oga.ask_ends_at ? Date.parse(oga.ask_ends_at) : 0;
    const initialRemaining = Math.max(0, endMs - (Date.now() + clockOffsetRef.current));
    const effectiveTotalMs = initialRemaining > 20_000 ? initialRemaining : 20_000;
    let settledOnce = false;

    const tick = () => {
      const now = Date.now() + clockOffsetRef.current;
      const remMs = Math.max(0, endMs - now);
      setTimerTotalMs(effectiveTotalMs);
      setMsLeft(remMs);
      setAskSecondsLeft(askMs ? Math.max(0, Math.ceil((askMs - now) / 1000)) : 0);
      if (remMs === 0 && !settledOnce) {
        settledOnce = true;
        void (async () => {
          const { data } = await supabase.rpc("arena_oga_act", {
            p_slug: slug,
            p_action: "settle_timeout",
            p_choice_index: null,
            p_text: null,
          });
          const payload = (data || {}) as {
            ok?: boolean;
            session?: OgaSession | null;
            newMessages?: OgaMessage[];
            queue?: OgaQueueEntry[];
            votes?: [number, number, number, number];
            totalVotes?: number;
            myVote?: number | null;
            serverTime?: string;
          };
          if (payload.ok) applyOgaDelta(payload);
        })();
      }
    };
    const raf = window.requestAnimationFrame(tick);
    const id = setInterval(tick, 100);
    return () => {
      window.cancelAnimationFrame(raf);
      clearInterval(id);
    };
  }, [oga, slug, applyOgaDelta]);

  useLayoutEffect(() => {
    if (fetching || hasInitialScrolledRef.current) return;
    const el = feedRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
    hasInitialScrolledRef.current = true;
    nearBottomRef.current = true;
  }, [fetching, lastMsgSig]);

  useEffect(() => {
    if (!hasInitialScrolledRef.current || !lastMsgSig) return;
    const isBotMsg = Boolean(
      lastMessage && (lastMessage.kind === "oga_bot" || lastMessage.kind === "oga_question")
    );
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
  }, [lastMsgSig, lastMessage, userId]);

  useEffect(() => {
    if (!nearBottomRef.current) return;
    const el = feedRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
    lastTopRef.current = el.scrollTop;
  }, [viewport?.height, emojiOpen, replyTarget, oga?.q_index, oga?.player_user_id, oga?.ask_ends_at]);

  useEffect(() => {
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
  }, [fetching]);

  const handleToggleMute = async () => {
    if (!room?.id || muteBusy) return;
    const nextMuted = !muted;
    setMuted(nextMuted);
    setMuteBusy(true);
    triggerHaptic("tap", haptics);
    try {
      const { data, error } = await supabase.rpc("arena_toggle_mute", {
        p_room_id: room.id,
        p_muted: nextMuted,
      });
      if (error || (data as { ok?: boolean } | null)?.ok === false) {
        setMuted(!nextMuted);
        setErrorMsg("Could not update mute setting.");
      }
    } finally {
      setMuteBusy(false);
    }
  };

  useEffect(() => {
    if (!copiedToast) return;
    const id = setTimeout(() => setCopiedToast(false), 1400);
    return () => clearTimeout(id);
  }, [copiedToast]);

  const handleReact = async (messageId: string, emoji: string) => {
    if (!userId) return;
    triggerHaptic("tap", haptics);
    setMessages((prev) =>
      prev.map((m) => {
        if (m.id !== messageId) return m;
        const currMap = m.meta?.reactions || {};
        const hadSame = Array.isArray(currMap[emoji]) && currMap[emoji].includes(userId);
        const nextMap: Record<string, string[]> = {};
        for (const [k, users] of Object.entries(currMap)) {
          if (!Array.isArray(users)) continue;
          const filtered = users.filter((u) => u !== userId);
          if (filtered.length > 0) nextMap[k] = filtered;
        }
        if (!hadSame) nextMap[emoji] = [...(nextMap[emoji] || []), userId];
        return { ...m, meta: { ...(m.meta || {}), reactions: nextMap } };
      })
    );
    const { data, error } = await supabase.rpc("arena_toggle_reaction", {
      p_message_id: messageId,
      p_emoji: emoji,
    });
    const res = (data || {}) as { ok?: boolean; reactions?: Record<string, string[]> };
    if (!error && res.ok && res.reactions) {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === messageId
            ? { ...m, meta: { ...(m.meta || {}), reactions: res.reactions } }
            : m
        )
      );
    }
  };

  const cancelPress = () => {
    if (pressTimerRef.current) {
      clearTimeout(pressTimerRef.current);
      pressTimerRef.current = null;
    }
  };

  const makePressHandlers = (msg: OgaMessage) => {
    const canAct = !msg.id.startsWith("temp-") && !msg.id.startsWith("bc-");
    if (!canAct) return {};
    return {
      onPointerDown: (e: React.PointerEvent) => {
        if (e.button === 2) return;
        cancelPress();
        gestureRef.current = {
          id: msg.id,
          x: e.clientX,
          y: e.clientY,
          locked: false,
          crossed: false,
          msg,
        };
        pressTimerRef.current = setTimeout(() => {
          setActionMsgId(msg.id);
          pressTimerRef.current = null;
          gestureRef.current = null;
        }, 400);
      },
      onPointerMove: (e: React.PointerEvent) => {
        const g = gestureRef.current;
        if (!g || g.id !== msg.id) return;
        const dx = e.clientX - g.x;
        const dy = e.clientY - g.y;
        if (Math.abs(dx) > 8 || Math.abs(dy) > 8) cancelPress();
        if (!g.locked) {
          if (dx > 10 && dx > Math.abs(dy) * 1.25) {
            g.locked = true;
          } else if (Math.abs(dy) > 12) {
            gestureRef.current = null;
            return;
          } else {
            return;
          }
        }
        const offset = Math.max(0, Math.min(56, dx * 0.72));
        if (offset >= 42 && !g.crossed) {
          g.crossed = true;
          try {
            navigator.vibrate?.(12);
          } catch {
            // ignore
          }
        }
        setSwipeState({ id: msg.id, offset });
      },
      onPointerUp: () => {
        cancelPress();
        const g = gestureRef.current;
        if (g && g.id === msg.id && g.locked && g.crossed) {
          setReplyTarget({
            id: g.msg.id,
            handle: g.msg.handle,
            body: g.msg.body.slice(0, 120),
          });
          inputRef.current?.focus();
        }
        gestureRef.current = null;
        setSwipeState(null);
      },
      onPointerCancel: () => {
        cancelPress();
        gestureRef.current = null;
        setSwipeState(null);
      },
      onContextMenu: (e: React.MouseEvent) => {
        e.preventDefault();
        cancelPress();
        gestureRef.current = null;
        setSwipeState(null);
        setActionMsgId(msg.id);
      },
    };
  };

  useEffect(() => {
    if (!errorMsg) return;
    const id = setTimeout(() => setErrorMsg(null), 3200);
    return () => clearTimeout(id);
  }, [errorMsg]);

  const sendAction = async (
    action: string,
    extra: { choiceIndex?: number; text?: string } = {}
  ) => {
    if (!user?.id || busyAction) return;
    triggerHaptic("tap", haptics);
    setBusyAction(true);
    setErrorMsg(null);
    try {
      const { data, error } = await supabase.rpc("arena_oga_act", {
        p_slug: slug,
        p_action: action,
        p_choice_index: extra.choiceIndex ?? null,
        p_text: extra.text ?? null,
      });
      if (error) {
        setErrorMsg("Network error. Please try again.");
        return;
      }
      const payload = (data || {}) as {
        ok?: boolean;
        error?: string;
        session?: OgaSession | null;
        newMessages?: OgaMessage[];
        queue?: OgaQueueEntry[];
        votes?: [number, number, number, number];
        totalVotes?: number;
        myVote?: number | null;
        serverTime?: string;
      };
      if (payload.ok === false) {
        setErrorMsg(payload.error || "Action failed.");
      } else {
        applyOgaDelta(payload);
        if (action === "vote" && typeof extra.choiceIndex === "number") {
          votesByUserRef.current.set(user.id, extra.choiceIndex);
          recomputeVotesFromMap();
        }
      }
    } catch {
      setErrorMsg("Network error.");
    } finally {
      setBusyAction(false);
    }
  };

  const handleAnswerClick = async (choiceIndex: number, retryTempId?: string) => {
    if (!user?.id || busyAction || !oga || oga.status !== "active") return;
    triggerHaptic("tap", haptics);
    const letter = LETTERS[choiceIndex];
    const optText = Array.isArray(oga.options) ? oga.options[choiceIndex] || "" : "";
    const label = optText ? `${letter}. ${optText}` : letter;
    const tempId = retryTempId || `temp-ans-${++tempSeqRef.current}`;
    const nowIso = new Date().toISOString();

    if (retryTempId) {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === retryTempId
            ? { ...m, pending: true, status: "checking", retryChoiceIndex: choiceIndex }
            : m
        )
      );
    } else {
      forceScrollRef.current = true;
      setMessages((prev) => [
        ...prev.slice(-59),
        {
          id: tempId,
          clientKey: tempId,
          user_id: user.id,
          handle: myHandle,
          body: label,
          kind: "oga_answer",
          created_at: nowIso,
          pending: true,
          status: "checking",
          retryChoiceIndex: choiceIndex,
        },
      ]);
    }

    setBusyAction(true);
    setCheckingChoice(choiceIndex);
    setErrorMsg(null);
    try {
      const { data, error } = await supabase.rpc("arena_oga_act", {
        p_slug: slug,
        p_action: "answer",
        p_choice_index: choiceIndex,
        p_text: null,
      });
      if (error) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === tempId
              ? { ...m, pending: false, status: "failed", retryChoiceIndex: choiceIndex }
              : m
          )
        );
        setErrorMsg("Network issue. Tap your answer to retry.");
        return;
      }
      const payload = (data || {}) as {
        ok?: boolean;
        error?: string;
        session?: OgaSession | null;
        newMessages?: OgaMessage[];
        queue?: OgaQueueEntry[];
        votes?: [number, number, number, number];
        totalVotes?: number;
        myVote?: number | null;
        serverTime?: string;
      };
      if (payload.ok === false) {
        setMessages((prev) => prev.filter((m) => m.id !== tempId));
        setErrorMsg(payload.error || "Action failed.");
      } else {
        applyOgaDelta(payload);
      }
    } catch {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === tempId
            ? { ...m, pending: false, status: "failed", retryChoiceIndex: choiceIndex }
            : m
        )
      );
      setErrorMsg("Network error. Tap your answer to retry.");
    } finally {
      setBusyAction(false);
      setCheckingChoice(null);
    }
  };

  const pushLocalUserCommand = (body: string) => {
    if (!user?.id) return;
    const id = `local-oga-cmd-${++tempSeqRef.current}`;
    forceScrollRef.current = true;
    setMessages((prev) => [
      ...prev.slice(-59),
      {
        id,
        clientKey: id,
        user_id: user.id,
        handle: myHandle,
        body,
        kind: "oga_chat",
        created_at: new Date().toISOString(),
        pending: false,
        status: "sent",
      },
    ]);
  };

  const pushLocalBotNote = (body: string) => {
    const id = `local-oga-bot-${++tempSeqRef.current}`;
    forceScrollRef.current = true;
    setMessages((prev) => [
      ...prev.slice(-59),
      {
        id,
        clientKey: id,
        user_id: null,
        handle: "Oga Bot",
        body,
        kind: "oga_bot",
        created_at: new Date().toISOString(),
        pending: false,
        status: "sent",
      },
    ]);
  };

  const askBotFromSlash = async (promptText: string) => {
    if (!accessToken) {
      pushLocalBotNote("*Sign in first* to ask me a question.");
      return;
    }
    setBotThinking(true);
    const lastBot = [...messages]
      .reverse()
      .find((m) => m.kind === "oga_bot" && m.user_id === null && !m.id.startsWith("local-"));
    try {
      const res = await fetch("/api/arena/bot-reply", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          slug,
          mode: "oga",
          text: promptText.slice(0, 140),
          replyTo: lastBot
            ? { id: lastBot.id, handle: lastBot.handle, body: lastBot.body }
            : null,
        }),
      });
      const aiData = (await res.json().catch(() => null)) as {
        ok?: boolean;
        message?: OgaMessage;
        error?: string;
      } | null;
      if (aiData?.ok && aiData.message) {
        setMessages((prev) =>
          mergeMessage(prev, { ...aiData.message!, pending: false, status: "sent" })
        );
      } else {
        pushLocalBotNote(aiData?.error || "Give me a second and try again!");
      }
    } catch {
      pushLocalBotNote("*Network hiccup.* Try again in a moment!");
    } finally {
      setBotThinking(false);
    }
  };

  const fetchRoomScoresForSlash = async () => {
    if (!room?.id) return [];
    const { data } = await supabase
      .from("arena_scores")
      .select("user_id, handle, points, wins")
      .eq("room_id", room.id)
      .order("points", { ascending: false })
      .order("wins", { ascending: false })
      .limit(25);
    return (data || []) as Array<{
      user_id: string;
      handle: string;
      points: number;
      wins: number;
    }>;
  };

  const sendChatMessage = async (text: string, retryTempId?: string) => {
    const cleaned = text.trim();
    if (!cleaned || !user?.id) return;
    if (!retryTempId) {
      const parsedCmd = parseSlashCommand(cleaned);
      if (parsedCmd) {
        setInput("");
        setReplyTarget(null);
        setEmojiOpen(false);
        triggerHaptic("tap", haptics);
        pushLocalUserCommand(cleaned);
        const { cmd, arg } = parsedCmd;
        if (cmd === "start" || cmd === "join") {
          void sendAction("join_queue");
          return;
        }
        if (cmd === "leave") {
          void sendAction("leave_queue");
          return;
        }
        if (cmd === "5050") {
          void sendAction("lifeline_5050");
          return;
        }
        if (cmd === "poll") {
          void sendAction("lifeline_ask");
          return;
        }
        if (cmd === "walk") {
          void sendAction("walk");
          return;
        }
        if (cmd === "help") {
          pushLocalBotNote(buildHelpText("oga"));
          return;
        }
        if (cmd === "rules") {
          pushLocalBotNote(buildRulesText("oga"));
          return;
        }
        if (cmd === "rank" || cmd === "me") {
          void fetchRoomScoresForSlash().then((rows) =>
            pushLocalBotNote(buildRankText(rows, user.id, myHandle))
          );
          return;
        }
        if (cmd === "board" || cmd === "top") {
          void fetchRoomScoresForSlash().then((rows) =>
            pushLocalBotNote(buildBoardText(rows))
          );
          return;
        }
        if (cmd === "hype") {
          pushLocalBotNote(buildHypeText(myHandle, room?.name || "this arena"));
          return;
        }
        if (cmd === "roast") {
          pushLocalBotNote(buildRoastText(myHandle, arg));
          return;
        }
        if (cmd === "challenge") {
          pushLocalBotNote(buildChallengeText(myHandle, arg));
          return;
        }
        if (cmd === "mute" || cmd === "unmute") {
          const wantMuted = cmd === "mute";
          if (muted !== wantMuted) void handleToggleMute();
          pushLocalBotNote(
            wantMuted
              ? "Notifications **muted** for this room. Type **/unmute** anytime."
              : "Notifications **back on** for this room!"
          );
          return;
        }
        if (cmd === "ask") {
          if (!arg) {
            pushLocalBotNote("Usage: **/ask** *your question here*");
            return;
          }
          void askBotFromSlash(arg);
          return;
        }
        if (cmd === "explain") {
          void askBotFromSlash("Explain the last completed question clearly in 1 to 2 sentences.");
          return;
        }
        pushLocalBotNote(`*Unknown command* **/${cmd}**. Type **/help** to see what I can do.`);
        return;
      }
    }
    triggerHaptic("tap", haptics);
    const activeReply = retryTempId ? null : replyTarget;
    if (!retryTempId) {
      setInput("");
      setReplyTarget(null);
      setEmojiOpen(false);
      inputRef.current?.focus({ preventScroll: true });
      window.requestAnimationFrame(() => {
        inputRef.current?.focus({ preventScroll: true });
      });
    }

    const tempId = retryTempId || `temp-${++tempSeqRef.current}`;
    const nowIso = new Date().toISOString();

    if (retryTempId) {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === retryTempId
            ? { ...m, pending: true, status: "checking", retryText: cleaned }
            : m
        )
      );
    } else {
      forceScrollRef.current = true;
      setMessages((prev) => [
        ...prev.slice(-59),
        {
          id: tempId,
          clientKey: tempId,
          user_id: user.id,
          handle: myHandle,
          body: cleaned,
          kind: "oga_chat",
          meta: activeReply ? { reply_to: activeReply } : {},
          created_at: nowIso,
          pending: true,
          status: "checking",
          retryText: cleaned,
        },
      ]);

      if (channelRef.current) {
        void channelRef.current.send({
          type: "broadcast",
          event: "oga_fast_chat",
          payload: {
            tempId,
            user_id: user.id,
            handle: myHandle,
            body: cleaned,
            created_at: nowIso,
            reply_to: activeReply,
          },
        });
      }
    }

    try {
      const { data, error } = await supabase.rpc("arena_oga_act", {
        p_slug: slug,
        p_action: "chat",
        p_choice_index: null,
        p_text: cleaned,
        p_reply_to: activeReply,
      });
      if (error) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === tempId
              ? { ...m, pending: false, status: "failed", retryText: cleaned }
              : m
          )
        );
        setErrorMsg("Network issue. Tap the message to retry.");
        return;
      }
      const payload = (data || {}) as {
        ok?: boolean;
        error?: string;
        message?: OgaMessage | null;
      };
      if (payload.ok === false) {
        setMessages((prev) => prev.filter((m) => m.id !== tempId));
        if (!retryTempId) setInput((cur) => cur || cleaned);
        setErrorMsg(payload.error || "Message rejected.");
        return;
      }
      if (payload.message) {
        setMessages((prev) => {
          const confirmed: OgaMessage = {
            ...payload.message!,
            pending: false,
            status: "sent",
          };
          const existingIdx = prev.findIndex((m) => m.id === confirmed.id);
          if (existingIdx >= 0) {
            const tempMsg = prev.find((m) => m.id === tempId);
            return prev
              .filter((m) => m.id !== tempId)
              .map((m) =>
                m.id === confirmed.id
                  ? {
                      ...confirmed,
                      clientKey: m.clientKey ?? tempMsg?.clientKey ?? tempId,
                    }
                  : m
              );
          }
          return prev.map((m) =>
            m.id === tempId
              ? { ...confirmed, clientKey: m.clientKey ?? tempId }
              : m
          );
        });
      }
      if (
        accessToken &&
        ((activeReply && /bot/i.test(activeReply.handle)) ||
          /(^|\s)@bot\b/i.test(cleaned))
      ) {
        setBotThinking(true);
        void fetch("/api/arena/bot-reply", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({
            slug,
            mode: "oga",
            messageId: payload.message?.id ?? null,
            text: cleaned,
            replyTo: activeReply,
          }),
        })
          .then((res) => (res.ok ? res.json() : null))
          .then((aiData: { ok?: boolean; message?: OgaMessage } | null) => {
            if (aiData?.ok && aiData.message) {
              setMessages((prev) =>
                mergeMessage(prev, { ...aiData.message!, pending: false, status: "sent" })
              );
            }
          })
          .catch(() => {})
          .finally(() => setBotThinking(false));
      }
    } catch {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === tempId
            ? { ...m, pending: false, status: "failed", retryText: cleaned }
            : m
        )
      );
      setErrorMsg("Network error. Tap the message to retry.");
    }
  };

  const handleChatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await sendChatMessage(input);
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
      { handle: "bot", label: "Oga Bot", isBot: true },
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
    pushHandle(oga?.player_handle);
    for (const q of queue) pushHandle(q.handle);
    for (const m of messages) {
      if (m.kind === "oga_chat" || m.kind === "oga_answer") pushHandle(m.handle);
    }
    return out;
  }, [messages, queue, oga?.player_handle, myHandle]);

  const mentionSuggestions = useMemo(() => {
    const match = extractMentionQuery(input);
    if (!match) return [];
    return mentionCandidates
      .filter((c) => c.handle.toLowerCase().includes(match.query))
      .slice(0, 6);
  }, [input, mentionCandidates]);

  const slashSuggestions = useMemo(
    () => filterSlashCommands(input, "oga"),
    [input]
  );

  const handlePickSlashCommand = (item: SlashCommandDef) => {
    triggerHaptic("tap", haptics);
    if (item.needsArg) {
      setInput(`/${item.cmd} `);
      inputRef.current?.focus();
      return;
    }
    void sendChatMessage(`/${item.cmd}`);
  };

  const tickSecondsLeft =
    oga?.status === "active" && msLeft != null ? Math.ceil(msLeft / 1000) : null;
  useEffect(() => {
    if (
      oga?.status !== "active" ||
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
  }, [oga?.status, tickSecondsLeft, reduceMotion, haptics]);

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
          Back to Arenas
        </button>
      </main>
    );
  }

  const isPlayer = oga?.status === "active" && oga.player_user_id === user.id;
  const queueIdx = queue.findIndex((q) => q.user_id === user.id);
  const inQueue = queueIdx >= 0;
  const eliminated = Array.isArray(oga?.eliminated_indices) ? oga.eliminated_indices : [];
  const askOpen = Boolean(oga?.status === "active" && oga.ask_ends_at && askSecondsLeft > 0);
  const secondsLeft =
    oga?.status === "active" && msLeft != null ? Math.ceil(msLeft / 1000) : null;
  const timerPct =
    oga?.status === "active" && msLeft != null
      ? Math.max(0, Math.min(100, (msLeft / Math.max(1000, timerTotalMs)) * 100))
      : 0;
  const isWarning =
    oga?.status === "active" && secondsLeft != null && secondsLeft <= 10 && secondsLeft > 5;
  const isUrgent =
    oga?.status === "active" && secondsLeft != null && secondsLeft <= 5;
  const timerPillClass =
    oga?.status !== "active" || secondsLeft == null
      ? "bg-chip text-muted-ink"
      : isUrgent
        ? `bg-danger text-white shadow-sm ${reduceMotion ? "" : "animate-pulse"}`
        : isWarning
          ? "bg-amber-500 text-[#1C1B19] shadow-xs"
          : "bg-accent text-on-accent shadow-xs";
  const timerBarClass = isUrgent ? "bg-danger" : isWarning ? "bg-amber-500" : "bg-accent";
  const activeWallpaperLabel =
    ARENA_WALLPAPERS.find((wp) => wp.id === wallpaper)?.label || "Wallpaper";

  const bubbleAnim = reduceMotion
    ? {}
    : {
        initial: { opacity: 0, y: 8, scale: 0.97 },
        animate: { opacity: 1, y: 0, scale: 1 },
        transition: { type: "spring" as const, stiffness: 420, damping: 28 },
      };

  return (
    <div
      style={viewport ? { top: viewport.offsetTop, height: viewport.height } : { top: 0, height: "100dvh" }}
      className="fixed inset-x-0 flex flex-col overflow-hidden bg-paper text-ink"
    >
      {/* Header matching mockup */}
      <header className="relative z-20 w-full shrink-0 border-b border-hairline bg-paper px-2 py-2 pt-[max(0.5rem,env(safe-area-inset-top))]">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => void handleBack()}
            aria-label="Back to Arenas"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink hover:bg-chip active:scale-95"
          >
            <HugeiconsIcon icon={ArrowLeft01Icon} size={22} />
          </button>
          <div className="min-w-0 flex-1">
            <h1 className="truncate font-display text-[16.5px] leading-tight font-extrabold">
              Oga Pass Oga
            </h1>
            <p className="truncate text-[11px] font-semibold text-muted-ink tabular-nums">
              {botThinking
                ? "Oga Bot is typing..."
                : oga?.status === "active" && oga.player_handle
                  ? `${oga.player_handle} is playing · ${onlineCount} watching`
                  : `${room?.name || "Open room"} · ${onlineCount} watching`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleToggleMute()}
            disabled={muteBusy}
            aria-label={muted ? "Unmute notifications" : "Mute notifications"}
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border active:scale-95 ${
              muted
                ? "border-danger/35 bg-danger-tint text-danger"
                : "border-hairline bg-surface-raised text-ink"
            }`}
          >
            {muted ? (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                <path d="M18.63 13A17.89 17.89 0 0 1 18 8" />
                <path d="M6.26 6.26A5.86 5.86 0 0 0 6 8c0 7-3 9-3 9h14" />
                <path d="M18 8a6 6 0 0 0-9.33-5" />
                <line x1="1" y1="1" x2="23" y2="23" />
              </svg>
            ) : (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                <path d="M13.73 21a2 2 0 0 1-3.46 0" />
              </svg>
            )}
          </button>
          <button
            type="button"
            onClick={cycleWallpaper}
            aria-label="Switch wallpaper"
            title={`Wallpaper: ${activeWallpaperLabel} (tap to switch)`}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-hairline bg-surface-raised text-ink active:scale-95"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="18" height="18" rx="4" />
              <circle cx="8.5" cy="8.5" r="1.5" />
              <path d="m21 15-5-5L5 21" />
            </svg>
          </button>
        </div>
      </header>

      {/* Conspicuous status & countdown bar under header */}
      <div className="w-full shrink-0 border-b border-hairline bg-surface">
        <div className="flex items-center justify-between gap-2 px-3.5 py-2 text-xs font-extrabold tabular-nums">
          <span className="truncate text-ink">
            {oga?.status === "active"
              ? `Q${oga.q_index} of 20 · ${oga.points} pts`
              : "Waiting for next player"}
          </span>
          <span className="shrink-0 text-muted-ink">
            {oga?.status === "active" ? `Safe: ${oga.safe_points}` : `${queue.length} in queue`}
          </span>
          <span
            aria-label={secondsLeft != null ? `${secondsLeft} seconds remaining` : "Timer idle"}
            className={`inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1 text-sm leading-none font-extrabold tabular-nums transition-colors ${timerPillClass}`}
          >
            <HugeiconsIcon icon={Timer01Icon} size={15} />
            <span>{secondsLeft != null ? `${secondsLeft}s` : "--"}</span>
          </span>
        </div>
        {oga?.status === "active" && (
          <div className="px-3.5 pb-2">
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-chip">
              <div
                className={`h-full rounded-full transition-[width] duration-100 ease-linear ${timerBarClass}`}
                style={{ width: `${timerPct}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* WhatsApp doodle chat canvas */}
      <div data-wallpaper={wallpaper} className="arena-whatsapp-bg relative min-h-0 w-full flex-1">
        <div
          ref={feedRef}
          onScroll={(e) => {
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
          <ol ref={listRef} className="flex flex-col gap-1.5 pb-2">
            {messages.length === 0 && (
              <li className="py-10 text-center text-xs font-semibold text-muted-ink">
                No messages yet. Step up to start Oga Pass Oga!
              </li>
            )}

            {messages.map((msg, idx) => {
              const prev = idx > 0 ? messages[idx - 1] : null;
              const currDay = dayKey(msg.created_at);
              const prevDay = prev ? dayKey(prev.created_at) : "";
              const showDayStamp = Boolean(currDay && currDay !== prevDay);
              const isMine = msg.user_id === user.id;
              const isAnswer = msg.kind === "oga_answer";
              const isQuestion = msg.kind === "oga_question";
              const isBot = msg.kind === "oga_bot" || isQuestion;
              const time = formatClock(msg.created_at);
              const msgKey = msg.clientKey ?? msg.id;
              const isExisting = initialMessageIds.has(msg.id) || (msg.clientKey ? initialMessageIds.has(msg.clientKey) : false);
              const anim = reduceMotion || isExisting ? { initial: false as const } : bubbleAnim;
              const reactions = msg.meta?.reactions
                ? Object.entries(msg.meta.reactions).filter(([, us]) => Array.isArray(us) && us.length > 0)
                : [];
              const canReact = !msg.id.startsWith("temp-") && !msg.id.startsWith("bc-");
              const isSwiping = swipeState?.id === msg.id;
              const swipeOffset = isSwiping ? swipeState.offset : 0;
              const swipeStyle = isSwiping ? { transform: `translateX(${swipeOffset}px)` } : undefined;
              const swipeTransition = isSwiping ? "" : "transition-transform duration-200 ease-out";
              const swipeArrow = swipeOffset >= 6 ? (
                <span
                  aria-hidden="true"
                  style={{
                    opacity: Math.min(1, swipeOffset / 42),
                    transform: `translateY(-50%) scale(${0.65 + Math.min(1, swipeOffset / 42) * 0.35})`,
                  }}
                  className={`pointer-events-none absolute top-1/2 left-1 z-0 flex h-7 w-7 items-center justify-center rounded-full shadow-xs ${
                    swipeOffset >= 42 ? "bg-accent text-on-accent" : "bg-surface-raised text-muted-ink"
                  }`}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="9 17 4 12 9 7" />
                    <path d="M20 18v-2a4 4 0 0 0-4-4H4" />
                  </svg>
                </span>
              ) : null;
              const reactionPad = reactions.length > 0 ? "mb-2.5" : "";

              const dateStampEl = showDayStamp ? (
                <div className="my-2 flex w-full justify-center">
                  <span className="rounded-full border border-hairline bg-surface-raised/95 px-3 py-0.5 text-[10.5px] font-bold text-muted-ink shadow-xs">
                    {formatDayStamp(msg.created_at)}
                  </span>
                </div>
              ) : null;

              const actionBar = actionMsgId === msg.id ? (
                <div
                  onPointerDown={(e) => e.stopPropagation()}
                  className={`absolute -top-12 z-30 flex items-center gap-0.5 rounded-full border border-hairline bg-surface-raised px-1.5 py-1 shadow-lg ${
                    isMine ? "right-0" : "left-[32px]"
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
                  <button
                    type="button"
                    onClick={async () => {
                      const ok = await copyOgaText(msg.body);
                      setActionMsgId(null);
                      if (ok) {
                        triggerHaptic("tap", haptics);
                        setCopiedToast(true);
                      }
                    }}
                    className="ml-0.5 inline-flex items-center gap-1 rounded-full bg-chip px-2.5 py-1 text-[11px] font-extrabold text-ink hover:bg-accent-tint"
                  >
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                    </svg>
                    <span>Copy</span>
                  </button>
                </div>
              ) : null;

              const reactionRow = reactions.length > 0 ? (
                <div className={`relative z-10 -mt-2.5 flex flex-wrap gap-1 ${isMine ? "justify-end pr-2" : "justify-start pl-[40px]"}`}>
                  {reactions.map(([em, us]) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => canReact && void handleReact(msg.id, em)}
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
              ) : null;

              if (isMine) {
                const isFailed = msg.status === "failed";
                const isChecking = msg.status === "checking" || Boolean(msg.pending);
                const mySingleEmoji =
                  !isFailed && !isAnswer && !msg.meta?.reply_to && isSingleEmoji(msg.body);
                return (
                  <motion.li key={msgKey} data-msg-id={msg.id} {...anim} className={`relative ${reactionPad}`}>
                    {dateStampEl}
                    <div
                      className={`flex flex-col items-end -mx-3 px-3 py-0.5 transition-colors duration-300 ${
                        highlightId === msg.id ? "bg-accent/25" : "bg-transparent"
                      }`}
                    >
                    {actionBar}
                    {swipeArrow}
                    <div
                      {...makePressHandlers(msg)}
                      style={swipeStyle}
                      className={`relative z-10 flex w-full touch-pan-y justify-end ${swipeTransition}`}
                    >
                      {mySingleEmoji ? (
                        <div className="flex flex-col items-end rounded-[16px] px-1 py-0.5 select-none">
                          <AnimatedEmoji emoji={msg.body.trim()} size={58} animateOnceMs={3600} replayOnTap />
                          <span className="mt-0.5 inline-flex items-center gap-1 rounded-full bg-surface-raised/85 px-1.5 py-0.5 text-[10px] leading-none font-semibold text-muted-ink shadow-xs tabular-nums">
                            <span>{time}</span>
                            <span
                              aria-label={isChecking ? "Sending" : "Sent"}
                              className={isChecking ? "opacity-70" : "tracking-[-0.18em]"}
                            >
                              {isChecking ? "✓" : "✓✓"}
                            </span>
                          </span>
                        </div>
                      ) : (
                        <div
                          className={`arena-chem max-w-[80%] rounded-[12px] rounded-tr-[2px] px-2.5 py-1.5 shadow-xs select-none ${
                            isFailed
                              ? "border border-danger/50 bg-danger-tint text-danger"
                              : "arena-bubble-out"
                          }`}
                        >
                          {msg.meta?.reply_to && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                jumpToMessage(msg.meta!.reply_to!.id);
                              }}
                              className="mb-1 block w-full rounded-lg border-l-[3px] border-white/80 bg-black/15 px-2 py-1 text-left transition-opacity active:opacity-75"
                            >
                              <p className="text-[10.5px] font-extrabold text-white/95">{msg.meta.reply_to.handle}</p>
                              <p className="line-clamp-2 text-[11px] text-white/80">{msg.meta.reply_to.body}</p>
                            </button>
                          )}
                          <p className={`text-[14px] leading-snug break-words ${isAnswer ? "font-extrabold" : "font-medium"}`}>
                            {isAnswer ? <ChemText text={msg.body} /> : renderMentionText(msg.body, !isFailed)}
                            <span className="ml-2 inline-flex items-center gap-1 align-bottom text-[10px] font-medium opacity-85 tabular-nums">
                              <span>{time}</span>
                              {!isFailed && (
                                <span
                                  aria-label={isChecking ? "Sending" : "Sent"}
                                  className={isChecking ? "opacity-70" : "tracking-[-0.18em]"}
                                >
                                  {isChecking ? "✓" : "✓✓"}
                                </span>
                              )}
                            </span>
                          </p>
                        </div>
                      )}
                    </div>
                    {reactionRow}
                    {isFailed && (
                      <button
                        type="button"
                        onClick={() => {
                          if (isAnswer && typeof msg.retryChoiceIndex === "number") {
                            void handleAnswerClick(msg.retryChoiceIndex, msg.id);
                          } else if (msg.retryText) {
                            void sendChatMessage(msg.retryText, msg.id);
                          }
                        }}
                        className="mt-0.5 rounded-full bg-danger-tint px-2 py-0.5 text-[10px] font-extrabold text-danger hover:underline"
                      >
                        Not sent · Tap to retry
                      </button>
                    )}
                    </div>
                  </motion.li>
                );
              }

              if (isQuestion) {
                const opts = Array.isArray(msg.meta?.options) ? msg.meta.options : [];
                const isLatestQ = oga?.status === "active" && msg.meta?.q_index === oga.q_index;
                return (
                  <motion.li key={msgKey} data-msg-id={msg.id} {...anim} className={`relative ${reactionPad}`}>
                    {dateStampEl}
                    <div
                      className={`-mx-3 px-3 py-0.5 transition-colors duration-300 ${
                        highlightId === msg.id ? "bg-accent/25" : "bg-transparent"
                      }`}
                    >
                    {actionBar}
                    {swipeArrow}
                    <div {...makePressHandlers(msg)} style={swipeStyle} className={`relative z-10 flex touch-pan-y items-start gap-1.5 ${swipeTransition}`}>
                      <span aria-hidden="true" className="mt-0.5 flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full border border-accent/40 bg-card-strong text-[11px] font-extrabold text-white shadow-xs">
                        O
                      </span>
                      <div className="wa-bubble-in arena-chem max-w-[84%] rounded-[12px] border border-hairline bg-surface-raised px-3.5 py-2.5 text-ink shadow-xs select-none sm:max-w-[68%]">
                        <p className="arena-accent-ink mb-0.5 text-[11.5px] font-extrabold">
                          Oga Bot
                        </p>
                        {msg.meta?.image_url && (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={msg.meta.image_url}
                            alt="Question diagram"
                            className="mb-2 max-h-48 w-full rounded-[10px] border border-hairline object-contain bg-paper"
                          />
                        )}
                        <p className="text-[15px] leading-snug font-extrabold">
                          <ChemText text={msg.body} />
                        </p>
                        {opts.length > 0 && (
                          <div className="mt-2 space-y-1 text-[13.5px] font-semibold">
                            {opts.map((opt, idx2) => {
                              const gone = isLatestQ && eliminated.includes(idx2);
                              return (
                                <p
                                  key={`${msg.id}-o-${idx2}`}
                                  className={gone ? "line-through opacity-35" : ""}
                                >
                                  <span className="mr-1.5 font-display font-extrabold text-muted-ink">
                                    {LETTERS[idx2]}.
                                  </span>
                                  <ChemText text={opt} />
                                </p>
                              );
                            })}
                          </div>
                        )}
                        <div className="mt-1 flex justify-end text-[10px] text-muted-ink tabular-nums">
                          {time}
                        </div>
                      </div>
                    </div>
                    {reactionRow}
                    </div>
                  </motion.li>
                );
              }

              if (isBot) {
                return (
                  <motion.li key={msgKey} data-msg-id={msg.id} {...anim} className={`relative ${reactionPad}`}>
                    {dateStampEl}
                    <div
                      className={`-mx-3 px-3 py-0.5 transition-colors duration-300 ${
                        highlightId === msg.id ? "bg-accent/25" : "bg-transparent"
                      }`}
                    >
                    {actionBar}
                    {swipeArrow}
                    <div {...makePressHandlers(msg)} style={swipeStyle} className={`relative z-10 flex touch-pan-y items-start gap-1.5 ${swipeTransition}`}>
                      <span aria-hidden="true" className="mt-0.5 flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full border border-accent/40 bg-card-strong text-[11px] font-extrabold text-white shadow-xs">
                        O
                      </span>
                      <div className="wa-bubble-in arena-chem max-w-[82%] rounded-[12px] border border-hairline bg-surface-raised px-3 py-2 text-ink shadow-xs select-none sm:max-w-[68%]">
                        <p className="arena-accent-ink mb-0.5 text-[11.5px] font-extrabold">
                          Oga Bot
                        </p>
                        {msg.meta?.reply_to && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              jumpToMessage(msg.meta!.reply_to!.id);
                            }}
                            className="mb-1 block w-full rounded-lg border-l-[3px] border-accent bg-chip/70 px-2 py-1 text-left transition-opacity active:opacity-75"
                          >
                            <p className="arena-accent-ink text-[10.5px] font-extrabold">{msg.meta.reply_to.handle}</p>
                            <p className="line-clamp-2 text-[11px] text-muted-ink">{msg.meta.reply_to.body}</p>
                          </button>
                        )}
                        <p className="text-[13.5px] leading-snug font-normal">
                          {msg.body.includes("$") ? (
                            <ChemText text={msg.body} />
                          ) : (
                            renderBotText(msg.body)
                          )}
                        </p>
                        <div className="mt-0.5 flex justify-end text-[10px] text-muted-ink tabular-nums">
                          {time}
                        </div>
                      </div>
                    </div>
                    {reactionRow}
                    </div>
                  </motion.li>
                );
              }

              const otherSingleEmoji =
                !isAnswer && !msg.meta?.reply_to && isSingleEmoji(msg.body);
              return (
                <motion.li key={msgKey} data-msg-id={msg.id} {...anim} className={`relative ${reactionPad}`}>
                  {dateStampEl}
                  <div
                    className={`-mx-3 px-3 py-0.5 transition-colors duration-300 ${
                      highlightId === msg.id ? "bg-accent/25" : "bg-transparent"
                    }`}
                  >
                  {actionBar}
                  {swipeArrow}
                  <div {...makePressHandlers(msg)} style={swipeStyle} className={`relative z-10 flex touch-pan-y items-start gap-1.5 ${swipeTransition}`}>
                    <span
                      aria-hidden="true"
                      className={`mt-0.5 flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full text-[11px] font-extrabold text-white shadow-xs ${avatarBg(msg.handle)}`}
                    >
                      {handleInitial(msg.handle)}
                    </span>
                    {otherSingleEmoji ? (
                      <div className="flex flex-col items-start rounded-[16px] px-1 py-0.5 select-none">
                        <p className={`mb-0.5 rounded-full bg-surface-raised/85 px-2 py-0.5 text-[11px] font-extrabold shadow-xs ${senderColor(msg.handle)}`}>
                          {msg.handle}
                        </p>
                        <AnimatedEmoji emoji={msg.body.trim()} size={58} animateOnceMs={3600} replayOnTap />
                        <span className="mt-0.5 rounded-full bg-surface-raised/85 px-1.5 py-0.5 text-[10px] leading-none font-semibold text-muted-ink shadow-xs tabular-nums">
                          {time}
                        </span>
                      </div>
                    ) : (
                      <div className="wa-bubble-in arena-chem max-w-[78%] rounded-[12px] border border-hairline bg-surface-raised px-2.5 py-1.5 text-ink shadow-xs select-none sm:max-w-[62%]">
                        <p className={`mb-0.5 text-[11.5px] font-extrabold ${senderColor(msg.handle)}`}>
                          {msg.handle}
                        </p>
                        {msg.meta?.reply_to && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              jumpToMessage(msg.meta!.reply_to!.id);
                            }}
                            className="mb-1 block w-full rounded-lg border-l-[3px] border-accent bg-chip/70 px-2 py-1 text-left transition-opacity active:opacity-75"
                          >
                            <p className="arena-accent-ink text-[10.5px] font-extrabold">{msg.meta.reply_to.handle}</p>
                            <p className="line-clamp-2 text-[11px] text-muted-ink">{msg.meta.reply_to.body}</p>
                          </button>
                        )}
                        <p className={`text-[14px] leading-snug break-words ${isAnswer ? "font-extrabold" : "font-medium"}`}>
                          {isAnswer ? <ChemText text={msg.body} /> : renderMentionText(msg.body, false)}
                          <span className="ml-2 inline-block align-bottom text-[10px] font-medium text-muted-ink tabular-nums">
                            {time}
                          </span>
                        </p>
                      </div>
                    )}
                  </div>
                  {reactionRow}
                  </div>
                </motion.li>
              );
            })}

            {/* Live Ask the Room Poll */}
            {oga?.status === "active" && (askOpen || totalVotes > 0) && (
              <li className="flex justify-start">
                <div className="wa-bubble-in w-full max-w-[86%] rounded-[12px] border border-accent/35 bg-surface-raised px-3 py-2.5 text-ink shadow-xs sm:max-w-[70%]">
                  <div className="mb-1.5 flex items-center justify-between text-[11px] font-extrabold">
                    <span className="arena-accent-ink">Room Poll</span>
                    <span className="text-muted-ink tabular-nums">
                      {askOpen ? `${askSecondsLeft}s left · ` : ""}
                      {totalVotes} {totalVotes === 1 ? "vote" : "votes"}
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    {LETTERS.map((letter, idx) => {
                      const pct = totalVotes > 0 ? Math.round((votes[idx] / totalVotes) * 100) : 0;
                      if (eliminated.includes(idx)) return null;
                      return (
                        <div key={letter} className="flex items-center gap-2 text-xs font-bold">
                          <span className="w-4 font-display font-extrabold">{letter}</span>
                          <div className="h-2 flex-1 overflow-hidden rounded-full bg-chip">
                            <div
                              className="h-full rounded-full bg-accent transition-[width] duration-300"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="w-8 text-right tabular-nums text-muted-ink">{pct}%</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </li>
            )}
          </ol>
        </div>
        {copiedToast && (
          <div className="pointer-events-none absolute top-3 left-1/2 z-40 -translate-x-1/2 rounded-full bg-ink px-3.5 py-1 text-[11px] font-extrabold text-paper shadow-md">
            Copied
          </div>
        )}
        {hasUnread && (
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

      {/* Bottom Controls */}
      <footer className="w-full shrink-0 border-t border-hairline bg-paper px-3 pt-2.5 pb-[max(0.6rem,env(safe-area-inset-bottom))] space-y-2">
        {errorMsg && (
          <p role="alert" className="rounded-xl bg-danger-tint px-3 py-1.5 text-xs font-bold text-danger">
            {errorMsg}
          </p>
        )}

        {/* Active Player Controls: Large A/B/C/D + 50:50 / Ask / Walk */}
        {isPlayer && oga && (
          <>
            <div className="grid grid-cols-4 gap-2">
              {LETTERS.map((letter, idx) => {
                const isPickedChecking = checkingChoice === idx;
                const disabled = busyAction || eliminated.includes(idx);
                return (
                  <button
                    key={letter}
                    type="button"
                    disabled={disabled}
                    onClick={() => void handleAnswerClick(idx)}
                    className={`flex h-12 items-center justify-center rounded-[12px] border font-display text-lg font-extrabold transition-transform active:scale-95 disabled:opacity-40 ${
                      isPickedChecking
                        ? "border-accent bg-accent text-on-accent"
                        : "border-hairline bg-surface-raised text-ink"
                    }`}
                  >
                    {letter}
                  </button>
                );
              })}
            </div>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                disabled={busyAction || oga.lifeline_5050_used}
                onClick={() => void sendAction("lifeline_5050")}
                className="flex h-10 items-center justify-center rounded-[12px] border border-hairline bg-surface-raised text-xs font-extrabold text-ink active:scale-95 disabled:opacity-35"
              >
                50:50
              </button>
              <button
                type="button"
                disabled={busyAction || oga.lifeline_ask_used}
                onClick={() => void sendAction("lifeline_ask")}
                className="flex h-10 items-center justify-center rounded-[12px] border border-hairline bg-surface-raised text-xs font-extrabold text-ink active:scale-95 disabled:opacity-35"
              >
                Ask
              </button>
              <button
                type="button"
                disabled={busyAction}
                onClick={() => void sendAction("walk")}
                className="flex h-10 items-center justify-center rounded-[12px] border border-hairline bg-surface-raised text-xs font-extrabold text-ink active:scale-95 disabled:opacity-35"
              >
                Walk
              </button>
            </div>
          </>
        )}

        {/* Watcher Vote Controls (only during Ask the Room) */}
        {!isPlayer && askOpen && (
          <div className="grid grid-cols-4 gap-2">
            {LETTERS.map((letter, idx) => {
              const gone = eliminated.includes(idx);
              const picked = myVote === idx;
              return (
                <button
                  key={letter}
                  type="button"
                  disabled={busyAction || gone}
                  onClick={() => void sendAction("vote", { choiceIndex: idx })}
                  className={`flex h-10 items-center justify-center rounded-[12px] border font-display text-xs font-extrabold active:scale-95 disabled:opacity-30 ${
                    picked
                      ? "border-accent bg-accent text-on-accent"
                      : "border-hairline bg-surface-raised text-ink"
                  }`}
                >
                  Vote {letter}
                </button>
              );
            })}
          </div>
        )}

        {/* Watcher Queue Button */}
        {!isPlayer && (
          <button
            type="button"
            disabled={busyAction}
            onClick={() => void sendAction(inQueue ? "leave_queue" : "join_queue")}
            className={`flex min-h-[56px] w-full items-center justify-center rounded-full text-sm font-extrabold shadow-sm active:scale-[0.99] disabled:opacity-50 ${
              inQueue
                ? "border border-hairline bg-surface-raised text-ink"
                : "accent-transition bg-accent text-on-accent"
            }`}
          >
            {inQueue
              ? `In queue (#${queueIdx + 1}) · Leave`
              : oga?.status === "active"
                ? `Join queue (${queue.length} waiting)`
                : "Play Oga Pass Oga now"}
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

        {replyTarget && (
          <div className="flex items-center gap-2 rounded-xl border-l-[3px] border-accent bg-surface-raised px-2.5 py-1.5">
            <div className="min-w-0 flex-1">
              <p className="arena-accent-ink truncate text-[10.5px] font-extrabold">
                Replying to {replyTarget.handle}
              </p>
              <p className="truncate text-[11.5px] text-muted-ink">{replyTarget.body}</p>
            </div>
            <button
              type="button"
              onClick={() => setReplyTarget(null)}
              aria-label="Cancel reply"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-bold text-muted-ink hover:bg-chip hover:text-ink"
            >
              ×
            </button>
          </div>
        )}

        {/* Chat composer */}
        <form onSubmit={handleChatSubmit} className="flex items-center gap-1.5">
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
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border active:scale-95 ${
              emojiOpen
                ? "border-accent bg-accent-tint text-ink"
                : "border-hairline bg-surface-raised text-muted-ink hover:text-ink"
            }`}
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
            aria-label="Yarn something"
            placeholder="Yarn something..."
            maxLength={140}
            autoComplete="off"
            enterKeyHint="send"
            className="min-h-11 min-w-0 flex-1 rounded-full border border-hairline bg-surface-raised px-4 text-base font-medium text-ink placeholder:text-[13px] placeholder:text-muted-ink focus:border-accent focus:outline-none sm:text-sm"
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
