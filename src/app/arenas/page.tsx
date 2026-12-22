"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowRight01Icon,
  Loading03Icon,
  SparklesIcon,
  UserGroupIcon,
} from "@hugeicons/core-free-icons";
import { useAuth } from "@/components/AuthProvider";
import { LegalBackButton } from "@/components/LegalBackButton";
import { supabase } from "@/lib/supabase";
import { triggerHaptic } from "@/lib/haptics";

interface ArenaRoom {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: string;
  mode: "type" | "mcq" | "mixed";
  track_scope: string;
  is_pro_only: boolean;
}

const MODE_LABELS: Record<ArenaRoom["mode"], string> = {
  type: "Fast-Type",
  mcq: "Speed MCQ",
  mixed: "Mixed",
};

export default function ArenasLobbyPage() {
  const router = useRouter();
  const { user, session, profile, loading, refreshProfile } = useAuth();
  const [rooms, setRooms] = useState<ArenaRoom[]>([]);
  const [fetching, setFetching] = useState(true);
  const [category, setCategory] = useState<string>("All");

  const [handleModalOpen, setHandleModalOpen] = useState(false);
  const [handleInput, setHandleInput] = useState("");
  const [handleError, setHandleError] = useState<string | null>(null);
  const [savingHandle, setSavingHandle] = useState(false);
  const [pendingSlug, setPendingSlug] = useState<string | null>(null);

  const haptics = Boolean(profile?.haptics_enabled);

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/");
    }
  }, [loading, user, router]);

  useEffect(() => {
    let active = true;
    supabase
      .from("arena_rooms")
      .select("id, slug, name, description, category, mode, track_scope, is_pro_only")
      .order("created_at", { ascending: true })
      .then(({ data }) => {
        if (!active) return;
        setRooms((data || []) as ArenaRoom[]);
        setFetching(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const categories = ["All", "General", "Science", "English", "University"];
  const filteredRooms =
    category === "All"
      ? rooms
      : rooms.filter((r) => r.category.toLowerCase() === category.toLowerCase());

  const handleOpenRoom = (room: ArenaRoom) => {
    triggerHaptic("tap", haptics);
    if (!profile?.username) {
      setPendingSlug(room.slug);
      setHandleInput(
        (profile?.preferred_name || "")
          .toLowerCase()
          .replace(/[^a-z0-9_]/g, "")
          .slice(0, 14)
      );
      setHandleError(null);
      setHandleModalOpen(true);
      return;
    }
    router.push(`/arenas/${room.slug}`);
  };

  const handleSaveHandle = async () => {
    if (!session?.access_token || savingHandle) return;
    setSavingHandle(true);
    setHandleError(null);

    try {
      const res = await fetch("/api/arena/room", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ username: handleInput }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        username?: string;
      };
      if (!res.ok || !data.ok) {
        setHandleError(data.error || "Could not save handle.");
        setSavingHandle(false);
        return;
      }
      await refreshProfile();
      setHandleModalOpen(false);
      setSavingHandle(false);
      if (pendingSlug) {
        router.push(`/arenas/${pendingSlug}`);
      }
    } catch {
      setHandleError("Network error while saving handle.");
      setSavingHandle(false);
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
    <main className="min-h-[100dvh] bg-paper px-5 py-6 pb-20 text-ink">
      <div className="mx-auto w-full max-w-md space-y-5">
        <div className="flex items-center justify-between gap-3">
          <LegalBackButton />
          <button
            type="button"
            onClick={() => {
              setPendingSlug(null);
              setHandleInput(profile?.username || "");
              setHandleError(null);
              setHandleModalOpen(true);
            }}
            className="rounded-full border border-hairline bg-surface-raised px-3.5 py-2 text-xs font-extrabold text-ink"
          >
            {profile?.username ? `@${profile.username}` : "Claim @handle"}
          </button>
        </div>

        <header className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-accent-tint px-3 py-1 text-[11px] font-extrabold text-ink">
            <HugeiconsIcon icon={SparklesIcon} size={13} />
            <span>Live Knowledge Bot</span>
          </div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink">
            Quiz Arenas
          </h1>
          <p className="text-xs leading-relaxed text-muted-ink">
            Race other students live! Sability Bot drops fast-type and MCQ
            questions; first right answer scores +10 pts and XP.
          </p>
        </header>

        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
          {categories.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors ${
                  active
                    ? "border-ink bg-ink text-paper"
                    : "border-hairline bg-surface-raised text-ink"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <div className="space-y-3">
          {filteredRooms.map((room) => (
            <button
              key={room.id}
              type="button"
              onClick={() => handleOpenRoom(room)}
              className="flex w-full items-center justify-between gap-3 rounded-[18px] border border-hairline bg-surface-raised p-4 text-left transition-colors hover:border-ink/30 active:scale-[0.99]"
            >
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded-full bg-accent-tint px-2 py-0.5 text-[10px] font-extrabold text-ink">
                    {MODE_LABELS[room.mode]}
                  </span>
                  <span className="rounded-full bg-chip px-2 py-0.5 text-[10px] font-bold text-muted-ink">
                    {room.category}
                  </span>
                </div>
                <h2 className="text-sm font-extrabold text-ink">{room.name}</h2>
                <p className="text-xs leading-snug text-muted-ink">
                  {room.description}
                </p>
              </div>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-chip text-ink">
                <HugeiconsIcon icon={ArrowRight01Icon} size={18} />
              </span>
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between rounded-[16px] border border-hairline bg-surface p-4 text-xs text-muted-ink">
          <span className="inline-flex items-center gap-2 font-semibold">
            <HugeiconsIcon icon={UserGroupIcon} size={16} className="text-accent" />
            Want a room for your course?
          </span>
          <Link href="/support" className="font-bold text-ink underline">
            Request it
          </Link>
        </div>
      </div>

      {/* Claim @handle Modal */}
      <AnimatePresence>
        {handleModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !savingHandle && setHandleModalOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-5 backdrop-blur-xs"
          >
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              className="w-full max-w-sm rounded-[24px] border border-hairline bg-surface-raised p-6 text-ink shadow-xl"
            >
              <h2 className="font-display text-xl font-extrabold text-ink">
                Pick your Arena @handle
              </h2>
              <p className="mt-1 text-xs text-muted-ink">
                This unique nickname appears on the chat feed and leaderboard.
              </p>

              <div className="mt-4 flex items-center rounded-[14px] border border-hairline bg-paper px-3.5 focus-within:border-ink">
                <span className="text-sm font-extrabold text-muted-ink">@</span>
                <input
                  type="text"
                  value={handleInput}
                  onChange={(e) =>
                    setHandleInput(
                      e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, "")
                    )
                  }
                  placeholder="tobi_phy"
                  maxLength={18}
                  className="w-full bg-transparent px-1.5 py-3 text-base font-bold text-ink placeholder:text-muted-ink/60 focus:outline-none sm:text-sm"
                />
              </div>

              {handleError && (
                <p className="mt-2.5 text-xs font-semibold text-danger">
                  {handleError}
                </p>
              )}

              <div className="mt-5 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={savingHandle}
                  onClick={() => setHandleModalOpen(false)}
                  className="rounded-full bg-chip py-3 text-xs font-bold text-ink"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={savingHandle || handleInput.length < 3}
                  onClick={handleSaveHandle}
                  className="accent-transition flex items-center justify-center gap-1.5 rounded-full bg-accent py-3 text-xs font-extrabold text-on-accent disabled:opacity-45"
                >
                  {savingHandle && (
                    <HugeiconsIcon
                      icon={Loading03Icon}
                      size={14}
                      className="animate-spin"
                    />
                  )}
                  <span>{pendingSlug ? "Save & enter" : "Save"}</span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
