"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Copy01Icon,
  Loading03Icon,
  PlusSignIcon,
  Tick02Icon,
  UserGroupIcon,
} from "@hugeicons/core-free-icons";
import { supabase } from "@/lib/supabase";
import { StreakFlameIcon } from "@/components/StreakFlameIcon";
import { abbreviateSchoolName } from "@/lib/universities";
import { triggerHaptic } from "@/lib/haptics";
import type { UserProfile } from "@/types/quiz";

interface LeaderboardEntry {
  preferred_name: string;
  department: string;
  level: string;
  streak_count: number;
  longest_streak: number;
  xp: number;
  is_current_user: boolean;
}

interface SquadMember {
  preferred_name: string;
  streak_count: number;
  last_study_date: string | null;
  is_me: boolean;
}

interface StreakSquad {
  id: string;
  name: string;
  invite_code: string;
  created_at: string;
  members: SquadMember[];
}

interface CampusStreakHubProps {
  userId: string;
  profile: UserProfile;
  todayKey: string;
  onUpdateProfile: (patch: Partial<UserProfile>) => Promise<UserProfile | null>;
}

function generateInviteCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "SB";
  for (let i = 0; i < 4; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export function CampusStreakHub({
  userId,
  profile,
  todayKey,
  onUpdateProfile,
}: CampusStreakHubProps) {
  const [activeTab, setActiveTab] = useState<"campus" | "squads">("campus");
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [loadingLb, setLoadingLb] = useState(false);

  const [squads, setSquads] = useState<StreakSquad[]>([]);
  const [loadingSquads, setLoadingSquads] = useState(false);
  const [newSquadName, setNewSquadName] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [creatingSquad, setCreatingSquad] = useState(false);
  const [joiningSquad, setJoiningSquad] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const optedIn = Boolean(profile.leaderboard_opt_in);
  const haptics = Boolean(profile.haptics_enabled);
  const schoolShort = abbreviateSchoolName(profile.school);
  const prefersReducedMotion = Boolean(useReducedMotion());

  const hasLoadedLbRef = useRef(false);
  const loadedSchoolRef = useRef(profile.school);
  const hasLoadedSquadsRef = useRef(false);

  const pillTrackRef = useRef<HTMLDivElement | null>(null);
  const campusBtnRef = useRef<HTMLButtonElement | null>(null);
  const squadsBtnRef = useRef<HTMLButtonElement | null>(null);
  const [pillRect, setPillRect] = useState<{
    x: number;
    width: number;
    ready: boolean;
  }>({ x: 0, width: 0, ready: false });

  const bodyInnerRef = useRef<HTMLDivElement | null>(null);
  const [bodyHeight, setBodyHeight] = useState<number | null>(null);

  const loadLeaderboard = useCallback(
    async (silent = false) => {
      if (loadedSchoolRef.current !== profile.school) {
        loadedSchoolRef.current = profile.school;
        hasLoadedLbRef.current = false;
      }
      if (!silent && !hasLoadedLbRef.current) {
        setLoadingLb(true);
      }
      const { data } = await supabase.rpc("get_campus_streak_leaderboard", {
        p_school: profile.school,
        p_limit: 10,
      });
      if (Array.isArray(data)) {
        setLeaderboard(data as LeaderboardEntry[]);
      }
      hasLoadedLbRef.current = true;
      setLoadingLb(false);
    },
    [profile.school]
  );

  const loadSquads = useCallback(async (silent = false) => {
    if (!silent && !hasLoadedSquadsRef.current) {
      setLoadingSquads(true);
    }
    const { data } = await supabase.rpc("get_my_streak_squads");
    if (Array.isArray(data)) {
      setSquads(data as StreakSquad[]);
    }
    hasLoadedSquadsRef.current = true;
    setLoadingSquads(false);
  }, []);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      void loadLeaderboard();
      void loadSquads();
    });
    return () => window.cancelAnimationFrame(raf);
  }, [loadLeaderboard, loadSquads]);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      if (activeTab === "campus") {
        void loadLeaderboard(true);
      } else {
        void loadSquads(true);
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, [activeTab, loadLeaderboard, loadSquads]);

  useLayoutEffect(() => {
    const track = pillTrackRef.current;
    const campusBtn = campusBtnRef.current;
    const squadsBtn = squadsBtnRef.current;
    if (!track || !campusBtn || !squadsBtn) return;

    const measure = () => {
      const btn =
        activeTab === "campus" ? campusBtnRef.current : squadsBtnRef.current;
      if (!btn) return;
      const x = btn.offsetLeft;
      const width = btn.offsetWidth;
      if (width <= 0) return;
      setPillRect((prev) =>
        prev.ready && prev.x === x && prev.width === width
          ? prev
          : { x, width, ready: true }
      );
    };

    const raf = window.requestAnimationFrame(measure);
    const ro = new ResizeObserver(measure);
    ro.observe(track);
    ro.observe(campusBtn);
    ro.observe(squadsBtn);
    return () => {
      window.cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [activeTab, schoolShort]);

  useLayoutEffect(() => {
    const el = bodyInnerRef.current;
    if (!el) return;

    const sync = (nextH: number) => {
      if (nextH <= 0) return;
      setBodyHeight((prev) =>
        prev !== null && Math.abs(prev - nextH) < 0.5 ? prev : nextH
      );
    };

    const raf = window.requestAnimationFrame(() => sync(el.offsetHeight));
    const ro = new ResizeObserver((entries) => {
      const entry = entries[0];
      const nextH = entry?.borderBoxSize?.[0]?.blockSize ?? el.offsetHeight;
      sync(nextH);
    });
    ro.observe(el);
    return () => {
      window.cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);

  const handleToggleOptIn = async () => {
    triggerHaptic("tap", haptics);
    const next = !optedIn;
    await onUpdateProfile({ leaderboard_opt_in: next });
    void loadLeaderboard();
  };

  const handleCreateSquad = async () => {
    const name = newSquadName.trim();
    if (!name || creatingSquad) return;
    triggerHaptic("tap", haptics);
    setCreatingSquad(true);
    setFeedback(null);

    const inviteCode = generateInviteCode();
    const { data: squad, error } = await supabase
      .from("streak_squads")
      .insert({
        name: name.slice(0, 40),
        invite_code: inviteCode,
        created_by: userId,
      })
      .select("id")
      .single();

    if (error || !squad?.id) {
      setFeedback("Could not create squad. Try again.");
      setCreatingSquad(false);
      return;
    }

    await supabase.from("streak_squad_members").insert({
      squad_id: squad.id,
      user_id: userId,
    });

    setNewSquadName("");
    setFeedback(`Squad created! Share code ${inviteCode}.`);
    setCreatingSquad(false);
    void loadSquads();
  };

  const handleJoinSquad = async () => {
    const code = joinCode.trim().toUpperCase();
    if (!code || joiningSquad) return;
    triggerHaptic("tap", haptics);
    setJoiningSquad(true);
    setFeedback(null);

    const { data } = await supabase.rpc("join_streak_squad_by_code", {
      p_code: code,
    });
    const res = data as { ok?: boolean; error?: string; name?: string } | null;
    if (!res?.ok) {
      setFeedback(res?.error || "Could not join squad.");
    } else {
      setJoinCode("");
      setFeedback(`Joined ${res.name || "squad"}!`);
      void loadSquads();
    }
    setJoiningSquad(false);
  };

  const handleLeaveSquad = async (squadId: string) => {
    triggerHaptic("tap", haptics);
    await supabase
      .from("streak_squad_members")
      .delete()
      .eq("squad_id", squadId)
      .eq("user_id", userId);
    void loadSquads();
  };

  const handleCopyCode = async (code: string) => {
    triggerHaptic("tap", haptics);
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      setTimeout(() => setCopiedCode(null), 1600);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <section data-squircle className="space-y-4 rounded-[18px] border border-hairline bg-surface p-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <HugeiconsIcon icon={UserGroupIcon} size={16} className="text-accent" />
          <h3 className="text-xs font-bold uppercase tracking-wider text-muted-ink">
            Streaks with friends
          </h3>
        </div>
        <div
          ref={pillTrackRef}
          className="relative isolate flex rounded-full bg-chip p-0.5 text-[11px] font-bold"
        >
          {pillRect.ready && (
            <motion.span
              aria-hidden="true"
              initial={false}
              animate={{ x: pillRect.x, width: pillRect.width }}
              transition={
                prefersReducedMotion
                  ? { duration: 0 }
                  : { type: "spring", stiffness: 460, damping: 36, mass: 0.75 }
              }
              className="pointer-events-none absolute inset-y-0.5 left-0 z-0 rounded-full bg-ink shadow-xs"
            />
          )}
          <button
            ref={campusBtnRef}
            type="button"
            onClick={() => {
              if (activeTab === "campus") return;
              triggerHaptic("tap", haptics);
              setFeedback(null);
              setActiveTab("campus");
            }}
            className={`relative z-10 flex items-center justify-center rounded-full px-3 py-1 text-center leading-tight transition-colors duration-200 ${
              activeTab === "campus"
                ? pillRect.ready
                  ? "text-paper"
                  : "bg-ink text-paper"
                : "text-muted-ink hover:text-ink"
            }`}
          >
            {schoolShort} Top 10
          </button>
          <button
            ref={squadsBtnRef}
            type="button"
            onClick={() => {
              if (activeTab === "squads") return;
              triggerHaptic("tap", haptics);
              setFeedback(null);
              setActiveTab("squads");
            }}
            className={`relative z-10 flex items-center justify-center rounded-full px-3 py-1 text-center leading-tight transition-colors duration-200 ${
              activeTab === "squads"
                ? pillRect.ready
                  ? "text-paper"
                  : "bg-ink text-paper"
                : "text-muted-ink hover:text-ink"
            }`}
          >
            Squads
          </button>
        </div>
      </div>

      <motion.div
        initial={false}
        animate={
          bodyHeight !== null && !prefersReducedMotion
            ? { height: bodyHeight }
            : { height: "auto" }
        }
        transition={{
          height: {
            type: "spring",
            stiffness: 380,
            damping: 36,
            mass: 0.8,
          },
        }}
        className="overflow-hidden"
      >
        <div ref={bodyInnerRef} className="relative">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div
              key={activeTab}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, y: -4 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            >
              {activeTab === "campus" ? (
        <div className="space-y-3">
          <button
            type="button"
            role="switch"
            aria-checked={optedIn}
            aria-label="Opt in to campus streak leaderboard"
            onClick={handleToggleOptIn}
            className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-[14px] border border-hairline bg-paper px-3.5 py-2.5 text-left transition-colors hover:bg-chip/40 active:bg-chip/60"
          >
            <div className="min-w-0">
              <p className="text-xs font-bold text-ink">
                Show my first name on {schoolShort} board
              </p>
              <p className="text-[10px] text-muted-ink">
                Opt-in only. Never shares your email or answers.
              </p>
            </div>
            <span
              aria-hidden="true"
              className={`accent-transition relative h-6 w-11 shrink-0 rounded-full border transition-colors ${
                optedIn
                  ? "border-transparent bg-accent"
                  : "border-hairline bg-chip"
              }`}
            >
              <span
                className={`absolute top-1/2 left-[3px] h-[18px] w-[18px] -translate-y-1/2 rounded-full shadow-xs transition-transform duration-200 ease-out ${
                  optedIn ? "translate-x-[18px] bg-on-accent" : "translate-x-0 bg-white"
                }`}
              />
            </span>
          </button>

          {loadingLb ? (
            <div className="flex justify-center py-6">
              <HugeiconsIcon
                icon={Loading03Icon}
                size={20}
                className="animate-spin text-accent"
              />
            </div>
          ) : leaderboard.length === 0 ? (
            <p className="py-5 text-center text-xs text-muted-ink">
              No active streaks on {schoolShort} yet. Toggle on above and light
              today&apos;s flame to claim #1!
            </p>
          ) : (
            <div className="space-y-1.5">
              {leaderboard.map((row, idx) => (
                <div
                  key={`${row.preferred_name}-${idx}`}
                  className={`flex items-center justify-between gap-3 rounded-[12px] px-3 py-2.5 ${
                    row.is_current_user
                      ? "border border-accent/35 bg-accent-tint/55"
                      : "bg-paper"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="w-5 text-center text-xs font-extrabold tabular-nums text-muted-ink">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-ink">
                        {row.preferred_name}
                        {row.is_current_user ? " (You)" : ""}
                      </p>
                      <p className="truncate text-[10px] text-muted-ink">
                        {[row.department, row.level].filter(Boolean).join(" · ")}
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 text-xs font-extrabold tabular-nums text-ink">
                    <StreakFlameIcon
                      size={16}
                      streakCount={row.streak_count}
                      lit
                    />
                    {row.streak_count}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {/* Join or Create */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div className="flex gap-1.5">
              <input
                type="text"
                value={newSquadName}
                onChange={(e) => setNewSquadName(e.target.value)}
                placeholder="New squad name..."
                maxLength={40}
                className="min-w-0 flex-1 rounded-full border border-hairline bg-paper px-3 py-2 text-base font-medium text-ink placeholder:text-muted-ink/70 focus:border-ink focus:outline-none sm:text-xs"
              />
              <button
                type="button"
                disabled={!newSquadName.trim() || creatingSquad}
                onClick={handleCreateSquad}
                aria-label="Create squad"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ink text-paper transition-opacity disabled:opacity-45"
              >
                <HugeiconsIcon
                  icon={creatingSquad ? Loading03Icon : PlusSignIcon}
                  size={15}
                  className={creatingSquad ? "animate-spin" : undefined}
                />
              </button>
            </div>

            <div className="flex gap-1.5">
              <input
                type="text"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder="Enter code (SB...)"
                maxLength={10}
                autoCapitalize="characters"
                className="min-w-0 flex-1 rounded-full border border-hairline bg-paper px-3 py-2 text-base font-semibold text-ink uppercase placeholder:normal-case placeholder:text-muted-ink/70 focus:border-ink focus:outline-none sm:text-xs"
              />
              <button
                type="button"
                disabled={!joinCode.trim() || joiningSquad}
                onClick={handleJoinSquad}
                className="shrink-0 rounded-full bg-chip px-3.5 text-xs font-extrabold text-ink transition-opacity disabled:opacity-45"
              >
                Join
              </button>
            </div>
          </div>

          {feedback && (
            <p className="rounded-[12px] bg-accent-tint/55 px-3 py-2 text-[11px] font-semibold text-ink">
              {feedback}
            </p>
          )}

          {loadingSquads ? (
            <div className="flex justify-center py-5">
              <HugeiconsIcon
                icon={Loading03Icon}
                size={20}
                className="animate-spin text-accent"
              />
            </div>
          ) : squads.length === 0 ? (
            <p className="py-4 text-center text-xs text-muted-ink">
              Form a 2 to 4 person squad with coursemates to keep each other
              accountable every day.
            </p>
          ) : (
            <div className="space-y-2.5">
              {squads.map((squad) => {
                const allLit =
                  squad.members.length > 0 &&
                  squad.members.every((m) => m.last_study_date === todayKey);
                return (
                  <div
                    key={squad.id}
                    className="space-y-2.5 rounded-[14px] border border-hairline bg-paper p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-xs font-extrabold text-ink">
                          {squad.name}
                        </p>
                        <p className="text-[10px] font-semibold text-muted-ink">
                          {squad.members.length}/4 members ·{" "}
                          {allLit ? "Everyone lit today!" : "Waiting on squad"}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopyCode(squad.invite_code)}
                        className="inline-flex shrink-0 items-center gap-1 rounded-full bg-chip px-2.5 py-1 text-[10px] font-extrabold text-ink"
                      >
                        <HugeiconsIcon
                          icon={
                            copiedCode === squad.invite_code
                              ? Tick02Icon
                              : Copy01Icon
                          }
                          size={11}
                        />
                        <span>{squad.invite_code}</span>
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {squad.members.map((m, i) => {
                        const lit = m.last_study_date === todayKey;
                        return (
                          <span
                            key={`${squad.id}-${i}`}
                            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold ${
                              lit
                                ? "border-accent/30 bg-accent-tint/45 text-ink"
                                : "border-hairline bg-surface text-muted-ink"
                            }`}
                          >
                            <StreakFlameIcon
                              size={13}
                              streakCount={m.streak_count}
                              lit={lit}
                            />
                            <span>{m.is_me ? "You" : m.preferred_name}</span>
                            <span className="tabular-nums opacity-75">
                              {m.streak_count}
                            </span>
                          </span>
                        );
                      })}
                    </div>

                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => handleLeaveSquad(squad.id)}
                        className="text-[10px] font-semibold text-muted-ink hover:text-danger"
                      >
                        Leave squad
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </motion.div>
    </section>
  );
}
