"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowLeft01Icon,
  ArrowRight01Icon,
  Loading03Icon,
  UserGroupIcon,
} from "@hugeicons/core-free-icons";
import { useAuth } from "@/components/AuthProvider";
import { CourseIcon } from "@/components/CourseIcon";
import { HandleSheet } from "@/components/arenas/HandleSheet";
import { type ArenaRoom } from "@/components/arenas/types";
import { supabase } from "@/lib/supabase";
import { triggerHaptic } from "@/lib/haptics";

const CATEGORIES = ["All", "General", "Science", "English", "University"];

const ROOM_ICONS: Record<string, { icon: string; badge: string }> = {
  "general-knowledge": { icon: "/icons/courses/arena-gk.webp", badge: "GK" },
  "physics-lab": { icon: "/icons/courses/jamb-phy.webp", badge: "PHY" },
  "chemistry-clash": { icon: "/icons/courses/jamb-chm.webp", badge: "CHM" },
  "english-lexis": { icon: "/icons/courses/jamb-eng.webp", badge: "ENG" },
  "biology-sprint": { icon: "/icons/courses/jamb-bio.webp", badge: "BIO" },
  "futa-biochem": { icon: "/icons/courses/bch-301.webp", badge: "BCH" },
};

interface ActiveOgaRow {
  room_id: string;
  player_handle: string | null;
  q_index: number;
  points: number;
  status: string;
}

export function ArenaLobbyView({ showBackButton = false }: { showBackButton?: boolean }) {
  const router = useRouter();
  const { user, session, profile, loading, refreshProfile } = useAuth();
  const reduceMotion = useReducedMotion();
  const [rooms, setRooms] = useState<ArenaRoom[]>([]);
  const [activeOga, setActiveOga] = useState<Record<string, ActiveOgaRow>>({});
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [category, setCategory] = useState("All");
  const [arenaMode, setArenaMode] = useState<"oga" | "race">("oga");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [pendingSlug, setPendingSlug] = useState<string | null>(null);

  const haptics = Boolean(profile?.haptics_enabled);
  const username = profile?.username;

  const loadRooms = useCallback(() => {
    return Promise.all([
      supabase
        .from("arena_rooms")
        .select("id, slug, name, description, category, mode, track_scope, is_pro_only")
        .order("created_at", { ascending: true }),
      supabase
        .from("arena_oga_sessions")
        .select("room_id, player_handle, q_index, points, status")
        .eq("status", "active"),
    ]).then(([roomRes, ogaRes]) => {
      if (roomRes.error) return setStatus("error");
      setRooms((roomRes.data || []) as ArenaRoom[]);
      const map: Record<string, ActiveOgaRow> = {};
      for (const row of (ogaRes.data || []) as ActiveOgaRow[]) {
        map[row.room_id] = row;
      }
      setActiveOga(map);
      setStatus("ready");
    });
  }, []);

  useEffect(() => {
    void loadRooms();
  }, [loadRooms]);

  // Live "who is playing" updates in the lobby
  useEffect(() => {
    if (!user?.id) return;
    const channel = supabase
      .channel("arena-lobby-oga-status")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "arena_oga_sessions" },
        () => {
          void supabase
            .from("arena_oga_sessions")
            .select("room_id, player_handle, q_index, points, status")
            .eq("status", "active")
            .then(({ data }) => {
              const map: Record<string, ActiveOgaRow> = {};
              for (const row of (data || []) as ActiveOgaRow[]) {
                map[row.room_id] = row;
              }
              setActiveOga(map);
            });
        }
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [user?.id]);

  const openSheet = (slug: string | null) => {
    triggerHaptic("tap", haptics);
    setPendingSlug(slug);
    setSheetOpen(true);
  };

  const openRoom = (room: ArenaRoom) => {
    triggerHaptic("tap", haptics);
    if (!username) return openSheet(room.slug);
    router.push(arenaMode === "oga" ? `/arenas/oga/${room.slug}` : `/arenas/${room.slug}`);
  };

  if (loading || !user) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <HugeiconsIcon icon={Loading03Icon} size={28} className="animate-spin text-accent" />
      </div>
    );
  }

  const userTrack = profile?.study_track || "university";
  const trackRooms = rooms.filter(
    (r) => r.track_scope === "all" || r.track_scope === userTrack
  );
  const availableCategories = [
    "All",
    ...CATEGORIES.slice(1).filter((cat) =>
      trackRooms.some((r) => r.category.toLowerCase() === cat.toLowerCase())
    ),
  ];
  const activeCategory = availableCategories.includes(category) ? category : "All";
  const visible =
    activeCategory === "All"
      ? trackRooms
      : trackRooms.filter(
          (r) => r.category.toLowerCase() === activeCategory.toLowerCase()
        );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        {showBackButton ? (
          <Link
            href="/?tab=arena"
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-hairline bg-surface-raised px-5 py-2.5 text-sm font-bold text-ink shadow-xs transition-colors hover:bg-chip active:scale-95"
          >
            <HugeiconsIcon icon={ArrowLeft01Icon} size={18} strokeWidth={2.1} />
            <span>Back</span>
          </Link>
        ) : (
          <p className="flex items-center gap-2 text-xs font-extrabold text-muted-ink">
            <span aria-hidden="true" className="h-2 w-2 animate-pulse rounded-full bg-accent" />
            Live Arena
          </p>
        )}
        {username && (
          <button
            type="button"
            onClick={() => openSheet(null)}
            aria-label={`Your handle is @${username}. Change it`}
            className="flex min-h-10 min-w-0 items-center gap-2 rounded-full border border-accent bg-accent-tint pr-3 pl-1"
          >
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent font-display text-xs font-extrabold text-on-accent">
              @
            </span>
            <span className="truncate text-xs font-extrabold text-ink">{username}</span>
            <span className="shrink-0 text-[10px] font-bold text-muted-ink">Edit</span>
          </button>
        )}
      </div>

      <header>
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-ink">
          Quiz Arenas
        </h1>
        <p className="mt-1 text-xs leading-relaxed text-muted-ink">
          {arenaMode === "oga"
            ? "Oga Pass Oga: 20 graded questions, 20s each, checkpoints at Q4, Q9, Q14 & Q19. Watch, chat, vote, or join the queue."
            : "Speed Race: group fast-type battle. Unlimited tries, first right answer takes +10 pts."}
        </p>
      </header>

      {/* Mode Switcher */}
      <div
        role="group"
        aria-label="Arena mode"
        className="relative isolate grid grid-cols-2 rounded-full bg-chip p-1"
      >
        {(
          [
            { id: "oga", label: "Oga Pass Oga" },
            { id: "race", label: "Speed Race" },
          ] as const
        ).map((tab) => {
          const active = arenaMode === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              aria-pressed={active}
              onClick={() => {
                if (active) return;
                triggerHaptic("tap", haptics);
                setArenaMode(tab.id);
              }}
              className={`relative z-10 min-h-10 rounded-full px-3 text-xs font-extrabold transition-colors duration-200 ${
                active ? "text-paper" : "text-muted-ink hover:text-ink"
              }`}
            >
              {active && (
                <motion.span
                  layoutId="arena-mode-pill"
                  transition={
                    reduceMotion
                      ? { duration: 0 }
                      : { type: "spring", stiffness: 460, damping: 36, mass: 0.75 }
                  }
                  className="pointer-events-none absolute inset-0 -z-10 rounded-full bg-ink shadow-xs"
                />
              )}
              {tab.label}
            </button>
          );
        })}
      </div>

      {!username && (
        <motion.section
          initial={reduceMotion ? false : { y: 10, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ type: "spring", stiffness: 320, damping: 24 }}
          data-squircle className="rounded-[20px] bg-accent p-4 text-on-accent"
        >
          <h2 className="font-display text-lg leading-tight font-extrabold">
            Claim your @handle to join in
          </h2>
          <p className="mt-1 text-xs font-semibold">
            Your name on the chat and leaderboard, like @tobi_phy🔥
          </p>
          <button
            type="button"
            onClick={() => openSheet(null)}
            className="mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-paper text-xs font-extrabold text-ink active:scale-[0.98]"
          >
            Claim my @handle
            <HugeiconsIcon icon={ArrowRight01Icon} size={16} />
          </button>
        </motion.section>
      )}

      {availableCategories.length > 2 && (
        <div
          role="group"
          aria-label="Room categories"
          className="no-scrollbar -mx-5 flex scroll-px-5 gap-2 overflow-x-auto px-5"
        >
          {availableCategories.map((cat) => (
            <button
              key={cat}
              type="button"
              aria-pressed={activeCategory === cat}
              onClick={() => setCategory(cat)}
              className={`min-h-10 shrink-0 rounded-full border px-3.5 text-xs font-bold transition-colors ${
                activeCategory === cat
                  ? "border-ink bg-ink text-paper"
                  : "border-hairline bg-surface-raised text-ink"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      )}

      {status === "loading" && (
        <div aria-label="Loading rooms" className="space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="skeleton-shimmer h-24 rounded-[18px]" />
          ))}
        </div>
      )}

      {status === "error" && (
        <div
          role="alert"
          data-squircle className="rounded-[18px] border border-hairline bg-surface-raised p-5 text-center"
        >
          <p className="text-sm font-bold text-ink">Rooms did not load. Check your data.</p>
          <button
            type="button"
            onClick={() => {
              setStatus("loading");
              void loadRooms();
            }}
            className="mt-3 min-h-11 rounded-full bg-accent px-6 text-xs font-extrabold text-on-accent"
          >
            Try again
          </button>
        </div>
      )}

      {status === "ready" && visible.length === 0 && (
        <p className="py-8 text-center text-xs text-muted-ink">
          No rooms here yet. Request one below.
        </p>
      )}

      <ul className="space-y-2.5">
        {visible.map((room, index) => {
          const visual = ROOM_ICONS[room.slug];
          const fallbackBadge = room.category.slice(0, 3).toUpperCase();
          const liveOga = activeOga[room.id];
          return (
            <motion.li
              key={room.id}
              initial={reduceMotion ? false : { y: 8, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: Math.min(index, 6) * 0.03 }}
            >
              <button
                type="button"
                onClick={() => openRoom(room)}
                data-squircle className="flex w-full items-center gap-3.5 rounded-[18px] border border-hairline bg-surface-raised p-3.5 text-left shadow-xs transition-colors hover:border-ink/25 active:scale-[0.98]"
              >
                <CourseIcon
                  icon={visual?.icon}
                  deptBadge={visual?.badge ?? fallbackBadge}
                  alt={room.name}
                  size="md"
                />
                <span className="min-w-0 flex-1">
                  <span className="flex items-start justify-between gap-2">
                    <span className="font-display text-[15px] leading-tight font-extrabold text-ink">
                      {room.name}
                    </span>
                    {room.is_pro_only && (
                      <span className="shrink-0 rounded-md bg-ink px-1.5 py-0.5 text-[10px] font-extrabold text-paper">
                        PRO
                      </span>
                    )}
                  </span>
                  <span className="mt-0.5 block text-xs leading-snug text-muted-ink">
                    {arenaMode === "oga" && liveOga?.player_handle
                      ? `${liveOga.player_handle} is playing · Q${liveOga.q_index}/20 · ${liveOga.points} pts`
                      : arenaMode === "oga"
                        ? "Open turn · Step up to play"
                        : room.description}
                  </span>
                  <span className="mt-1.5 flex flex-wrap gap-1.5 text-[10.5px] font-bold">
                    <span
                      className={`rounded-full px-2 py-0.5 ${
                        arenaMode === "oga" && liveOga?.player_handle
                          ? "bg-accent text-on-accent"
                          : "bg-accent-tint text-ink"
                      }`}
                    >
                      {arenaMode === "oga"
                        ? liveOga?.player_handle
                          ? "Live turn"
                          : "Oga Pass Oga"
                        : "Speed Race"}
                    </span>
                    <span className="rounded-full bg-chip px-2 py-0.5 text-muted-ink">
                      {room.category}
                    </span>
                  </span>
                </span>
                <HugeiconsIcon icon={ArrowRight01Icon} size={18} className="shrink-0 text-muted-ink" />
              </button>
            </motion.li>
          );
        })}
      </ul>

      <div data-squircle className="flex items-center justify-between gap-3 rounded-[18px] border border-hairline bg-surface px-4 py-3 text-xs">
        <span className="flex items-center gap-2 font-semibold text-muted-ink">
          <HugeiconsIcon icon={UserGroupIcon} size={18} />
          Want a room for your course?
        </span>
        <Link href="/support" className="flex shrink-0 items-center font-extrabold text-ink underline">
          Request it
        </Link>
      </div>

      <HandleSheet
        open={sheetOpen}
        initial={username || (profile?.preferred_name ?? "").slice(0, 14)}
        token={session?.access_token}
        submitLabel={pendingSlug ? "Save and enter" : "Save handle"}
        onClose={() => setSheetOpen(false)}
        onSaved={async () => {
          await refreshProfile();
          setSheetOpen(false);
          if (pendingSlug) {
            router.push(
              arenaMode === "oga" ? `/arenas/oga/${pendingSlug}` : `/arenas/${pendingSlug}`
            );
          }
        }}
      />
    </div>
  );
}
