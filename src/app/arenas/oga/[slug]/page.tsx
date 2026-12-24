"use client";

import { useCallback, useEffect, useRef, useState } from "react";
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
import { useVisualViewport } from "@/components/arenas/useVisualViewport";
import { supabase } from "@/lib/supabase";
import { triggerHaptic } from "@/lib/haptics";

const LETTERS = ["A", "B", "C", "D"] as const;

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

  const feedRef = useRef<HTMLDivElement>(null);
  const clockOffsetRef = useRef(0);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const votesByUserRef = useRef<Map<string, number>>(new Map());
  const activeVoteKeyRef = useRef<string>("");
  const haptics = Boolean(profile?.haptics_enabled);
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
      if (user?.id && uid === user.id) mine = choice;
    }
    setVotes(counts);
    setTotalVotes(counts[0] + counts[1] + counts[2] + counts[3]);
    setMyVote(mine);
  }, [user?.id]);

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

  // Delta-only Realtime subscriptions: zero full-state HTTP reloads on game actions
  useEffect(() => {
    if (!room?.id || !user?.id) return;
    const channel = supabase
      .channel(`oga:${room.id}`, { config: { presence: { key: user.id } } })
      .on("broadcast", { event: "oga_fast_chat" }, ({ payload }) => {
        const p = payload as {
          tempId?: string;
          user_id?: string;
          handle?: string;
          body?: string;
          created_at?: string;
        };
        if (!p?.body || !p.user_id || p.user_id === user.id) return;
        const bcId = `bc-${p.tempId || Date.now()}`;
        setMessages((prev) =>
          mergeMessage(prev, {
            id: bcId,
            clientKey: bcId,
            user_id: p.user_id!,
            handle: p.handle || "Scholar",
            body: p.body!,
            kind: "oga_chat",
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
  }, [room?.id, user?.id, myHandle, mergeMessage, recomputeVotesFromMap]);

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

  useEffect(() => {
    const el = feedRef.current;
    if (!el) return;
    const raf = window.requestAnimationFrame(() => {
      el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    });
    return () => window.cancelAnimationFrame(raf);
  }, [messages.length]);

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
    const tempId =
      retryTempId || `temp-ans-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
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

  const sendChatMessage = async (text: string, retryTempId?: string) => {
    const cleaned = text.trim();
    if (!cleaned || !user?.id) return;
    triggerHaptic("tap", haptics);
    if (!retryTempId) setInput("");

    const tempId =
      retryTempId || `temp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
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
      setMessages((prev) => [
        ...prev.slice(-59),
        {
          id: tempId,
          clientKey: tempId,
          user_id: user.id,
          handle: myHandle,
          body: cleaned,
          kind: "oga_chat",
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
          payload: { tempId, user_id: user.id, handle: myHandle, body: cleaned, created_at: nowIso },
        });
      }
    }

    try {
      const { data, error } = await supabase.rpc("arena_oga_act", {
        p_slug: slug,
        p_action: "chat",
        p_choice_index: null,
        p_text: cleaned,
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
      <header className="w-full shrink-0 border-b border-hairline bg-paper px-2 py-2 pt-[max(0.5rem,env(safe-area-inset-top))]">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => router.replace("/?tab=arena")}
            aria-label="Back to Arenas"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-ink hover:bg-chip active:scale-95"
          >
            <HugeiconsIcon icon={ArrowLeft01Icon} size={22} />
          </button>
          <div className="min-w-0 flex-1">
            <h1 className="truncate font-display text-[17px] leading-tight font-extrabold">
              Oga Pass Oga
            </h1>
            <p className="truncate text-[11.5px] font-semibold text-muted-ink tabular-nums">
              {oga?.status === "active" && oga.player_handle
                ? `${oga.player_handle} is playing · ${onlineCount} watching`
                : `${room?.name || "Open room"} · ${onlineCount} watching`}
            </p>
          </div>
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
            className={`inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1 text-[13px] leading-none font-extrabold tabular-nums transition-colors ${timerPillClass}`}
          >
            <HugeiconsIcon icon={Timer01Icon} size={14} />
            <span>{secondsLeft != null ? `${secondsLeft}s` : "--"}</span>
          </span>
        </div>
        {oga?.status === "active" && (
          <div className="h-1.5 w-full overflow-hidden bg-chip">
            <div
              className={`h-full transition-[width] duration-100 ease-linear ${timerBarClass}`}
              style={{ width: `${timerPct}%` }}
            />
          </div>
        )}
      </div>

      {/* WhatsApp doodle chat canvas */}
      <div className="arena-whatsapp-bg relative min-h-0 w-full flex-1">
        <div
          ref={feedRef}
          className="custom-scrollbar h-full w-full overflow-y-auto overscroll-contain px-3.5 py-2.5 sm:px-6"
        >
          <ol className="flex flex-col gap-2 pb-1">
            {messages.length === 0 && (
              <li className="py-10 text-center text-xs font-semibold text-muted-ink">
                No messages yet. Step up to start Oga Pass Oga!
              </li>
            )}

            {messages.map((msg) => {
              const isMine = msg.user_id === user.id;
              const isAnswer = msg.kind === "oga_answer";
              const isQuestion = msg.kind === "oga_question";
              const isBot = msg.kind === "oga_bot" || isQuestion;
              const time = formatClock(msg.created_at);
              const msgKey = msg.clientKey ?? msg.id;

              if (isMine) {
                const isFailed = msg.status === "failed";
                const isChecking = msg.status === "checking" || Boolean(msg.pending);
                return (
                  <motion.li key={msgKey} {...bubbleAnim} className="flex flex-col items-end">
                    <div
                      className={`arena-chem max-w-[80%] rounded-[12px] rounded-tr-[2px] px-2.5 py-1.5 shadow-xs ${
                        isFailed
                          ? "border border-danger/50 bg-danger-tint text-danger"
                          : "bg-accent text-on-accent"
                      }`}
                    >
                      <p className={`text-[14px] leading-snug break-words ${isAnswer ? "font-extrabold" : "font-medium"}`}>
                        <ChemText text={msg.body} />
                        <span className="ml-2 inline-flex items-center gap-1 align-bottom text-[10px] font-medium opacity-80 tabular-nums">
                          {isChecking && !isFailed ? (
                            <span className="font-semibold">Checking...</span>
                          ) : (
                            <span>{time}</span>
                          )}
                          {!isFailed && (
                            <span className={isChecking ? "opacity-65" : "tracking-[-0.18em]"}>
                              {isChecking ? "✓" : "✓✓"}
                            </span>
                          )}
                        </span>
                      </p>
                    </div>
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
                  </motion.li>
                );
              }

              if (isQuestion) {
                const opts = Array.isArray(msg.meta?.options) ? msg.meta.options : [];
                const isLatestQ = oga?.status === "active" && msg.meta?.q_index === oga.q_index;
                return (
                  <motion.li key={msgKey} {...bubbleAnim} className="flex justify-start">
                    <div className="wa-bubble-in arena-chem max-w-[88%] rounded-[12px] border border-hairline bg-surface-raised px-3.5 py-2.5 text-ink shadow-xs sm:max-w-[70%]">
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
                          {opts.map((opt, idx) => {
                            const gone = isLatestQ && eliminated.includes(idx);
                            return (
                              <p
                                key={`${msg.id}-o-${idx}`}
                                className={gone ? "line-through opacity-35" : ""}
                              >
                                <span className="mr-1.5 font-display font-extrabold text-muted-ink">
                                  {LETTERS[idx]}.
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
                  </motion.li>
                );
              }

              if (isBot) {
                return (
                  <motion.li key={msgKey} {...bubbleAnim} className="flex justify-start">
                    <div className="wa-bubble-in arena-chem max-w-[86%] rounded-[12px] border border-hairline bg-surface-raised px-3 py-2 text-ink shadow-xs sm:max-w-[70%]">
                      <p className="arena-accent-ink mb-0.5 text-[11.5px] font-extrabold">
                        Oga Bot
                      </p>
                      <p className="text-[13.5px] leading-snug font-semibold">
                        <ChemText text={msg.body} />
                      </p>
                      <div className="mt-0.5 flex justify-end text-[10px] text-muted-ink tabular-nums">
                        {time}
                      </div>
                    </div>
                  </motion.li>
                );
              }

              return (
                <motion.li key={msgKey} {...bubbleAnim} className="flex justify-start">
                  <div className="wa-bubble-in arena-chem max-w-[80%] rounded-[12px] border border-hairline bg-surface-raised px-2.5 py-1.5 text-ink shadow-xs sm:max-w-[65%]">
                    <p className={`mb-0.5 text-[11.5px] font-extrabold ${senderColor(msg.handle)}`}>
                      {msg.handle}
                    </p>
                    <p className={`text-[14px] leading-snug break-words ${isAnswer ? "font-extrabold" : "font-medium"}`}>
                      <ChemText text={msg.body} />
                      <span className="ml-2 inline-block align-bottom text-[10px] font-medium text-muted-ink tabular-nums">
                        {time}
                      </span>
                    </p>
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
                    className={`flex h-12 items-center justify-center rounded-[12px] border font-display font-extrabold transition-transform active:scale-95 disabled:opacity-40 ${
                      isPickedChecking
                        ? "border-accent bg-accent text-xs text-on-accent"
                        : "border-hairline bg-surface-raised text-lg text-ink"
                    }`}
                  >
                    {isPickedChecking ? "Checking..." : letter}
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
            className={`flex h-10 w-full items-center justify-center rounded-full text-xs font-extrabold active:scale-[0.99] disabled:opacity-50 ${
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

        {/* Chat composer */}
        <form onSubmit={handleChatSubmit} className="flex items-center gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            aria-label="Yarn something"
            placeholder="Yarn something..."
            maxLength={140}
            autoComplete="off"
            enterKeyHint="send"
            className="min-h-11 min-w-0 flex-1 rounded-full border border-hairline bg-surface-raised px-4 text-base font-medium text-ink placeholder:text-[13px] placeholder:text-muted-ink focus:border-accent focus:outline-none sm:text-sm"
          />
          <button
            type="submit"
            disabled={!input.trim()}
            onMouseDown={(e) => e.preventDefault()}
            aria-label="Send message"
            className="accent-transition flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent text-on-accent active:scale-90 disabled:opacity-45"
          >
            <HugeiconsIcon icon={SentIcon} size={19} className="-translate-x-px translate-y-px" />
          </button>
        </form>
      </footer>
    </div>
  );
}
