"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowLeft01Icon,
  ArrowRight01Icon,
  BookOpen01Icon,
  Globe02Icon,
  Idea01Icon,
  Layers01Icon,
  Loading03Icon,
  UserGroupIcon,
} from "@hugeicons/core-free-icons";
import { useAuth } from "@/components/AuthProvider";
import { HandleSheet } from "@/components/arenas/HandleSheet";
import { MODE_LABELS, type ArenaRoom } from "@/components/arenas/types";
import { supabase } from "@/lib/supabase";
import { triggerHaptic } from "@/lib/haptics";

const CATEGORIES = ["All", "General", "Science", "English", "University"];

const CATEGORY_ICONS: Record<string, typeof Globe02Icon> = {
  general: Globe02Icon,
  science: Idea01Icon,
  english: BookOpen01Icon,
  university: Layers01Icon,
};

const MODE_STYLES: Record<ArenaRoom["mode"], { glyph: string; tile: string }> = {
  type: { glyph: "Aa|", tile: "bg-accent text-on-accent" },
  mcq: { glyph: "ABCD", tile: "bg-ink text-paper" },
  mixed: { glyph: "Aa+AB", tile: "bg-accent-tint text-ink" },
};

export default function ArenasLobbyPage() {
  const router = useRouter();
  const { user, session, profile, loading, refreshProfile } = useAuth();
  const reduceMotion = useReducedMotion();
  const [rooms, setRooms] = useState<ArenaRoom[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [category, setCategory] = useState("All");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [pendingSlug, setPendingSlug] = useState<string | null>(null);

  const haptics = Boolean(profile?.haptics_enabled);
  const username = profile?.username;

  useEffect(() => {
    if (!loading && !user) router.replace("/");
  }, [loading, user, router]);

  const loadRooms = useCallback(() => {
    return supabase
      .from("arena_rooms")
      .select("id, slug, name, description, category, mode, track_scope, is_pro_only")
      .order("created_at", { ascending: true })
      .then(({ data, error }) => {
        if (error) return setStatus("error");
        setRooms((data || []) as ArenaRoom[]);
        setStatus("ready");
      });
  }, []);

  useEffect(() => {
    void loadRooms();
  }, [loadRooms]);

  const openSheet = (slug: string | null) => {
    triggerHaptic("tap", haptics);
    setPendingSlug(slug);
    setSheetOpen(true);
  };

  const openRoom = (room: ArenaRoom) => {
    if (!username) return openSheet(room.slug);
    triggerHaptic("tap", haptics);
    router.push(`/arenas/${room.slug}`);
  };

  if (loading || !user) {
    return (
      <main className="flex min-h-[100dvh] items-center justify-center bg-paper text-ink">
        <HugeiconsIcon icon={Loading03Icon} size={28} className="animate-spin text-accent" />
      </main>
    );
  }

  const visible = category === "All" ? rooms : rooms.filter((r) => r.category.toLowerCase() === category.toLowerCase());

  return (
    <main className="min-h-[100dvh] bg-paper px-4 pt-4 pb-[max(4rem,env(safe-area-inset-bottom))] text-ink">
      <div className="mx-auto w-full max-w-md space-y-4">
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-hairline bg-surface-raised px-5 py-2.5 text-sm font-bold text-ink shadow-xs transition-colors hover:bg-chip active:scale-95"
          >
            <HugeiconsIcon icon={ArrowLeft01Icon} size={18} strokeWidth={2.1} />
            <span>Back</span>
          </Link>
          {username && (
            <button
              type="button"
              onClick={() => openSheet(null)}
              aria-label={`Your handle is @${username}. Change it`}
              className="flex min-h-11 min-w-0 items-center gap-2 rounded-full border-2 border-accent bg-accent-tint pr-3.5 pl-1.5"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent font-display text-sm font-extrabold text-on-accent">@</span>
              <span className="truncate text-sm font-extrabold">{username}</span>
              <span className="shrink-0 text-[11px] font-bold text-muted-ink">Edit</span>
            </button>
          )}
        </div>

        <header>
          <p className="flex items-center gap-2 text-xs font-extrabold text-muted-ink">
            <span aria-hidden="true" className="h-2 w-2 animate-pulse rounded-full bg-accent" />
            Live now with Sability Bot
          </p>
          <h1 className="mt-1 font-display text-4xl font-extrabold tracking-tight">Quiz Arenas</h1>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-ink">
            Sability Bot asks. Everybody races. Only the first correct answer takes the points.
          </p>
          <p className="mt-2.5 flex flex-wrap gap-2 text-xs font-bold tabular-nums">
            <span className="rounded-full bg-chip px-3 py-1">+10 pts and XP a win</span>
            <span className="rounded-full bg-chip px-3 py-1">Rounds under 30s</span>
          </p>
        </header>

        {!username && (
          <motion.section
            initial={reduceMotion ? false : { y: 12, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ type: "spring", stiffness: 320, damping: 24 }}
            className="relative overflow-hidden rounded-[26px] bg-accent p-5 text-on-accent"
          >
            <span aria-hidden="true" className="pointer-events-none absolute -top-8 -right-3 font-display text-[140px] leading-none font-extrabold opacity-20">@</span>
            <h2 className="relative font-display text-2xl leading-tight font-extrabold">Claim your @handle before someone else does</h2>
            <p className="relative mt-1.5 text-sm font-semibold">Your name on the chat and the leaderboard, like @tobi_phy🔥</p>
            <button
              type="button"
              onClick={() => openSheet(null)}
              className="relative mt-4 flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-paper text-sm font-extrabold text-ink active:scale-[0.98]"
            >
              Claim my @handle
              <HugeiconsIcon icon={ArrowRight01Icon} size={18} />
            </button>
          </motion.section>
        )}

        <div role="group" aria-label="Room categories" className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              aria-pressed={category === cat}
              onClick={() => setCategory(cat)}
              className={`min-h-11 shrink-0 rounded-full border px-4 text-sm font-bold transition-colors ${
                category === cat ? "border-ink bg-ink text-paper" : "border-hairline bg-surface-raised"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {status === "loading" && (
          <div aria-label="Loading rooms" className="space-y-3">
            {[0, 1, 2].map((i) => <div key={i} className="skeleton-shimmer h-28 rounded-[22px]" />)}
          </div>
        )}

        {status === "error" && (
          <div role="alert" className="rounded-[22px] border border-hairline bg-surface-raised p-5 text-center">
            <p className="text-sm font-bold">Rooms did not load. Check your data.</p>
            <button type="button" onClick={() => { setStatus("loading"); void loadRooms(); }} className="mt-3 min-h-11 rounded-full bg-accent px-6 text-sm font-extrabold text-on-accent">
              Try again
            </button>
          </div>
        )}

        {status === "ready" && visible.length === 0 && (
          <p className="py-8 text-center text-sm text-muted-ink">No rooms here yet. Request one below.</p>
        )}

        <ul className="space-y-3">
          {visible.map((room, index) => {
            const mode = MODE_STYLES[room.mode] ?? MODE_STYLES.mixed;
            return (
              <motion.li
                key={room.id}
                initial={reduceMotion ? false : { y: 10, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: Math.min(index, 6) * 0.04 }}
              >
                <button
                  type="button"
                  onClick={() => openRoom(room)}
                  className="flex w-full items-stretch gap-3 rounded-[22px] border border-b-4 border-hairline bg-surface-raised p-3 text-left transition-[transform,border-color] hover:border-accent active:translate-y-0.5"
                >
                  <span className={`flex w-16 shrink-0 flex-col items-center justify-center gap-1.5 rounded-2xl ${mode.tile}`}>
                    <HugeiconsIcon icon={CATEGORY_ICONS[room.category.toLowerCase()] ?? Globe02Icon} size={24} strokeWidth={2} />
                    <span aria-hidden="true" className="font-display text-[11px] font-extrabold">{mode.glyph}</span>
                  </span>
                  <span className="min-w-0 flex-1 py-0.5">
                    <span className="flex items-start justify-between gap-2">
                      <span className="font-display text-base leading-tight font-extrabold">{room.name}</span>
                      {room.is_pro_only && <span className="shrink-0 rounded-md bg-ink px-1.5 py-0.5 text-[10px] font-extrabold text-paper">PRO</span>}
                    </span>
                    <span className="mt-1 block text-xs leading-snug text-muted-ink">{room.description}</span>
                    <span className="mt-2 flex flex-wrap gap-1.5 text-[11px] font-bold">
                      <span className="rounded-full bg-accent-tint px-2 py-0.5">{MODE_LABELS[room.mode]}</span>
                      <span className="rounded-full bg-chip px-2 py-0.5 text-muted-ink">{room.category}</span>
                    </span>
                  </span>
                  <HugeiconsIcon icon={ArrowRight01Icon} size={18} className="self-center text-muted-ink" />
                </button>
              </motion.li>
            );
          })}
        </ul>

        <div className="flex items-center justify-between gap-3 rounded-[20px] border border-dashed border-hairline bg-surface px-4 py-2 text-xs">
          <span className="flex items-center gap-2 font-semibold text-muted-ink">
            <HugeiconsIcon icon={UserGroupIcon} size={18} />
            Want a room for your course?
          </span>
          <Link href="/support" className="flex min-h-11 shrink-0 items-center font-extrabold underline">Request it</Link>
        </div>
      </div>

      <HandleSheet
        open={sheetOpen}
        initial={username || (profile?.preferred_name ?? "").slice(0, 14)}
        token={session?.access_token}
        submitLabel={pendingSlug ? "Save and enter" : "Save handle"}
        onClose={() => setSheetOpen(false)}
        onSaved={async () => {
          await refreshProfile();
          triggerHaptic("correct", haptics);
          setSheetOpen(false);
          if (pendingSlug) router.push(`/arenas/${pendingSlug}`);
        }}
      />
    </main>
  );
}
