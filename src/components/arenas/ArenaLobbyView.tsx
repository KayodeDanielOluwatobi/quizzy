"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowLeft01Icon,
  ArrowRight01Icon,
  Cancel01Icon,
  FlashIcon,
  GameController02Icon,
  Loading03Icon,
  Stairs01Icon,
  TextSquareIcon,
} from "@hugeicons/core-free-icons";
import { useAuth } from "@/components/AuthProvider";
import { HandleSheet } from "@/components/arenas/HandleSheet";
import { OgaPassOgaArt } from "@/components/arenas/OgaPassOgaArt";
import { SpeedRaceArt } from "@/components/arenas/SpeedRaceArt";
import { WordRushArt } from "@/components/arenas/WordRushArt";
import { type ArenaRoom } from "@/components/arenas/types";
import { supabase } from "@/lib/supabase";
import { triggerHaptic } from "@/lib/haptics";
import { getLocalArenaReadAt } from "@/lib/arenaReadState";

type LobbyTab = "games" | "chats";
type GameMode = "oga" | "race" | "word_rush";

interface SummaryActiveOga {
  room_id: string;
  player_handle: string | null;
  q_index: number;
  points: number;
  safe_points: number;
  question_ends_at: string | null;
  status: string;
}

interface SummaryActiveRace {
  id: string;
  ends_at: string;
}

interface SummaryActiveWordRush {
  round_number: number;
  total_rounds: number;
  round_ends_at: string;
}

interface SummaryLatestMessage {
  handle: string;
  body: string;
  kind: string;
  created_at: string;
  gameMode?: GameMode;
}

interface LobbyRoom extends ArenaRoom {
  latestMessage: SummaryLatestMessage | null;
  latestOga?: SummaryLatestMessage | null;
  latestRace?: SummaryLatestMessage | null;
  latestWordRush?: SummaryLatestMessage | null;
  activeOga: SummaryActiveOga | null;
  activeRace: SummaryActiveRace | null;
  activeWordRush: SummaryActiveWordRush | null;
  unreadOga?: number;
  unreadRace?: number;
  unreadWordRush?: number;
  unreadCount: number;
}

interface WeeklyLeader {
  user_id: string;
  handle: string;
  points: number;
  wins: number;
}

const ROOM_BADGES: Record<string, { short: string; bg: string }> = {
  "physics-lab": { short: "PHY", bg: "#E11D74" },
  "general-knowledge": { short: "GK", bg: "#1C1B19" },
  "chemistry-clash": { short: "CHM", bg: "#0D9488" },
  "english-lexis": { short: "ENG", bg: "#8B5E2E" },
  "biology-sprint": { short: "BIO", bg: "#4F46E5" },
  "futa-biochem": { short: "BCH", bg: "#6D28D9" },
};

const GAME_HOW_TO: Record<GameMode, { title: string; points: string[] }> = {
  oga: {
    title: "How to play Oga Pass Oga",
    points: [
      "One player takes the seat for 20 graded multiple-choice questions (20s each).",
      "Checkpoints at Q4, Q9, Q14, and Q19 lock in your safe points.",
      "Use 50:50, Ask the Room (watchers vote live!), or Walk away with your points.",
      "Watchers chat freely, vote during Ask the Room, and queue to play next.",
    ],
  },
  race: {
    title: "How to play Speed Race",
    points: [
      "Everyone plays at once in the room chat.",
      "Fastest correct answer takes +10 pts and +10 XP.",
      "Unlimited guesses per round, just type fast and accurately.",
      "Tap Start Speed Race or type /start anytime the room is quiet.",
    ],
  },
  word_rush: {
    title: "How to play Word Rush",
    points: [
      "The bot posts a clue, the first letter, and blank spaces.",
      "15 rounds per match, 30 seconds each.",
      "First student to type the exact word takes +20 pts and builds a streak.",
      "Stuck? Unlock 1 hint per round for 10 points from your room score.",
    ],
  },
};

const CHECKPOINTS = new Set([4, 9, 14, 19]);

function routeForMode(mode: GameMode, slug: string): string {
  if (mode === "oga") return `/arenas/oga/${slug}`;
  if (mode === "word_rush") return `/arenas/word-rush/${slug}`;
  return `/arenas/${slug}`;
}

function formatRelTime(iso?: string | null): string {
  if (!iso) return "";
  const ms = Date.now() - Date.parse(iso);
  if (!Number.isFinite(ms) || ms < 0) return "now";
  const mins = Math.floor(ms / 60_000);
  if (mins < 1) return "now";
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  return `${Math.floor(hrs / 24)}d`;
}

function shortHandle(handle?: string | null): string {
  const clean = (handle || "Player").replace(/^@+/, "").trim();
  return clean.split(/\s+/)[0] || "Player";
}

function initialChar(handle?: string | null): string {
  const clean = (handle || "P").replace(/^@+/, "").trim();
  return Array.from(clean)[0]?.toUpperCase() || "P";
}

function isRoomLive(r: LobbyRoom): boolean {
  return Boolean(r.activeOga || r.activeRace || r.activeWordRush);
}

function getEffectiveUnread(
  roomId: string,
  mode: GameMode,
  serverUnread: number,
  latestCreatedAt?: string | null
): number {
  if (serverUnread <= 0) return 0;
  const localReadAt = getLocalArenaReadAt(roomId, mode);
  if (localReadAt <= 0) return serverUnread;
  if (!latestCreatedAt) return 0;
  const msgMs = Date.parse(latestCreatedAt);
  if (!Number.isFinite(msgMs)) return 0;
  return msgMs <= localReadAt ? 0 : serverUnread;
}

function modeShortLabel(mode?: GameMode): string {
  if (mode === "oga") return "Oga";
  if (mode === "word_rush") return "Word Rush";
  return "Speed Race";
}

function inferMessageMode(msg?: SummaryLatestMessage | null): GameMode {
  if (msg?.gameMode === "oga" || msg?.gameMode === "race" || msg?.gameMode === "word_rush") {
    return msg.gameMode;
  }
  const kind = msg?.kind || "";
  if (kind.startsWith("oga_")) return "oga";
  if (kind.startsWith("wr_")) return "word_rush";
  return "race";
}

export function ArenaLobbyView({
  showBackButton = false,
}: {
  showBackButton?: boolean;
}) {
  const router = useRouter();
  const {
    user,
    session,
    profile,
    loading,
    refreshProfile,
    resolvedTheme,
    applyThemePreview,
    updateProfile,
  } = useAuth();
  const reduceMotion = useReducedMotion();
  const isDark = resolvedTheme === "dark";

  const [lobbyTab, setLobbyTab] = useState<LobbyTab>("games");
  const [tabInitialized, setTabInitialized] = useState(false);
  const [rooms, setRooms] = useState<LobbyRoom[]>([]);
  const [weeklyLeaders, setWeeklyLeaders] = useState<WeeklyLeader[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [chatFilter, setChatFilter] = useState<"all" | GameMode>("all");
  const [pickerMode, setPickerMode] = useState<GameMode | null>(null);
  const [pickerCat, setPickerCat] = useState("All");
  const [howToMode, setHowToMode] = useState<GameMode | null>(null);
  const [leadersOpen, setLeadersOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [pendingRoute, setPendingRoute] = useState<string | null>(null);
  const [watcherCounts, setWatcherCounts] = useState<Record<string, number>>({});
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const clockOffsetRef = useRef(0);

  const haptics = Boolean(profile?.haptics_enabled);
  const username = profile?.username;
  const userId = user?.id ?? null;

  const loadSummary = useCallback(async () => {
    const { data, error } = await supabase.rpc("arena_lobby_summary");
    const payload = (data || {}) as {
      ok?: boolean;
      arenaSeen?: boolean;
      rooms?: LobbyRoom[];
      weeklyLeaders?: WeeklyLeader[];
      serverTime?: string;
    };
    if (error || payload.ok === false) {
      setStatus("error");
      return;
    }
    if (payload.serverTime) {
      clockOffsetRef.current = Date.parse(payload.serverTime) - Date.now();
    }
    setRooms(Array.isArray(payload.rooms) ? payload.rooms : []);
    setWeeklyLeaders(
      Array.isArray(payload.weeklyLeaders) ? payload.weeklyLeaders : []
    );
    setStatus("ready");

    if (!tabInitialized && userId) {
      const storageKey = `sability_arena_seen_${userId}`;
      let seenLocal = false;
      try {
        seenLocal = localStorage.getItem(storageKey) === "1";
      } catch {
        // ignore storage errors
      }
      const seen = Boolean(payload.arenaSeen) || seenLocal;
      setLobbyTab(seen ? "chats" : "games");
      setTabInitialized(true);
      if (!seen) {
        try {
          localStorage.setItem(storageKey, "1");
        } catch {
          // ignore
        }
        void supabase.rpc("arena_mark_seen");
      }
    }
  }, [tabInitialized, userId]);

  useEffect(() => {
    if (!userId) return;
    const t = window.setTimeout(() => {
      void loadSummary();
    }, 0);
    return () => window.clearTimeout(t);
  }, [loadSummary, userId]);

  useEffect(() => {
    if (!userId) return;
    const channel = supabase
      .channel("arena-hub-realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "arena_oga_sessions" },
        () => void loadSummary()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "arena_word_rush_sessions" },
        () => void loadSummary()
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "arena_messages" },
        () => void loadSummary()
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [userId, loadSummary]);

  const featuredLiveRoom = useMemo(
    () => rooms.find((r) => r.activeOga?.status === "active") || null,
    [rooms]
  );

  useEffect(() => {
    if (!featuredLiveRoom?.activeOga?.question_ends_at) return;
    const id = setInterval(() => {
      setNowMs(Date.now() + clockOffsetRef.current);
    }, 500);
    return () => clearInterval(id);
  }, [featuredLiveRoom?.activeOga?.question_ends_at]);

  useEffect(() => {
    const roomId = featuredLiveRoom?.id;
    if (!roomId || !userId) return;
    const ch = supabase.channel(`oga:${roomId}`, {
      config: { presence: { key: `lobby-${userId}` } },
    });
    ch.on("presence", { event: "sync" }, () => {
      const count = Object.keys(ch.presenceState()).length;
      setWatcherCounts((prev) => ({ ...prev, [roomId]: count }));
    }).subscribe();
    return () => {
      void supabase.removeChannel(ch);
    };
  }, [featuredLiveRoom?.id, userId]);

  const openHandleSheet = (nextRoute: string | null) => {
    triggerHaptic("tap", haptics);
    setPendingRoute(nextRoute);
    setSheetOpen(true);
  };

  const navigateToRoom = (mode: GameMode, slug: string) => {
    triggerHaptic("tap", haptics);
    const dest = routeForMode(mode, slug);
    if (!username) {
      openHandleSheet(dest);
      return;
    }
    setPickerMode(null);
    router.push(dest);
  };

  const openRoomFromChats = (room: LobbyRoom) => {
    if (chatFilter === "oga" || chatFilter === "race" || chatFilter === "word_rush") {
      navigateToRoom(chatFilter, room.slug);
      return;
    }
    if (room.latestMessage) {
      navigateToRoom(inferMessageMode(room.latestMessage), room.slug);
      return;
    }
    if (room.activeOga) {
      navigateToRoom("oga", room.slug);
    } else if (room.activeWordRush) {
      navigateToRoom("word_rush", room.slug);
    } else if (room.activeRace) {
      navigateToRoom("race", room.slug);
    } else {
      navigateToRoom("oga", room.slug);
    }
  };

  if (loading || !user) {
    return (
      <div aria-label="Loading arena" className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="skeleton-shimmer h-8 w-28 rounded-xl" />
          <div className="flex items-center gap-2">
            <div className="skeleton-shimmer h-10 w-10 rounded-full" />
            <div className="skeleton-shimmer h-10 w-24 rounded-full" />
          </div>
        </div>
        <div className="skeleton-shimmer h-11 w-full rounded-full" />
        <div className="grid grid-cols-2 gap-3">
          <div className="skeleton-shimmer h-[238px] rounded-[24px]" />
          <div className="skeleton-shimmer h-[238px] rounded-[24px]" />
        </div>
        <div className="skeleton-shimmer h-[230px] rounded-[24px]" />
      </div>
    );
  }

  const liveOgaRooms = rooms.filter((r) => r.activeOga?.status === "active");
  const featuredOga = featuredLiveRoom?.activeOga ?? null;
  const featuredEndsMs = featuredOga?.question_ends_at
    ? Date.parse(featuredOga.question_ends_at)
    : 0;
  const featuredSecsLeft = featuredEndsMs
    ? Math.max(0, Math.ceil((featuredEndsMs - nowMs) / 1000))
    : null;
  const featuredRingPct =
    featuredSecsLeft != null ? Math.max(0, Math.min(100, (featuredSecsLeft / 20) * 100)) : 0;
  const featuredWatchers = featuredLiveRoom
    ? watcherCounts[featuredLiveRoom.id] || 0
    : 0;

  const liveOgaCount = rooms.filter((r) => Boolean(r.activeOga)).length;
  const liveRaceCount = rooms.filter((r) => Boolean(r.activeRace)).length;
  const liveWrCount = rooms.filter((r) => Boolean(r.activeWordRush)).length;
  const ogaRoomCount = rooms.filter((r) => r.mode !== "type").length;
  const raceRoomCount = rooms.filter((r) => r.mode !== "mcq").length;

  const getModeData = (room: LobbyRoom, filter: "all" | GameMode) => {
    if (filter === "oga") {
      const latest = room.latestOga ?? null;
      const unread = getEffectiveUnread(room.id, "oga", room.unreadOga ?? 0, latest?.created_at);
      const live = Boolean(room.activeOga);
      const preview = room.activeOga
        ? `Oga Bot: ${shortHandle(room.activeOga.player_handle)} is on Q${room.activeOga.q_index} for ${room.activeOga.points} pts`
        : latest
          ? `${shortHandle(latest.handle)}: ${latest.body}`
          : "No Oga Pass Oga messages yet.";
      return { latest, unread, live, preview };
    }
    if (filter === "race") {
      const latest = room.latestRace ?? null;
      const unread = getEffectiveUnread(room.id, "race", room.unreadRace ?? 0, latest?.created_at);
      const live = Boolean(room.activeRace);
      const preview = latest
        ? `${shortHandle(latest.handle)}: ${latest.body}`
        : "No Speed Race messages yet.";
      return { latest, unread, live, preview };
    }
    if (filter === "word_rush") {
      const latest = room.latestWordRush ?? null;
      const unread = getEffectiveUnread(
        room.id,
        "word_rush",
        room.unreadWordRush ?? 0,
        latest?.created_at
      );
      const live = Boolean(room.activeWordRush);
      const preview = room.activeWordRush
        ? `Word Rush · Round ${room.activeWordRush.round_number} of ${room.activeWordRush.total_rounds}`
        : latest
          ? `${shortHandle(latest.handle)}: ${latest.body}`
          : "No Word Rush messages yet.";
      return { latest, unread, live, preview };
    }
    const latest = room.latestMessage ?? null;
    const unread =
      getEffectiveUnread(room.id, "oga", room.unreadOga ?? 0, room.latestOga?.created_at) +
      getEffectiveUnread(room.id, "race", room.unreadRace ?? 0, room.latestRace?.created_at) +
      getEffectiveUnread(
        room.id,
        "word_rush",
        room.unreadWordRush ?? 0,
        room.latestWordRush?.created_at
      );
    const live = isRoomLive(room);
    const preview = room.activeOga
      ? `Oga · ${shortHandle(room.activeOga.player_handle)} is on Q${room.activeOga.q_index} for ${room.activeOga.points} pts`
      : room.activeWordRush
        ? `Word Rush · Round ${room.activeWordRush.round_number} of ${room.activeWordRush.total_rounds}`
        : latest
          ? `${modeShortLabel(inferMessageMode(latest))} · ${shortHandle(latest.handle)}: ${latest.body}`
          : "Seat is free. Start a game.";
    return { latest, unread, live, preview };
  };

  const filteredChatRooms = rooms
    .filter((r) => {
      if (chatFilter === "all") return true;
      if (chatFilter === "oga") return Boolean(r.activeOga) || r.mode !== "type";
      if (chatFilter === "race") return Boolean(r.activeRace) || r.mode !== "mcq";
      return true;
    })
    .sort((a, b) => {
      const da = getModeData(a, chatFilter);
      const db = getModeData(b, chatFilter);
      if (da.live !== db.live) return Number(db.live) - Number(da.live);
      const ta = da.latest?.created_at ? Date.parse(da.latest.created_at) : 0;
      const tb = db.latest?.created_at ? Date.parse(db.latest.created_at) : 0;
      return tb - ta;
    });

  const pickerCategories = [
    "All",
    ...Array.from(new Set(rooms.map((r) => r.category).filter(Boolean))),
  ];
  const activePickerCat = pickerCategories.includes(pickerCat) ? pickerCat : "All";
  const pickerRooms = [...rooms]
    .filter(
      (r) =>
        activePickerCat === "All" ||
        r.category.toLowerCase() === activePickerCat.toLowerCase()
    )
    .sort((a, b) => Number(isRoomLive(b)) - Number(isRoomLive(a)));

  const topThree = weeklyLeaders.slice(0, 3);
  const podiumOrder =
    topThree.length === 3
      ? [
          {
            rank: 2,
            entry: topThree[1],
            barClass: "h-20 border border-hairline bg-chip text-ink",
          },
          { rank: 1, entry: topThree[0], barClass: "h-28 bg-accent text-on-accent" },
          {
            rank: 3,
            entry: topThree[2],
            barClass: "h-16 border border-hairline bg-paper text-ink",
          },
        ]
      : topThree.map((entry, idx) => ({
          rank: idx + 1,
          entry,
          barClass:
            idx === 0
              ? "h-24 bg-accent text-on-accent"
              : idx === 1
                ? "h-20 border border-hairline bg-chip text-ink"
                : "h-16 border border-hairline bg-paper text-ink",
        }));

  return (
    <div className="space-y-4">
      <header className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          {showBackButton && (
            <Link
              href="/?tab=arena"
              aria-label="Back"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-hairline bg-surface-raised text-ink active:scale-95"
            >
              <HugeiconsIcon icon={ArrowLeft01Icon} size={18} />
            </Link>
          )}
          <h1 className="font-display text-[30px] leading-none font-extrabold tracking-tight text-ink">
            Arena
          </h1>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={(e) => {
              const next = isDark ? "light" : "dark";
              triggerHaptic("tap", haptics);
              applyThemePreview(next, e.currentTarget);
              void updateProfile({ theme: next });
            }}
            aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
            title={isDark ? "Light mode" : "Dark mode"}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-hairline bg-surface-raised text-ink shadow-xs transition-colors hover:bg-chip active:scale-95"
          >
            {isDark ? (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
              </svg>
            ) : (
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
              </svg>
            )}
          </button>
          {username ? (
            <button
              type="button"
              onClick={() => openHandleSheet(null)}
              aria-label={`Your handle is @${username}. Edit`}
              className="inline-flex min-h-10 max-w-[180px] shrink-0 items-center gap-1 rounded-full border border-hairline bg-surface-raised px-3.5 text-xs font-extrabold text-ink shadow-xs transition-colors hover:bg-chip active:scale-95"
            >
              <span className="truncate">@{username}</span>
              <span className="shrink-0 text-muted-ink">· Edit</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => openHandleSheet(null)}
              className="min-h-10 shrink-0 rounded-full bg-accent px-4 text-xs font-extrabold text-on-accent active:scale-95"
            >
              Claim @handle
            </button>
          )}
        </div>
      </header>

      <div
        role="group"
        aria-label="Arena view"
        className="relative isolate grid grid-cols-2 rounded-full bg-chip p-1"
      >
        {(
          [
            { id: "games", label: "Games" },
            { id: "chats", label: "Chats" },
          ] as const
        ).map((item) => {
          const active = lobbyTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={active}
              onClick={() => {
                if (active) return;
                triggerHaptic("tap", haptics);
                setLobbyTab(item.id);
              }}
              className={`relative z-10 min-h-10 rounded-full px-3 text-xs font-extrabold transition-colors duration-200 ${
                active ? "text-paper" : "text-muted-ink hover:text-ink"
              }`}
            >
              {active && (
                <motion.span
                  layoutId="arena-lobby-tab-pill"
                  transition={
                    reduceMotion
                      ? { duration: 0 }
                      : { type: "spring", stiffness: 460, damping: 36, mass: 0.75 }
                  }
                  className="pointer-events-none absolute inset-0 -z-10 rounded-full bg-ink shadow-xs"
                />
              )}
              {item.label}
            </button>
          );
        })}
      </div>

      {!username && (
        <section
          data-squircle
          className="rounded-[22px] bg-accent p-4 text-on-accent"
        >
          <h2 className="font-display text-lg leading-tight font-extrabold">
            Claim your @handle to join in
          </h2>
          <p className="mt-1 text-xs font-semibold">
            Your name in live matches and the weekly leaderboard.
          </p>
          <button
            type="button"
            onClick={() => openHandleSheet(null)}
            className="mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-paper text-xs font-extrabold text-ink active:scale-[0.98]"
          >
            Claim my @handle
            <HugeiconsIcon icon={ArrowRight01Icon} size={16} />
          </button>
        </section>
      )}

      {status === "loading" && (
        <div
          aria-label="Loading arena"
          className={lobbyTab === "games" ? "space-y-4" : "space-y-4"}
        >
          {lobbyTab === "games" ? (
            <>
              <div className="skeleton-shimmer h-6 w-36 rounded-lg" />
              <div className="grid grid-cols-2 gap-3">
                <div className="skeleton-shimmer h-[238px] rounded-[24px]" />
                <div className="skeleton-shimmer h-[238px] rounded-[24px]" />
              </div>
              <div className="skeleton-shimmer h-[230px] rounded-[24px]" />
              <div className="skeleton-shimmer h-[170px] rounded-[24px]" />
            </>
          ) : (
            <>
              <div className="flex gap-3 overflow-hidden">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="flex w-[64px] shrink-0 flex-col items-center gap-1.5">
                    <div className="skeleton-shimmer h-14 w-14 rounded-full" />
                    <div className="skeleton-shimmer h-2.5 w-11 rounded-full" />
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="skeleton-shimmer h-[58px] rounded-[18px]" />
                ))}
              </div>
              <div className="space-y-2.5 pt-1">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="flex items-center gap-3 rounded-[16px] px-1 py-2">
                    <div className="skeleton-shimmer h-12 w-12 shrink-0 rounded-full" />
                    <div className="flex-1 space-y-2">
                      <div className="skeleton-shimmer h-3.5 w-2/5 rounded-full" />
                      <div className="skeleton-shimmer h-3 w-4/5 rounded-full" />
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {status === "error" && (
        <div
          role="alert"
          data-squircle
          className="rounded-[20px] border border-hairline bg-surface-raised p-5 text-center"
        >
          <p className="text-sm font-bold text-ink">
            Could not load Arena right now. Check your connection.
          </p>
          <button
            type="button"
            onClick={() => {
              setStatus("loading");
              void loadSummary();
            }}
            className="mt-3 min-h-11 rounded-full bg-accent px-6 text-xs font-extrabold text-on-accent"
          >
            Try again
          </button>
        </div>
      )}

      {status === "ready" && lobbyTab === "games" && (
        <div className="space-y-5">
          {featuredLiveRoom && featuredOga && (
            <section
              data-squircle
              className="relative overflow-hidden rounded-[26px] bg-card-strong p-4 text-white shadow-lg"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -top-14 -right-12 h-44 w-44 rounded-full opacity-55 blur-3xl"
                style={{ backgroundColor: "var(--accent)" }}
              />
              <div className="relative space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-accent px-2.5 py-1 text-[10px] font-extrabold tracking-wide text-on-accent uppercase">
                    <span className="h-1.5 w-1.5 rounded-full bg-current motion-safe:animate-pulse" />
                    LIVE
                  </span>
                  <span className="truncate text-[11px] font-bold text-white/85">
                    {featuredLiveRoom.name}
                    {featuredWatchers > 0
                      ? ` · ${featuredWatchers} watching`
                      : ""}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <h2 className="truncate font-display text-2xl leading-tight font-extrabold">
                      {shortHandle(featuredOga.player_handle)} is on fire
                    </h2>
                    <p className="mt-0.5 text-xs font-semibold text-white/75">
                      Question {featuredOga.q_index} · playing for{" "}
                      {featuredOga.points} pts
                    </p>
                  </div>
                  <div className="relative flex h-16 w-16 shrink-0 items-center justify-center">
                    <svg className="h-16 w-16 -rotate-90" viewBox="0 0 64 64">
                      <circle
                        cx="32"
                        cy="32"
                        r="26"
                        fill="none"
                        stroke="rgba(255,255,255,0.16)"
                        strokeWidth="5"
                      />
                      <circle
                        cx="32"
                        cy="32"
                        r="26"
                        fill="none"
                        stroke="var(--accent)"
                        strokeWidth="5"
                        strokeLinecap="round"
                        strokeDasharray={163.36}
                        strokeDashoffset={
                          163.36 * (1 - featuredRingPct / 100)
                        }
                        style={{ transition: "stroke-dashoffset 450ms linear" }}
                      />
                    </svg>
                    <span className="absolute font-display text-lg font-extrabold tabular-nums">
                      {featuredSecsLeft ?? "--"}
                    </span>
                  </div>
                </div>

                <div
                  aria-label={`Question ${featuredOga.q_index} of 20`}
                  className="flex h-4 items-center gap-[3px]"
                >
                  {Array.from({ length: 20 }, (_, i) => {
                    const isCheckpoint = CHECKPOINTS.has(i);
                    const passed = i < featuredOga.q_index - 1;
                    const current = i === featuredOga.q_index - 1;
                    return (
                      <span
                        key={i}
                        className={`flex-1 rounded-[2px] transition-colors ${
                          isCheckpoint ? "h-4" : "h-2"
                        } ${
                          current
                            ? "bg-white"
                            : passed
                              ? "bg-accent"
                              : "bg-white/25"
                        }`}
                      />
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => navigateToRoom("oga", featuredLiveRoom.slug)}
                  className="min-h-12 w-full rounded-full bg-white text-sm font-extrabold text-[#14130F] shadow-sm transition-transform active:scale-[0.98]"
                >
                  Watch and vote
                </button>
              </div>
            </section>
          )}

          <section className="space-y-3 pb-2">
            <h2 className="font-display text-xl font-extrabold tracking-tight text-ink">
              Pick your battle
            </h2>
            <div className="grid grid-cols-2 gap-3 pb-2">
              <div
                data-squircle
                style={{
                  backgroundColor: "#E8202E",
                  color: "#FFFFFF",
                  boxShadow: "0 8px 0 rgba(28, 27, 25, 0.25)",
                }}
                className="flex min-h-[238px] flex-col justify-between overflow-hidden rounded-[24px] p-4"
              >
                <div>
                  <OgaPassOgaArt className="mb-2 h-[78px] w-full" />
                  <h3 className="font-display text-[20px] leading-[1.08] font-extrabold">
                    Oga Pass Oga
                  </h3>
                  <p className="mt-1.5 text-[11.5px] leading-snug font-semibold text-white/90">
                    20 questions. One seat.
                  </p>
                  <p className="mt-2 text-[10px] font-extrabold text-white/85">
                    Take turns
                  </p>
                </div>
                <div className="mt-3 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic("tap", haptics);
                      setPickerMode("oga");
                    }}
                    className="min-h-10 flex-1 rounded-full bg-white text-xs font-extrabold text-[#14130F] active:scale-95"
                  >
                    Play
                  </button>
                  <button
                    type="button"
                    aria-label="How to play Oga Pass Oga"
                    onClick={() => setHowToMode("oga")}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/60 text-sm font-extrabold text-white active:scale-95"
                  >
                    ?
                  </button>
                </div>
              </div>

              <div
                data-squircle
                style={{
                  backgroundColor: "#00C2FF",
                  color: "#14130F",
                  boxShadow: "0 8px 0 rgba(28, 27, 25, 0.25)",
                }}
                className="flex min-h-[238px] flex-col justify-between overflow-hidden rounded-[24px] p-4"
              >
                <div>
                  <SpeedRaceArt className="mb-2 h-[78px] w-full" />
                  <h3 className="font-display text-[20px] leading-[1.08] font-extrabold">
                    Speed Race
                  </h3>
                  <p className="mt-1.5 text-[11.5px] leading-snug font-semibold text-[#14130F]/85">
                    Fastest correct answer wins.
                  </p>
                  <p className="mt-2 text-[10px] font-extrabold text-[#14130F]/80">
                    Everyone at once
                  </p>
                </div>
                <div className="mt-3 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic("tap", haptics);
                      setPickerMode("race");
                    }}
                    className="min-h-10 flex-1 rounded-full bg-white text-xs font-extrabold text-[#14130F] active:scale-95"
                  >
                    Play
                  </button>
                  <button
                    type="button"
                    aria-label="How to play Speed Race"
                    onClick={() => setHowToMode("race")}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#14130F]/45 text-sm font-extrabold text-[#14130F] active:scale-95"
                  >
                    ?
                  </button>
                </div>
              </div>
            </div>

            <div
              data-squircle
              style={{
                backgroundColor: "#FFC83D",
                color: "#14130F",
                boxShadow: "0 8px 0 rgba(28, 27, 25, 0.25)",
              }}
              className="overflow-hidden rounded-[24px] p-4"
            >
              <WordRushArt className="mb-2 h-[112px] w-full" />
              <h3 className="font-display text-[21px] leading-tight font-extrabold">
                Word Rush
              </h3>
              <p className="mt-1 text-xs font-semibold text-[#14130F]/85">
                Clue, first letter, blanks. Beat the clock.
              </p>
              <p className="mt-1.5 text-[10.5px] font-extrabold text-[#14130F]/75">
                NEW · 15 rounds · 30s each
              </p>
              <div className="mt-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic("tap", haptics);
                    setPickerMode("word_rush");
                  }}
                  className="min-h-11 flex-1 rounded-full bg-white text-xs font-extrabold text-[#14130F] active:scale-[0.98]"
                >
                  Play
                </button>
                <button
                  type="button"
                  aria-label="How to play Word Rush"
                  onClick={() => setHowToMode("word_rush")}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#14130F]/45 text-sm font-extrabold text-[#14130F] active:scale-95"
                >
                  ?
                </button>
              </div>
            </div>
          </section>

          {topThree.length > 0 && (
            <section
              data-squircle
              className="overflow-hidden rounded-[24px] border border-hairline bg-surface-raised p-4"
            >
              <div className="mb-4 flex items-center justify-between gap-2">
                <h2 className="font-display text-lg font-extrabold text-ink">
                  This week&apos;s Ogas
                </h2>
                <button
                  type="button"
                  onClick={() => setLeadersOpen(true)}
                  className="rounded-full bg-chip px-3.5 py-1.5 text-[11px] font-bold text-ink hover:bg-accent-tint"
                >
                  See all
                </button>
              </div>
              <div className="flex items-end justify-center gap-2.5">
                {podiumOrder.map((slot) => (
                  <div
                    key={slot.entry.user_id}
                    className="flex flex-1 flex-col items-center"
                  >
                    <span
                      className={`mb-1 flex h-10 w-10 items-center justify-center rounded-full font-display text-sm font-extrabold ${
                        slot.rank === 1
                          ? "bg-accent text-on-accent"
                          : "border border-hairline bg-chip text-ink"
                      }`}
                    >
                      {initialChar(slot.entry.handle)}
                    </span>
                    <span className="mb-1.5 max-w-[84px] truncate text-[11px] font-bold text-ink">
                      {shortHandle(slot.entry.handle)}
                    </span>
                    <div
                      className={`flex w-full flex-col items-center justify-center rounded-[16px] px-1 ${slot.barClass}`}
                    >
                      <span className="font-display text-lg leading-none font-extrabold tabular-nums">
                        {slot.rank}
                      </span>
                      <span className="mt-1 text-[10px] font-bold opacity-90 tabular-nums">
                        {slot.entry.points} pts
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {status === "ready" && lobbyTab === "chats" && (
        <div className="space-y-4">
          {(liveOgaRooms.length > 0 || weeklyLeaders.length > 0) && (
            <div className="no-scrollbar -mx-5 flex gap-3 overflow-x-auto px-5 pb-1">
              {liveOgaRooms.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => navigateToRoom("oga", r.slug)}
                  className="flex w-[64px] shrink-0 flex-col items-center gap-1"
                >
                  <span className="flex h-14 w-14 items-center justify-center rounded-full border-[2.5px] border-accent p-0.5">
                    <span className="flex h-full w-full items-center justify-center rounded-full bg-card-strong font-display text-sm font-extrabold text-white">
                      {initialChar(r.activeOga?.player_handle)}
                    </span>
                  </span>
                  <span className="w-full truncate text-center text-[10.5px] font-bold text-ink">
                    {shortHandle(r.activeOga?.player_handle)} · Q
                    {r.activeOga?.q_index}
                  </span>
                </button>
              ))}
              {weeklyLeaders.length > 0 && (
                <button
                  type="button"
                  onClick={() => setLeadersOpen(true)}
                  className="flex w-[68px] shrink-0 flex-col items-center gap-1"
                >
                  <span className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-hairline p-0.5">
                    <span className="flex h-full w-full items-center justify-center rounded-full bg-card-strong font-display text-xs font-extrabold text-white">
                      #1
                    </span>
                  </span>
                  <span className="w-full truncate text-center text-[10.5px] font-bold text-muted-ink">
                    Top players
                  </span>
                </button>
              )}
            </div>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            {(
              [
                {
                  id: "all",
                  label: "All games",
                  sub: `${rooms.length} ${rooms.length === 1 ? "room" : "rooms"}`,
                  icon: GameController02Icon,
                  bg: isDark ? "#2E2B25" : "#14130F",
                  fg: "#FFFFFF",
                },
                {
                  id: "oga",
                  label: "Oga Pass Oga",
                  sub:
                    liveOgaCount > 0
                      ? `${liveOgaCount} live now`
                      : `${ogaRoomCount} ${ogaRoomCount === 1 ? "room" : "rooms"}`,
                  icon: Stairs01Icon,
                  bg: "#E8202E",
                  fg: "#FFFFFF",
                },
                {
                  id: "race",
                  label: "Speed Race",
                  sub:
                    liveRaceCount > 0
                      ? `${liveRaceCount} live now`
                      : `${raceRoomCount} ${raceRoomCount === 1 ? "room" : "rooms"}`,
                  icon: FlashIcon,
                  bg: "#00C2FF",
                  fg: "#14130F",
                },
                {
                  id: "word_rush",
                  label: "Word Rush",
                  sub:
                    liveWrCount > 0
                      ? `${liveWrCount} live now`
                      : `${rooms.length} ${rooms.length === 1 ? "room" : "rooms"}`,
                  icon: TextSquareIcon,
                  bg: "#FFC83D",
                  fg: "#14130F",
                },
              ] as const
            ).map((f) => {
              const active = chatFilter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    triggerHaptic("tap", haptics);
                    setChatFilter(f.id);
                  }}
                  style={{
                    backgroundColor: f.bg,
                    color: f.fg,
                    outline: active
                      ? isDark
                        ? "2.5px solid #FFFFFF"
                        : "2.5px solid #14130F"
                      : "none",
                    outlineOffset: active ? "3px" : undefined,
                  }}
                  className={`flex min-h-[58px] items-center gap-2.5 rounded-[18px] px-3.5 py-2.5 text-left shadow-sm transition-all active:scale-[0.97] ${
                    active
                      ? "opacity-100"
                      : isDark && f.id === "all"
                        ? "border border-white/15 opacity-75 hover:opacity-100"
                        : "opacity-75 hover:opacity-100"
                  }`}
                >
                  <span aria-hidden="true" className="flex shrink-0 items-center justify-center">
                    <HugeiconsIcon icon={f.icon} size={22} strokeWidth={2} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-display text-[13px] leading-tight font-extrabold">
                      {f.label}
                    </span>
                    <span className="mt-0.5 block truncate text-[10.5px] leading-none font-semibold opacity-85">
                      {f.sub}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={chatFilter}
              initial={reduceMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? undefined : { opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            >
              {filteredChatRooms.length === 0 ? (
                <p className="py-10 text-center text-xs font-semibold text-muted-ink">
                  No rooms match this filter yet.
                </p>
              ) : (
                <ul className="divide-y divide-hairline">
                  {filteredChatRooms.map((room) => {
                    const badge = ROOM_BADGES[room.slug] || {
                      short: room.category.slice(0, 3).toUpperCase(),
                      bg: "#1C1B19",
                    };
                    const { latest, unread, live, preview } = getModeData(room, chatFilter);
                    return (
                      <li key={room.id}>
                        <button
                          type="button"
                          onClick={() => openRoomFromChats(room)}
                          className="flex w-full items-center gap-3 py-3 text-left transition-opacity active:opacity-75"
                        >
                          <span
                            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full font-display text-xs font-extrabold text-white shadow-xs"
                            style={{ backgroundColor: badge.bg }}
                          >
                            {badge.short}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center gap-1.5">
                              <span className="truncate font-display text-[15px] font-extrabold text-ink">
                                {room.name}
                              </span>
                              {room.is_pro_only && (
                                <span className="shrink-0 rounded bg-ink px-1.5 py-0.5 text-[9px] font-extrabold text-paper">
                                  PRO
                                </span>
                              )}
                            </span>
                            <span className="mt-0.5 block truncate text-xs text-muted-ink">
                              {preview}
                            </span>
                          </span>
                          <span className="flex shrink-0 flex-col items-end gap-1">
                            <span
                              className={`text-[10.5px] font-extrabold tabular-nums ${
                                live ? "text-accent" : "text-muted-ink"
                              }`}
                            >
                              {live
                                ? "LIVE"
                                : formatRelTime(latest?.created_at)}
                            </span>
                            {unread > 0 && (
                              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1.5 text-[10px] font-extrabold text-on-accent tabular-nums">
                                {unread > 99 ? "99+" : unread}
                              </span>
                            )}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </motion.div>
          </AnimatePresence>

          <div className="flex items-center justify-between gap-3 pt-2">
            <Link
              href="/support"
              className="inline-flex min-h-11 items-center justify-center rounded-full border border-hairline bg-surface-raised px-5 text-xs font-bold text-ink hover:bg-chip"
            >
              Request a room
            </Link>
            <button
              type="button"
              onClick={() => {
                triggerHaptic("tap", haptics);
                setLobbyTab("games");
              }}
              className="inline-flex min-h-11 items-center justify-center rounded-full bg-accent px-5 text-xs font-extrabold text-on-accent shadow-sm active:scale-95"
            >
              + Start a game
            </button>
          </div>
        </div>
      )}

      {typeof document !== "undefined" &&
        createPortal(
          <>
            <AnimatePresence>
              {pickerMode && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setPickerMode(null)}
                  className="fixed inset-0 z-[60] flex items-end justify-center bg-black/50 px-3 pt-3 pb-[92px] sm:items-center sm:pb-4"
                >
                  <motion.div
                    initial={reduceMotion ? false : { y: 40, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={reduceMotion ? undefined : { y: 40, opacity: 0 }}
                    onClick={(e) => e.stopPropagation()}
                    data-squircle
                    className="max-h-[76dvh] w-full max-w-md space-y-3 overflow-y-auto rounded-[24px] border border-hairline bg-paper p-4 shadow-xl"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="font-display text-lg font-extrabold text-ink">
                        {pickerMode === "oga"
                          ? "Pick a room · Oga Pass Oga"
                          : pickerMode === "word_rush"
                            ? "Pick a room · Word Rush"
                            : "Pick a room · Speed Race"}
                      </h2>
                      <button
                        type="button"
                        onClick={() => setPickerMode(null)}
                        aria-label="Close room picker"
                        className="flex h-8 w-8 items-center justify-center rounded-full bg-chip text-ink"
                      >
                        <HugeiconsIcon icon={Cancel01Icon} size={16} />
                      </button>
                    </div>

                    {pickerCategories.length > 2 && (
                      <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
                        {pickerCategories.map((cat) => (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => setPickerCat(cat)}
                            className={`min-h-8 shrink-0 rounded-full border px-3 text-[11px] font-bold ${
                              activePickerCat === cat
                                ? "border-ink bg-ink text-paper"
                                : "border-hairline bg-surface-raised text-ink"
                            }`}
                          >
                            {cat}
                          </button>
                        ))}
                      </div>
                    )}

                    <ul className="space-y-2">
                      {pickerRooms.map((room) => {
                        const badge = ROOM_BADGES[room.slug] || {
                          short: room.category.slice(0, 3).toUpperCase(),
                          bg: "#1C1B19",
                        };
                        const live = isRoomLive(room);
                        return (
                          <li key={room.id}>
                            <button
                              type="button"
                              onClick={() => navigateToRoom(pickerMode, room.slug)}
                              className="flex w-full items-center gap-3 rounded-[16px] border border-hairline bg-surface-raised p-3 text-left transition-colors hover:border-ink/25 active:scale-[0.98]"
                            >
                              <span
                                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-display text-[11px] font-extrabold text-white"
                                style={{ backgroundColor: badge.bg }}
                              >
                                {badge.short}
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="flex items-center gap-1.5">
                                  <span className="truncate font-display text-sm font-extrabold text-ink">
                                    {room.name}
                                  </span>
                                  {live && (
                                    <span className="rounded-full bg-accent px-1.5 py-0.5 text-[9px] font-extrabold text-on-accent">
                                      LIVE
                                    </span>
                                  )}
                                  {room.is_pro_only && (
                                    <span className="rounded bg-ink px-1.5 py-0.5 text-[9px] font-extrabold text-paper">
                                      PRO
                                    </span>
                                  )}
                                </span>
                                <span className="block truncate text-[11px] text-muted-ink">
                                  {room.description}
                                </span>
                              </span>
                              <HugeiconsIcon
                                icon={ArrowRight01Icon}
                                size={16}
                                className="shrink-0 text-muted-ink"
                              />
                            </button>
                          </li>
                        );
                      })}
                    </ul>

                    <Link
                      href="/support"
                      className="flex min-h-10 w-full items-center justify-center rounded-full border border-hairline bg-surface text-xs font-bold text-ink"
                    >
                      Request a room
                    </Link>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>

            <AnimatePresence>
              {howToMode && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setHowToMode(null)}
                  className="fixed inset-0 z-[60] flex items-end justify-center bg-black/50 px-3 pt-3 pb-[92px] sm:items-center sm:pb-4"
                >
                  <motion.div
                    initial={reduceMotion ? false : { y: 30, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={reduceMotion ? undefined : { y: 30, opacity: 0 }}
                    onClick={(e) => e.stopPropagation()}
                    data-squircle
                    className="w-full max-w-md space-y-3 rounded-[24px] border border-hairline bg-paper p-5 shadow-xl"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="font-display text-lg font-extrabold text-ink">
                        {GAME_HOW_TO[howToMode].title}
                      </h2>
                      <button
                        type="button"
                        onClick={() => setHowToMode(null)}
                        aria-label="Close"
                        className="flex h-8 w-8 items-center justify-center rounded-full bg-chip text-ink"
                      >
                        <HugeiconsIcon icon={Cancel01Icon} size={16} />
                      </button>
                    </div>
                    <ul className="space-y-2 text-xs leading-relaxed text-muted-ink">
                      {GAME_HOW_TO[howToMode].points.map((pt, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent-tint text-[10px] font-extrabold text-ink">
                            {i + 1}
                          </span>
                          <span className="font-semibold text-ink/90">{pt}</span>
                        </li>
                      ))}
                    </ul>
                    <button
                      type="button"
                      onClick={() => {
                        const m = howToMode;
                        setHowToMode(null);
                        setPickerMode(m);
                      }}
                      className="min-h-11 w-full rounded-full bg-accent text-xs font-extrabold text-on-accent"
                    >
                      Pick a room &amp; play
                    </button>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>

            <AnimatePresence>
              {leadersOpen && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setLeadersOpen(false)}
                  className="fixed inset-0 z-[60] flex items-end justify-center bg-black/50 px-3 pt-3 pb-[92px] sm:items-center sm:pb-4"
                >
                  <motion.div
                    initial={reduceMotion ? false : { y: 30, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={reduceMotion ? undefined : { y: 30, opacity: 0 }}
                    onClick={(e) => e.stopPropagation()}
                    data-squircle
                    className="max-h-[72dvh] w-full max-w-md space-y-3 overflow-y-auto rounded-[24px] border border-hairline bg-paper p-5 shadow-xl"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="font-display text-lg font-extrabold text-ink">
                        This week&apos;s Ogas
                      </h2>
                      <button
                        type="button"
                        onClick={() => setLeadersOpen(false)}
                        aria-label="Close leaderboard"
                        className="flex h-8 w-8 items-center justify-center rounded-full bg-chip text-ink"
                      >
                        <HugeiconsIcon icon={Cancel01Icon} size={16} />
                      </button>
                    </div>
                    <ul className="divide-y divide-hairline">
                      {weeklyLeaders.map((l, i) => (
                        <li
                          key={l.user_id}
                          className="flex items-center justify-between py-2.5 text-sm"
                        >
                          <span className="flex items-center gap-2.5">
                            <span className="w-5 font-display text-xs font-extrabold text-muted-ink tabular-nums">
                              #{i + 1}
                            </span>
                            <span className="font-bold text-ink">{l.handle}</span>
                          </span>
                          <span className="font-display text-xs font-extrabold text-accent tabular-nums">
                            {l.points} pts
                          </span>
                        </li>
                      ))}
                    </ul>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
          </>,
          document.body
        )}

      <HandleSheet
        open={sheetOpen}
        initial={username || (profile?.preferred_name ?? "").slice(0, 14)}
        token={session?.access_token}
        submitLabel={pendingRoute ? "Save and enter" : "Save handle"}
        onClose={() => setSheetOpen(false)}
        onSaved={async () => {
          await refreshProfile();
          setSheetOpen(false);
          if (pendingRoute) {
            const dest = pendingRoute;
            setPendingRoute(null);
            setPickerMode(null);
            router.push(dest);
          }
        }}
      />
    </div>
  );
}
