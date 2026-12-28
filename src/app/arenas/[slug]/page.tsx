"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useReducedMotion } from "framer-motion";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowLeft01Icon,
  Loading03Icon,
  SentIcon,
} from "@hugeicons/core-free-icons";
import { useAuth } from "@/components/AuthProvider";
import { supabase } from "@/lib/supabase";
import { triggerHaptic } from "@/lib/haptics";
import { recordLocalArenaRead } from "@/lib/arenaReadState";
import { ChatFeed } from "@/components/arenas/ChatFeed";
import { EmojiPickerSheet } from "@/components/arenas/EmojiPickerSheet";
import {
  applyMention,
  extractMentionQuery,
  MentionSuggestionsBar,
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
import { HandleSheet } from "@/components/arenas/HandleSheet";
import { Leaderboard } from "@/components/arenas/Leaderboard";
import { TypingBar } from "@/components/arenas/TypingBar";
import { useVisualViewport } from "@/components/arenas/useVisualViewport";
import {
  ARENA_WALLPAPERS,
  WALLPAPER_STORAGE_KEY,
  type ArenaMessage,
  type ArenaReplyRef,
  type ArenaRoom,
  type ArenaRound,
  type ArenaScore,
  type ArenaStanding,
  type ArenaWallpaper,
} from "@/components/arenas/types";

function readStoredWallpaper(): ArenaWallpaper {
  if (typeof window === "undefined") return "doodle";
  try {
    const val = localStorage.getItem(WALLPAPER_STORAGE_KEY);
    if (ARENA_WALLPAPERS.some((w) => w.id === val)) return val as ArenaWallpaper;
  } catch {
    // ignore storage errors
  }
  return "doodle";
}

export default function ArenaRoomPage() {
  const params = useParams<{ slug: string }>();
  const slug = String(params?.slug || "");
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const { user, session, profile, loading, refreshProfile } = useAuth();
  const userId = user?.id ?? null;

  const [room, setRoom] = useState<ArenaRoom | null>(null);
  const [round, setRound] = useState<ArenaRound | null>(null);
  const [messages, setMessages] = useState<ArenaMessage[]>([]);
  const [initialMessageIds, setInitialMessageIds] = useState<Set<string>>(
    () => new Set()
  );
  const [scores, setScores] = useState<ArenaScore[]>([]);
  const [fetching, setFetching] = useState(true);
  const [view, setView] = useState<"chat" | "board">("chat");
  const [onlineCount, setOnlineCount] = useState(1);

  const [input, setInput] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [msLeft, setMsLeft] = useState<{ roundId: string; ms: number } | null>(null);
  const [me, setMe] = useState<ArenaStanding | null>(null);
  const [roundNumber, setRoundNumber] = useState<number | null>(null);
  const [hasUnread, setHasUnread] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [muted, setMuted] = useState(false);
  const [muteBusy, setMuteBusy] = useState(false);
  const [startingRound, setStartingRound] = useState(false);
  const [wallpaper, setWallpaper] = useState<ArenaWallpaper>("doodle");
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [reactTargetMsgId, setReactTargetMsgId] = useState<string | null>(null);
  const [replyTarget, setReplyTarget] = useState<ArenaReplyRef | null>(null);
  const [copiedToast, setCopiedToast] = useState(false);
  const [botThinking, setBotThinking] = useState(false);

  const viewport = useVisualViewport();
  const [typingHandles, setTypingHandles] = useState<string[]>([]);

  const feedRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const atBottomRef = useRef(true);
  const forceScrollRef = useRef(false);
  const hasInitialScrolledRef = useRef(false);
  const initialCapturedRef = useRef(false);
  const lastTopRef = useRef(0);
  const roomIdRef = useRef<string | null>(null);
  const lastReadSentAtRef = useRef(0);
  const lastTickSecRef = useRef<number | null>(null);
  const clockOffsetRef = useRef(0);
  const requestRef = useRef(0);
  const tempSeqRef = useRef(0);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const isTypingRef = useRef(false);
  const lastTypingBroadcastRef = useRef(0);
  const typingMapRef = useRef<Map<string, { handle: string; expiresAt: number }>>(
    new Map()
  );
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const haptics = Boolean(profile?.haptics_enabled);
  const myHandle = profile?.username
    ? `@${profile.username}`
    : profile?.preferred_name || "Scholar";

  const syncTypingHandles = useCallback(() => {
    const now = Date.now();
    const active: string[] = [];
    for (const [uid, entry] of typingMapRef.current.entries()) {
      if (entry.expiresAt <= now) {
        typingMapRef.current.delete(uid);
      } else {
        active.push(entry.handle);
      }
    }
    setTypingHandles((prev) => {
      if (
        prev.length === active.length &&
        prev.every((val, idx) => val === active[idx])
      ) {
        return prev;
      }
      return active;
    });
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => {
      setWallpaper(readStoredWallpaper());
    }, 0);
    return () => window.clearTimeout(t);
  }, []);

  const cycleWallpaper = () => {
    const idx = ARENA_WALLPAPERS.findIndex((wp) => wp.id === wallpaper);
    const next = ARENA_WALLPAPERS[(idx + 1) % ARENA_WALLPAPERS.length].id;
    setWallpaper(next);
    triggerHaptic("tap", haptics);
    try {
      localStorage.setItem(WALLPAPER_STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
  };

  const setTypingState = useCallback(
    (active: boolean) => {
      if (!userId) return;
      const now = Date.now();
      if (!active) {
        if (!isTypingRef.current) return;
        isTypingRef.current = false;
        lastTypingBroadcastRef.current = 0;
        if (channelRef.current) {
          void channelRef.current.send({
            type: "broadcast",
            event: "typing",
            payload: { user_id: userId, handle: myHandle, isTyping: false },
          });
        }
        return;
      }

      isTypingRef.current = true;
      if (now - lastTypingBroadcastRef.current < 1200) return;
      lastTypingBroadcastRef.current = now;
      if (channelRef.current) {
        void channelRef.current.send({
          type: "broadcast",
          event: "typing",
          payload: { user_id: userId, handle: myHandle, isTyping: true },
        });
      }
    },
    [myHandle, userId]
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
    }, 2000);
  };

  const clearTyping = useCallback(() => {
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = null;
    }
    setTypingState(false);
  }, [setTypingState]);

  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === "hidden") clearTyping();
    };
    const onPageHide = () => clearTyping();
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", onPageHide);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", onPageHide);
    };
  }, [clearTyping]);

  useEffect(() => {
    if (typingHandles.length === 0) return;
    const id = setInterval(syncTypingHandles, 500);
    return () => clearInterval(id);
  }, [typingHandles.length, syncTypingHandles]);

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/");
    }
  }, [loading, user, router]);

  const accessToken = session?.access_token ?? null;

  const loadRoom = useCallback(async () => {
    if (!accessToken || !slug) return;
    const request = ++requestRef.current;
    try {
      const res = await fetch(
        `/api/arena/room?slug=${encodeURIComponent(slug)}`,
        {
          headers: { Authorization: `Bearer ${accessToken}` },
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
        muted?: boolean;
        roundNumber?: number | null;
        serverTime?: string;
      };
      if (request !== requestRef.current) return;
      if (data.serverTime) {
        clockOffsetRef.current = Date.parse(data.serverTime) - Date.now();
      }
      setMe(data.me ?? null);
      setMuted(Boolean(data.muted));
      setRoundNumber(data.roundNumber ?? null);
      setRoom(data.room);
      setRound(data.round);
      const serverMessages = data.messages || [];
      if (!initialCapturedRef.current) {
        initialCapturedRef.current = true;
        const idSet = new Set<string>();
        for (const m of serverMessages) {
          idSet.add(m.id);
          if (m.clientKey) idSet.add(m.clientKey);
        }
        setInitialMessageIds(idSet);
      }
      setMessages((prev) => {
        const matchedPrevKeys = new Set<string>();
        const reconciled = serverMessages.map((srv) => {
          const byId = prev.find((p) => p.id === srv.id);
          if (byId) {
            matchedPrevKeys.add(byId.id);
            return { ...srv, clientKey: byId.clientKey ?? byId.id, pending: false };
          }
          if (srv.kind === "chat" && srv.user_id) {
            const srvTime = Date.parse(srv.created_at) || 0;
            const echo = prev.find(
              (p) =>
                !matchedPrevKeys.has(p.id) &&
                p.kind === "chat" &&
                (p.id.startsWith("temp-") || p.id.startsWith("bc-")) &&
                p.user_id === srv.user_id &&
                p.body === srv.body &&
                Math.abs(srvTime - (Date.parse(p.created_at) || srvTime)) < 8000
            );
            if (echo) {
              matchedPrevKeys.add(echo.id);
              return { ...srv, clientKey: echo.clientKey ?? echo.id, pending: false };
            }
          }
          return { ...srv, clientKey: srv.clientKey ?? srv.id, pending: false };
        });
        const stillPending = prev.filter(
          (p) =>
            p.pending &&
            p.id.startsWith("temp-") &&
            p.kind === "chat" &&
            !matchedPrevKeys.has(p.id)
        );
        return [...reconciled, ...stillPending];
      });
      setScores(data.scores || []);
      setFetching(false);
    } catch {
      setErrorMsg("Network error loading room.");
      setFetching(false);
    }
  }, [accessToken, slug]);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      void loadRoom();
    });
    return () => window.cancelAnimationFrame(raf);
  }, [loadRoom]);

  const mergeMessage = useCallback(
    (prev: ArenaMessage[], incoming: ArenaMessage): ArenaMessage[] => {
      const byIdIdx = prev.findIndex((m) => m.id === incoming.id);
      if (byIdIdx >= 0) {
        const next = prev.slice();
        next[byIdIdx] = {
          ...incoming,
          clientKey: prev[byIdIdx].clientKey ?? prev[byIdIdx].id,
          pending: false,
        };
        return next;
      }

      if (incoming.kind === "chat" && incoming.user_id) {
        const inTime = Date.parse(incoming.created_at) || 0;
        const echoIdx = prev.findIndex((m) => {
          if (m.kind !== "chat") return false;
          if (!m.id.startsWith("temp-") && !m.id.startsWith("bc-")) return false;
          if (m.user_id !== incoming.user_id || m.body !== incoming.body) return false;
          const mTime = Date.parse(m.created_at) || inTime;
          return Math.abs(inTime - mTime) < 8000;
        });
        if (echoIdx >= 0) {
          const next = prev.slice();
          next[echoIdx] = {
            ...incoming,
            clientKey: prev[echoIdx].clientKey ?? prev[echoIdx].id,
            pending: false,
          };
          return next;
        }
      }

      return [
        ...prev.slice(-59),
        { ...incoming, clientKey: incoming.clientKey ?? incoming.id },
      ];
    },
    []
  );

  const markReadNow = useCallback((rid: string | null | undefined, force = false) => {
    if (!rid || !userId) return;
    recordLocalArenaRead(rid, "race");
    const now = Date.now();
    if (!force && now - lastReadSentAtRef.current < 1500) return;
    lastReadSentAtRef.current = now;
    void supabase.rpc("arena_mark_room_read", { p_room_id: rid, p_mode: "race" });
  }, [userId]);

  const handleBack = useCallback(async () => {
    const rid = roomIdRef.current;
    if (rid) {
      recordLocalArenaRead(rid, "race");
      try {
        await Promise.race([
          supabase.rpc("arena_mark_room_read", { p_room_id: rid, p_mode: "race" }),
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

  // Realtime: broadcast, INSERT, UPDATE (reactions), scores, and presence
  useEffect(() => {
    if (!room?.id || !userId) return;
    const roomId = room.id;
    markReadNow(roomId, true);

    const channel = supabase
      .channel(`arena:${room.id}`, {
        config: { presence: { key: userId } },
      })
      .on("broadcast", { event: "typing" }, ({ payload }) => {
        const evt = payload as {
          user_id?: string;
          handle?: string;
          isTyping?: boolean;
        };
        if (!evt?.user_id || evt.user_id === userId) return;
        if (evt.isTyping === false) {
          typingMapRef.current.delete(evt.user_id);
        } else {
          typingMapRef.current.set(evt.user_id, {
            handle: evt.handle || "Someone",
            expiresAt: Date.now() + 3500,
          });
        }
        syncTypingHandles();
      })
      .on("broadcast", { event: "fast_chat" }, ({ payload }) => {
        const fast = payload as {
          tempId?: string;
          user_id?: string;
          handle?: string;
          body?: string;
          created_at?: string;
          reply_to?: ArenaReplyRef | null;
        };
        if (!fast?.body || !fast?.user_id || fast.user_id === userId) return;
        if (typingMapRef.current.delete(fast.user_id)) {
          syncTypingHandles();
        }
        const bcId = `bc-${fast.tempId || ++tempSeqRef.current}`;
        const msg: ArenaMessage = {
          id: bcId,
          clientKey: bcId,
          user_id: fast.user_id,
          handle: fast.handle || "Scholar",
          body: fast.body,
          kind: "chat",
          meta: fast.reply_to ? { reply_to: fast.reply_to } : {},
          created_at: fast.created_at || new Date().toISOString(),
        };
        setMessages((prev) => mergeMessage(prev, msg));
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
          if (msg.kind.startsWith("oga_")) return;
          if (msg.user_id && typingMapRef.current.delete(msg.user_id)) {
            syncTypingHandles();
          }
          setMessages((prev) => mergeMessage(prev, msg));
          if (
            msg.kind === "bot_question" &&
            msg.meta?.round_id &&
            msg.meta?.ends_at
          ) {
            setRound({
              id: msg.meta.round_id,
              question_text: msg.body,
              mode: msg.meta.mode === "mcq" ? "mcq" : "type",
              options: msg.meta.options ?? null,
              starts_at: msg.meta.starts_at || msg.created_at,
              ends_at: msg.meta.ends_at,
              status: "live",
            });
            if (typeof msg.meta.round_number === "number") {
              setRoundNumber(msg.meta.round_number);
            }
          }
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
          const updated = payload.new as ArenaMessage;
          if (!updated?.id) return;
          setMessages((prev) =>
            prev.map((m) =>
              m.id === updated.id
                ? {
                    ...m,
                    meta: updated.meta ?? m.meta,
                  }
                : m
            )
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
            const filtered = prev.filter((s) => s.user_id !== row.user_id);
            const merged = [
              ...filtered,
              {
                user_id: row.user_id,
                handle: row.handle,
                points: row.points,
                wins: row.wins,
              },
            ];
            merged.sort((a, b) => b.points - a.points || b.wins - a.wins);
            return merged.slice(0, 10);
          });
          if (row.user_id === userId) {
            setMe((prev) => ({
              rank: prev?.rank ?? 1,
              points: row.points,
              wins: row.wins,
            }));
          }
        }
      )
      .on("presence", { event: "sync" }, () => {
        const state = channel.presenceState<{
          handle?: string;
        }>();
        setOnlineCount(Math.max(1, Object.keys(state).length));
      })
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          await channel.track({
            handle: myHandle,
          });
        }
      });

    channelRef.current = channel;
    const typingMap = typingMapRef.current;

    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = null;
      }
      isTypingRef.current = false;
      lastTypingBroadcastRef.current = 0;
      typingMap.clear();
      channelRef.current = null;
      setTypingHandles([]);
      void supabase.removeChannel(channel);
    };
  }, [room?.id, userId, myHandle, mergeMessage, syncTypingHandles, markReadNow]);

  // Countdown synced to server clock; pauses cleanly after 2 consecutive timeouts
  useEffect(() => {
    if (!round?.ends_at || !slug) return;
    const endMs = Date.parse(round.ends_at);
    let lastExpireCall = 0;
    const tick = () => {
      const now = Date.now();
      const ms = Math.max(0, endMs - (now + clockOffsetRef.current));
      setMsLeft({ roundId: round.id, ms });
      if (ms === 0 && now - lastExpireCall > 2500) {
        lastExpireCall = now;
        void (async () => {
          const { data } = await supabase.rpc("arena_expire_round", {
            p_slug: slug,
            p_round_id: round.id,
          });
          const payload = (data || {}) as {
            ok?: boolean;
            paused?: boolean;
            serverTime?: string;
            timeoutMessage?: ArenaMessage | null;
            pauseMessage?: ArenaMessage | null;
            nextQuestionMessage?: ArenaMessage | null;
            nextRound?: ArenaRound | null;
            roundNumber?: number | null;
          };
          if (!payload.ok) return;
          if (payload.serverTime) {
            clockOffsetRef.current = Date.parse(payload.serverTime) - Date.now();
          }
          if (
            payload.timeoutMessage ||
            payload.pauseMessage ||
            payload.nextQuestionMessage
          ) {
            setMessages((prev) => {
              let next = prev;
              if (payload.timeoutMessage) {
                next = mergeMessage(next, payload.timeoutMessage);
              }
              if (payload.pauseMessage) {
                next = mergeMessage(next, payload.pauseMessage);
              }
              if (payload.nextQuestionMessage) {
                next = mergeMessage(next, payload.nextQuestionMessage);
              }
              return next;
            });
          }
          if (payload.paused) {
            setRound(null);
          } else if (payload.nextRound) {
            setRound(payload.nextRound);
          }
          if (typeof payload.roundNumber === "number") {
            setRoundNumber(payload.roundNumber);
          }
        })();
      }
    };
    const first = window.requestAnimationFrame(tick);
    const id = setInterval(tick, 200);
    return () => {
      window.cancelAnimationFrame(first);
      clearInterval(id);
    };
  }, [round?.id, round?.ends_at, slug, mergeMessage]);

  useEffect(() => {
    if (!errorMsg) return;
    const id = setTimeout(() => setErrorMsg(null), 3500);
    return () => clearTimeout(id);
  }, [errorMsg]);

  const pinToBottomInstant = useCallback(() => {
    const el = feedRef.current;
    if (!el) return;
    atBottomRef.current = true;
    setHasUnread(false);
    el.scrollTop = el.scrollHeight;
  }, []);

  const scrollToBottom = useCallback((behavior: ScrollBehavior = "smooth") => {
    const el = feedRef.current;
    if (!el) return;
    atBottomRef.current = true;
    setHasUnread(false);
    if (behavior === "auto") {
      el.scrollTop = el.scrollHeight;
    } else {
      el.scrollTo({ top: el.scrollHeight, behavior });
    }
  }, []);

  // Jump straight to the bottom on initial room entry BEFORE paint (zero visible scroll sweep)
  useLayoutEffect(() => {
    if (fetching || view !== "chat" || hasInitialScrolledRef.current) return;
    const el = feedRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
    hasInitialScrolledRef.current = true;
    atBottomRef.current = true;
  }, [fetching, view, lastMsgSig]);

  // Auto-scroll reliably on new messages (never depends on capped messages.length)
  useEffect(() => {
    if (!hasInitialScrolledRef.current || view !== "chat" || !lastMsgSig) return;
    const isBotMsg = Boolean(lastMessage && lastMessage.kind.startsWith("bot_"));
    const el0 = feedRef.current;
    const dist0 = el0 ? el0.scrollHeight - el0.scrollTop - el0.clientHeight : 0;
    const shouldPin =
      forceScrollRef.current ||
      atBottomRef.current ||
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
      atBottomRef.current = true;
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

  // Keep latest message pinned whenever viewport shrinks
  useEffect(() => {
    if (view !== "chat" || !atBottomRef.current) return;
    const el = feedRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
    lastTopRef.current = el.scrollTop;
    const raf = window.requestAnimationFrame(() => {
      if (atBottomRef.current && feedRef.current) {
        feedRef.current.scrollTop = feedRef.current.scrollHeight;
        lastTopRef.current = feedRef.current.scrollTop;
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, [viewport?.height, view, emojiOpen, replyTarget]);

  // Observe both scroll viewport shrink (keyboard) and message list growth (tall bot cards/images)
  useEffect(() => {
    if (view !== "chat") return;
    const feedEl = feedRef.current;
    const contentEl = contentRef.current;
    if (!feedEl && !contentEl) return;
    const observer = new ResizeObserver(() => {
      if ((atBottomRef.current || forceScrollRef.current) && feedRef.current) {
        feedRef.current.scrollTop = feedRef.current.scrollHeight;
        lastTopRef.current = feedRef.current.scrollTop;
      }
    });
    if (feedEl) observer.observe(feedEl);
    if (contentEl) observer.observe(contentEl);
    return () => observer.disconnect();
  }, [view, fetching]);

  const attachFeed = useCallback((el: HTMLDivElement | null) => {
    feedRef.current = el;
  }, []);

  useEffect(() => {
    if (view === "chat") {
      const raf = window.requestAnimationFrame(() => pinToBottomInstant());
      return () => window.cancelAnimationFrame(raf);
    }
    feedRef.current?.scrollTo({ top: 0 });
  }, [view, pinToBottomInstant]);

  const handleStartRound = async () => {
    if (startingRound || !slug) return;
    setStartingRound(true);
    triggerHaptic("tap", haptics);
    try {
      const { data, error } = await supabase.rpc("arena_start_round", {
        p_slug: slug,
      });
      const payload = (data || {}) as {
        ok?: boolean;
        error?: string;
        alreadyLive?: boolean;
        round?: ArenaRound | null;
        questionMessage?: ArenaMessage | null;
        roundNumber?: number | null;
        serverTime?: string;
      };
      if (error || payload.ok === false) {
        setErrorMsg(payload.error || error?.message || "Could not start round.");
        return;
      }
      if (payload.serverTime) {
        clockOffsetRef.current = Date.parse(payload.serverTime) - Date.now();
      }
      if (payload.round) setRound(payload.round);
      if (typeof payload.roundNumber === "number") {
        setRoundNumber(payload.roundNumber);
      }
      if (payload.questionMessage) {
        setMessages((prev) => mergeMessage(prev, payload.questionMessage!));
      }
      if (!payload.alreadyLive && room?.id && accessToken) {
        void fetch("/api/arena/notify", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({
            roomId: room.id,
            eventType: "round_started",
          }),
        }).catch(() => {});
      }
    } finally {
      setStartingRound(false);
    }
  };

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
    // Single reaction per user per message: strip userId from every emoji key first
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
        if (!hadSame) {
          nextMap[emoji] = [...(nextMap[emoji] || []), userId];
        }
        return { ...m, meta: { ...(m.meta || {}), reactions: nextMap } };
      })
    );
    const { data, error } = await supabase.rpc("arena_toggle_reaction", {
      p_message_id: messageId,
      p_emoji: emoji,
    });
    const res = (data || {}) as {
      ok?: boolean;
      reactions?: Record<string, string[]>;
    };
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

  const pushLocalUserCommand = (body: string) => {
    const id = `local-cmd-${++tempSeqRef.current}`;
    forceScrollRef.current = true;
    setMessages((prev) => [
      ...prev.slice(-59),
      {
        id,
        clientKey: id,
        room_id: room?.id || slug,
        user_id: userId,
        handle: myHandle,
        body,
        kind: "chat",
        meta: {},
        created_at: new Date().toISOString(),
        pending: false,
        status: "sent",
      },
    ]);
    scrollToBottom("auto");
  };

  const pushLocalBotNote = (body: string) => {
    const id = `local-bot-${++tempSeqRef.current}`;
    forceScrollRef.current = true;
    setMessages((prev) => [
      ...prev.slice(-59),
      {
        id,
        clientKey: id,
        room_id: room?.id || slug,
        user_id: null,
        handle: "Sability Bot",
        body,
        kind: "bot_banter",
        meta: {},
        created_at: new Date().toISOString(),
        pending: false,
        status: "sent",
      },
    ]);
    scrollToBottom("auto");
  };

  const askBotFromSlash = async (promptText: string) => {
    if (!accessToken) {
      pushLocalBotNote("*Sign in first* to ask me a question.");
      return;
    }
    setBotThinking(true);
    const lastClosed = [...messages]
      .reverse()
      .find((m) => m.kind === "bot_winner" || m.kind === "bot_timeout");
    try {
      const res = await fetch("/api/arena/bot-reply", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          slug,
          mode: "speed",
          text: promptText.slice(0, 140),
          replyTo: lastClosed
            ? { id: lastClosed.id, handle: lastClosed.handle, body: lastClosed.body }
            : null,
        }),
      });
      const aiData = (await res.json().catch(() => null)) as {
        ok?: boolean;
        message?: ArenaMessage;
        error?: string;
      } | null;
      if (aiData?.ok && aiData.message) {
        setMessages((prev) => mergeMessage(prev, aiData.message!));
      } else {
        pushLocalBotNote(aiData?.error || "Give me a second and try again!");
      }
    } catch {
      pushLocalBotNote("*Network hiccup.* Try again in a moment!");
    } finally {
      setBotThinking(false);
    }
  };

  const submitGuess = async (text: string, retryTempId?: string) => {
    const cleaned = text.trim();
    if (!cleaned || !userId) return;
    if (!retryTempId) {
      const parsedCmd = parseSlashCommand(cleaned);
      if (parsedCmd) {
        setInput("");
        setReplyTarget(null);
        setEmojiOpen(false);
        clearTyping();
        triggerHaptic("tap", haptics);
        pushLocalUserCommand(cleaned);
        const { cmd, arg } = parsedCmd;
        if (cmd === "start") {
          void handleStartRound();
          return;
        }
        if (cmd === "next") {
          if (!round) {
            pushLocalBotNote("*No game is running yet!* Type **/start** first to kick off Speed Race.");
            return;
          }
          void handleStartRound();
          return;
        }
        if (cmd === "help") {
          pushLocalBotNote(buildHelpText("speed", { gameStarted: Boolean(round) }));
          return;
        }
        if (cmd === "rules") {
          pushLocalBotNote(buildRulesText("speed"));
          return;
        }
        if (cmd === "rank" || cmd === "me") {
          pushLocalBotNote(buildRankText(scores, userId, myHandle));
          return;
        }
        if (cmd === "board" || cmd === "top") {
          pushLocalBotNote(buildBoardText(scores));
          return;
        }
        if (cmd === "stats") {
          const wins = messages.filter((m) => m.kind === "bot_winner");
          const fastest = wins
            .map((m) => (typeof m.meta?.winner_ms === "number" ? m.meta.winner_ms : null))
            .filter((n): n is number => n !== null)
            .sort((a, b) => a - b)[0];
          pushLocalBotNote(
            fastest != null
              ? `*Room stats:* **${wins.length}** round${wins.length === 1 ? "" : "s"} won in this feed · Fastest: **${(fastest / 1000).toFixed(1)}s**.`
              : "*Room stats:* No timed wins in this feed yet. Hit **/start** to set the record!"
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
              : "Notifications **back on** for this room! *You won't miss a round.*"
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
    clearTyping();
    triggerHaptic("tap", haptics);
    setErrorMsg(null);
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
      const optimisticMsg: ArenaMessage = {
        id: tempId,
        clientKey: tempId,
        user_id: userId,
        handle: myHandle,
        body: cleaned,
        kind: "chat",
        meta: activeReply ? { reply_to: activeReply } : {},
        created_at: nowIso,
        pending: true,
        status: "checking",
        retryText: cleaned,
      };
      setMessages((prev) => [...prev.slice(-59), optimisticMsg]);
      forceScrollRef.current = true;
      scrollToBottom("auto");

      if (channelRef.current) {
        void channelRef.current.send({
          type: "broadcast",
          event: "fast_chat",
          payload: {
            tempId,
            user_id: userId,
            handle: myHandle,
            body: cleaned,
            created_at: nowIso,
            reply_to: activeReply,
          },
        });
      }
    }

    const roundId = round?.id || null;

    try {
      const { data, error } = await supabase.rpc("arena_submit_guess", {
        p_slug: slug,
        p_round_id: roundId,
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
        won?: boolean;
        error?: string;
        serverTime?: string;
        message?: ArenaMessage | null;
        banterMessage?: ArenaMessage | null;
        winnerMessage?: ArenaMessage | null;
        nextRound?: ArenaRound | null;
        nextQuestionMessage?: ArenaMessage | null;
        roundNumber?: number | null;
        myScore?: ArenaScore | null;
      };

      if (payload.ok === false) {
        setMessages((prev) => prev.filter((m) => m.id !== tempId));
        if (!retryTempId) setInput((current) => current || text);
        setErrorMsg(payload.error || "Could not send.");
        return;
      }

      if (payload.serverTime) {
        clockOffsetRef.current = Date.parse(payload.serverTime) - Date.now();
      }

      setMessages((prev) => {
        let next = prev;
        if (payload.message) {
          const confirmed: ArenaMessage = {
            ...payload.message,
            pending: false,
            status: "sent",
          };
          const existingIdx = next.findIndex((m) => m.id === confirmed.id);
          if (existingIdx >= 0) {
            const tempMsg = next.find((m) => m.id === tempId);
            next = next
              .filter((m) => m.id !== tempId)
              .map((m) =>
                m.id === confirmed.id
                  ? {
                      ...confirmed,
                      clientKey: m.clientKey ?? tempMsg?.clientKey ?? tempId,
                    }
                  : m
              );
          } else {
            next = next.map((m) =>
              m.id === tempId
                ? { ...confirmed, clientKey: m.clientKey ?? tempId }
                : m
            );
          }
        } else {
          next = next.map((m) =>
            m.id === tempId ? { ...m, pending: false, status: "sent" } : m
          );
        }
        if (payload.banterMessage) next = mergeMessage(next, payload.banterMessage);
        if (payload.winnerMessage) next = mergeMessage(next, payload.winnerMessage);
        if (payload.nextQuestionMessage) next = mergeMessage(next, payload.nextQuestionMessage);
        return next;
      });

      if (payload.won) {
        triggerHaptic("correct", haptics);
        if (payload.nextRound) setRound(payload.nextRound);
        if (typeof payload.roundNumber === "number") {
          setRoundNumber(payload.roundNumber);
        }
        if (payload.myScore) {
          const sc = payload.myScore;
          setScores((prev) => {
            const merged = [...prev.filter((s) => s.user_id !== sc.user_id), sc];
            merged.sort((a, b) => b.points - a.points || b.wins - a.wins);
            return merged.slice(0, 10);
          });
          setMe((prev) => ({
            rank: prev?.rank ?? 1,
            points: sc.points,
            wins: sc.wins,
          }));
        }
      } else if (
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
            mode: "speed",
            messageId: payload.message?.id ?? null,
            text: cleaned,
            replyTo: activeReply,
          }),
        })
          .then((res) => (res.ok ? res.json() : null))
          .then((aiData: { ok?: boolean; message?: ArenaMessage } | null) => {
            if (aiData?.ok && aiData.message) {
              setMessages((prev) => mergeMessage(prev, aiData.message!));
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

  const openEmojiBank = useCallback(() => {
    inputRef.current?.blur();
    if (typeof document !== "undefined") {
      (document.activeElement as HTMLElement | null)?.blur?.();
    }
    clearTyping();
    setEmojiOpen(true);
  }, [clearTyping]);

  const mentionCandidates = useMemo<MentionCandidate[]>(() => {
    const out: MentionCandidate[] = [
      { handle: "bot", label: "Sability Bot", isBot: true },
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
      if (!m.kind.startsWith("bot_")) pushHandle(m.handle);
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
    () => filterSlashCommands(input, "speed", { gameStarted: Boolean(round) }),
    [input, round]
  );

  const handlePickSlashCommand = (item: SlashCommandDef) => {
    triggerHaptic("tap", haptics);
    if (item.needsArg) {
      handleInputChange(`/${item.cmd} `);
      inputRef.current?.focus();
      return;
    }
    void submitGuess(`/${item.cmd}`);
  };

  const tickSecondsLeft =
    round && msLeft?.roundId === round.id ? Math.ceil(msLeft.ms / 1000) : null;
  useEffect(() => {
    if (!round || tickSecondsLeft == null || tickSecondsLeft > 5 || tickSecondsLeft <= 0 || reduceMotion || !haptics) {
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
  }, [round, tickSecondsLeft, reduceMotion, haptics]);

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
  const needsHandle = !profile?.username;
  const roomInitial = Array.from(room?.name || "A")[0]?.toUpperCase() ?? "A";
  const roundDurationMs = round
    ? Math.max(1000, Date.parse(round.ends_at) - Date.parse(round.starts_at))
    : 22000;
  const activeMsLeft = round && msLeft?.roundId === round.id ? msLeft.ms : null;
  const secondsLeft = activeMsLeft != null ? Math.ceil(activeMsLeft / 1000) : null;
  const progressPct =
    activeMsLeft != null
      ? Math.max(0, Math.min(100, (activeMsLeft / roundDurationMs) * 100))
      : 0;
  const isUrgent = secondsLeft != null && secondsLeft <= 5;
  const isAmber = secondsLeft != null && secondsLeft <= 10 && !isUrgent;
  const activeWallpaperLabel =
    ARENA_WALLPAPERS.find((wp) => wp.id === wallpaper)?.label || "Wallpaper";

  return (
    <div
      style={
        viewport
          ? { top: viewport.offsetTop, height: viewport.height }
          : { top: 0, height: "100dvh" }
      }
      className="fixed inset-x-0 flex flex-col overflow-hidden bg-paper text-ink"
    >
      <header className="relative z-20 w-full shrink-0 border-b border-hairline bg-paper px-2 py-1.5 pt-[max(0.4rem,env(safe-area-inset-top))]">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => void handleBack()}
            aria-label="Back to arenas"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink transition-colors hover:bg-chip active:scale-95"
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
            <h1 className="truncate font-display text-[15.5px] leading-tight font-extrabold">
              {room?.name || "Quiz Arena"}
            </h1>
            <p className="truncate text-[11px] font-semibold text-muted-ink tabular-nums">
              {botThinking
                ? "Sability Bot is typing..."
                : typingHandles.length >= 3
                  ? `${typingHandles.length} typing aggressively...`
                  : typingHandles.length === 1
                    ? `${typingHandles[0]} is typing...`
                    : `${onlineCount} playing now`}
            </p>
          </div>

          <button
            type="button"
            onClick={() => void handleToggleMute()}
            disabled={muteBusy}
            aria-label={muted ? "Unmute notifications" : "Mute notifications"}
            title={muted ? "Notifications muted" : "Notifications on"}
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-colors active:scale-95 ${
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
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-hairline bg-surface-raised text-ink transition-colors active:scale-95"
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
            className={`inline-flex h-9 shrink-0 items-center gap-1 rounded-full border px-2.5 text-xs font-extrabold transition-colors active:scale-95 ${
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

      {/* Conspicuous live round countdown bar */}
      {round && secondsLeft != null && (
        <div className="w-full shrink-0 border-b border-hairline bg-surface px-3.5 py-2">
          <div className="flex items-center justify-between gap-2 text-xs font-bold">
            <span className="truncate text-muted-ink">
              {roundNumber ? `Round #${roundNumber}` : "Live round"}
              <span className="ml-1.5 opacity-75">
                · Fast-Type · Endless
              </span>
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
              className={`h-full rounded-full transition-[width] duration-200 ease-linear ${
                isUrgent ? "bg-danger" : isAmber ? "bg-amber-500" : "bg-accent"
              }`}
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      )}

      <div
        data-wallpaper={wallpaper}
        className="arena-whatsapp-bg relative min-h-0 w-full flex-1"
      >
        <div
          ref={attachFeed}
          data-view={view}
          onScroll={(e) => {
            if (view !== "chat") return;
            const el = e.currentTarget;
            const dist = el.scrollHeight - el.scrollTop - el.clientHeight;
            if (dist < 140) {
              atBottomRef.current = true;
              setHasUnread(false);
            } else if (el.scrollTop < lastTopRef.current - 4 && dist > 220) {
              atBottomRef.current = false;
            }
            lastTopRef.current = el.scrollTop;
          }}
          className="custom-scrollbar h-full w-full overflow-y-auto overscroll-contain px-2 py-2 sm:px-5"
        >
          {view === "board" ? (
            <div className="mx-auto w-full max-w-md py-2">
              <Leaderboard
                scores={scores}
                me={me}
                myId={user.id}
                myHandle={myHandle}
                onBack={() => setView("chat")}
              />
            </div>
          ) : (
            <div ref={contentRef}>
              <ChatFeed
                messages={messages}
                myId={user.id}
                myHandle={myHandle}
                initialMessageIds={initialMessageIds}
                onRetry={(msg) => {
                  if (msg.retryText) void submitGuess(msg.retryText, msg.id);
                }}
                onReply={(reply) => {
                  setReplyTarget(reply);
                  inputRef.current?.focus();
                }}
                onReact={(msgId, emoji) => void handleReact(msgId, emoji)}
                onOpenEmojiReact={(msgId) => {
                  setReactTargetMsgId(msgId);
                  openEmojiBank();
                }}
                onCopied={() => {
                  triggerHaptic("tap", haptics);
                  setCopiedToast(true);
                }}
              />
            </div>
          )}
        </div>
        {copiedToast && (
          <div className="pointer-events-none absolute top-3 left-1/2 z-40 -translate-x-1/2 rounded-full bg-ink px-3.5 py-1 text-[11px] font-extrabold text-paper shadow-md">
            Copied
          </div>
        )}
        {view === "chat" && hasUnread && (
          <button
            type="button"
            onClick={() => scrollToBottom("smooth")}
            className="absolute bottom-2 left-1/2 min-h-10 -translate-x-1/2 rounded-full bg-ink px-4 text-xs font-extrabold text-paper shadow-md"
          >
            New messages ↓
          </button>
        )}
      </div>

      <footer className="w-full shrink-0 border-t border-hairline bg-paper px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:px-4">
        {view === "chat" && <TypingBar handles={typingHandles} />}
        {errorMsg && (
          <p
            role="alert"
            className="mb-2 rounded-2xl bg-danger-tint px-3 py-2 text-xs font-bold text-danger"
          >
            {errorMsg}
          </p>
        )}

        {view === "chat" && !round && !needsHandle && (
          <button
            type="button"
            disabled={startingRound}
            onClick={() => void handleStartRound()}
            className="accent-transition mb-2 min-h-[56px] w-full rounded-full bg-accent text-sm font-extrabold text-on-accent shadow-sm active:scale-[0.98] disabled:opacity-50"
          >
            {startingRound ? "Starting Speed Race..." : "Start Speed Race"}
          </button>
        )}

        {!needsHandle && (
          <SlashCommandBar
            commands={slashSuggestions}
            onPick={handlePickSlashCommand}
          />
        )}

        {!needsHandle && (
          <MentionSuggestionsBar
            suggestions={mentionSuggestions}
            onPick={(handle) => {
              handleInputChange(applyMention(input, handle));
              inputRef.current?.focus();
            }}
          />
        )}

        {replyTarget && (
          <div className="mb-1.5 flex items-center gap-2 rounded-xl border-l-[3px] border-accent bg-surface-raised px-2.5 py-1.5">
            <div className="min-w-0 flex-1">
              <p className="arena-accent-ink truncate text-[10.5px] font-extrabold">
                Replying to {replyTarget.handle}
              </p>
              <p className="truncate text-[11.5px] text-muted-ink">
                {replyTarget.body}
              </p>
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

        {needsHandle ? (
          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            className="min-h-12 w-full rounded-full bg-accent text-sm font-extrabold text-on-accent"
          >
            Claim your @handle to play
          </button>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void submitGuess(input);
            }}
            className="flex items-center gap-1.5"
          >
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
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition-colors active:scale-95 ${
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
              onChange={(e) => handleInputChange(e.target.value)}
              onFocus={() => {
                if (emojiOpen) {
                  setReactTargetMsgId(null);
                  setEmojiOpen(false);
                }
                setTimeout(() => {
                  if (atBottomRef.current) pinToBottomInstant();
                }, 150);
                setTimeout(() => {
                  if (atBottomRef.current) pinToBottomInstant();
                }, 320);
              }}
              onBlur={clearTyping}
              aria-label="Your answer or message"
              placeholder={round ? "Type your answer..." : "Chat, rant, or type /start..."}
              maxLength={140}
              autoComplete="off"
              enterKeyHint="send"
              className="min-h-11 min-w-0 flex-1 rounded-full border-2 border-hairline bg-surface-raised px-4 text-base font-semibold text-ink placeholder:text-[13px] placeholder:text-muted-ink focus:border-accent focus:outline-none"
            />
            <button
              type="submit"
              aria-disabled={!input.trim()}
              onMouseDown={(e) => e.preventDefault()}
              aria-label="Send answer"
              className={`accent-transition flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent text-on-accent active:scale-90 ${
                !input.trim() ? "opacity-45" : ""
              }`}
            >
              <HugeiconsIcon
                icon={SentIcon}
                size={19}
                className="-translate-x-px translate-y-px"
              />
            </button>
          </form>
        )}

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
            handleInputChange(`${input}${emoji}`.slice(0, 140));
          }}
          onClose={() => {
            setReactTargetMsgId(null);
            setEmojiOpen(false);
          }}
        />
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
