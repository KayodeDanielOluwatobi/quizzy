"use client";

import { motion, useReducedMotion } from "framer-motion";
import type { ArenaScore, ArenaStanding } from "./types";

const PLACES = [
  { rank: 2, medal: "🥈", height: "h-16" },
  { rank: 1, medal: "🥇", height: "h-24" },
  { rank: 3, medal: "🥉", height: "h-12" },
];
const wins = (n: number) => `${n} ${n === 1 ? "win" : "wins"}`;

interface LeaderboardProps {
  scores: ArenaScore[];
  me: ArenaStanding | null;
  myId: string;
  myHandle: string;
  onBack: () => void;
}

export function Leaderboard({ scores, me, myId, myHandle, onBack }: LeaderboardProps) {
  const reduceMotion = useReducedMotion();
  const inTopTen = scores.some((s) => s.user_id === myId);

  if (scores.length === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center px-6 text-center">
        <span aria-hidden="true" className="text-4xl">🏆</span>
        <p className="mt-2 text-sm font-bold">No wins yet. Answer the question above to take #1!</p>
        <button type="button" onClick={onBack} className="mt-4 min-h-11 rounded-full bg-accent px-5 text-sm font-extrabold text-on-accent">
          Back to chat
        </button>
      </div>
    );
  }

  const row = (rank: number, handle: string, points: number, won: number, mine: boolean, key: string) => (
    <li key={key} className={`flex min-h-12 items-center gap-3 rounded-2xl border px-3 py-2 ${mine ? "border-accent bg-accent-tint" : "border-hairline bg-surface-raised"}`}>
      <span className="w-7 text-center font-display text-sm font-extrabold text-muted-ink tabular-nums">{rank}</span>
      <span className="min-w-0 flex-1 text-sm font-extrabold break-all">
        {handle}{mine && <span className="ml-1.5 text-[11px] font-bold text-muted-ink">You</span>}
      </span>
      <span className="shrink-0 text-right leading-tight tabular-nums">
        <span className="block font-display text-sm font-extrabold">{points} pts</span>
        <span className="text-[11px] font-semibold text-muted-ink">{wins(won)}</span>
      </span>
    </li>
  );

  return (
    <div>
      <ol aria-label="Top three" className="grid grid-cols-3 items-end gap-2 pt-1">
        {PLACES.map(({ rank, medal, height }) => {
          const s = scores[rank - 1];
          const mine = s?.user_id === myId;
          return (
            <li key={rank} className="flex min-w-0 flex-col items-center text-center">
              <span aria-hidden="true" className={rank === 1 ? "text-4xl" : "text-2xl"}>{medal}</span>
              <p className="mt-1 line-clamp-2 w-full text-xs font-extrabold break-all">{s?.handle ?? "Open spot"}</p>
              <p className="text-[11px] font-semibold text-muted-ink tabular-nums">{s ? wins(s.wins) : "Take it"}</p>
              <motion.div
                initial={reduceMotion ? false : { scaleY: 0 }}
                animate={{ scaleY: 1 }}
                transition={{ type: "spring", stiffness: 260, damping: 22, delay: (3 - rank) * 0.08 }}
                className={`mt-1.5 flex w-full origin-bottom flex-col items-center justify-center rounded-t-2xl ${height} ${
                  rank === 1 ? "bg-accent text-on-accent" : "bg-accent-tint"
                } ${mine ? "ring-2 ring-ink ring-inset" : ""}`}
              >
                <span className="font-display text-lg leading-none font-extrabold tabular-nums">{s?.points ?? 0}</span>
                <span className="text-[10px] font-bold">{mine ? "You" : "pts"}</span>
              </motion.div>
            </li>
          );
        })}
      </ol>

      <ol aria-label="Ranks 4 to 10" className="mt-3 space-y-2">
        {scores.slice(3, 10).map((s, i) => row(i + 4, s.handle, s.points, s.wins, s.user_id === myId, s.user_id))}
      </ol>

      {!inTopTen && me && (
        <ol aria-label="Your position" className="mt-3 border-t border-dashed border-hairline pt-3">
          {row(me.rank, myHandle, me.points, me.wins, true, "me")}
        </ol>
      )}
    </div>
  );
}
