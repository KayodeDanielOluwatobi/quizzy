"use client";

import { motion, useReducedMotion } from "framer-motion";
import { ChemText } from "@/components/ChemText";
import { LETTERS, type ArenaMessage } from "./types";

// Messages saved before this redesign carry no answer in meta, so read the body.
function parseWinner(msg: ArenaMessage) {
  const match = msg.body.match(/^(.*?) got it first in ([\d.]+)s! \(\+10 pts\)\s*([\s\S]*)$/);
  return {
    handle: msg.meta?.winner_handle ?? match?.[1] ?? "Someone",
    time: msg.meta?.winner_ms != null ? (msg.meta.winner_ms / 1000).toFixed(1) : match?.[2],
    answer: msg.meta?.answer,
    explanation: msg.meta?.explanation ?? match?.[3] ?? "",
    points: msg.meta?.points ?? 10,
    xp: msg.meta?.xp ?? 10,
  };
}

function parseTimeout(msg: ArenaMessage) {
  if (msg.meta?.answer) return { answer: msg.meta.answer, explanation: msg.meta.explanation ?? "" };
  const match = msg.body.match(/^Time's up! Answer: (.*?)\.(?:\s+([\s\S]*))?$/);
  return {
    answer: match?.[1],
    explanation: match?.[2] ?? (match ? "" : msg.body),
  };
}

const initial = (handle: string) => Array.from(handle.replace(/^@/, ""))[0]?.toUpperCase() ?? "?";

export function ChatFeed({ messages, myId, myHandle }: { messages: ArenaMessage[]; myId: string; myHandle: string }) {
  const reduceMotion = useReducedMotion();

  if (messages.length === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center px-6 text-center">
        <p className="font-display text-lg font-extrabold">The room is quiet</p>
        <p className="mt-1 text-xs text-muted-ink">Be the first to answer. Your guess shows up here.</p>
      </div>
    );
  }

  return (
    <ol className="space-y-2.5">
      {messages.map((msg) => {
        let content: React.ReactNode;

        if (msg.kind === "bot_winner") {
          const w = parseWinner(msg);
          const mine = w.handle === myHandle;
          content = (
            <motion.div
              initial={reduceMotion ? false : { scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 380, damping: 18 }}
              className="overflow-hidden rounded-[20px] border-2 border-accent bg-accent-tint"
            >
              <div className="flex items-center gap-2.5 bg-accent px-3.5 py-2.5 text-on-accent">
                <span aria-hidden="true" className="text-2xl">🏆</span>
                <div className="min-w-0 flex-1">
                  <p className="font-display text-sm font-extrabold break-all">{mine ? "You won the round!" : `${w.handle} won the round!`}</p>
                  {w.time && <p className="text-[11px] font-bold tabular-nums">First in {w.time}s</p>}
                </div>
                <p className="shrink-0 text-right font-display text-sm leading-tight font-extrabold tabular-nums">
                  +{w.points} pts<br />+{w.xp} XP
                </p>
              </div>
              <div className="arena-chem px-3.5 py-2.5 text-xs leading-relaxed">
                {w.answer && <p className="mb-1 text-sm font-extrabold">Answer: <ChemText text={w.answer} /></p>}
                <ChemText text={w.explanation} />
              </div>
            </motion.div>
          );
        } else if (msg.kind === "bot_timeout") {
          const t = parseTimeout(msg);
          content = (
            <div className="arena-chem rounded-[18px] border border-dashed border-danger bg-danger-tint px-3.5 py-2.5 text-xs leading-relaxed">
              <p className="font-display text-sm font-extrabold text-danger">⏰ Time up, nobody got it</p>
              {t.answer && <p className="mt-1 text-sm font-extrabold">Answer: <ChemText text={t.answer} /></p>}
              {t.explanation && <p className="mt-0.5"><ChemText text={t.explanation} /></p>}
            </div>
          );
        } else if (msg.kind === "bot_question") {
          content = (
            <div className="arena-chem rounded-[18px] border border-hairline border-l-4 border-l-accent bg-surface-raised px-3.5 py-2.5">
              <p className="arena-accent-ink text-[11px] font-extrabold">Sability Bot asked</p>
              <p className="mt-0.5 text-sm font-bold"><ChemText text={msg.body} /></p>
              {msg.meta?.options && (
                <ul className="mt-1.5 flex flex-wrap gap-1.5">
                  {msg.meta.options.slice(0, 4).map((o, i) => (
                    <li key={i} className="max-w-full rounded-lg bg-chip px-2 py-1 text-[11px] font-semibold">
                      {LETTERS[i]}. <ChemText text={o} />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        } else if (msg.user_id === myId) {
          content = (
            <div className="ml-auto w-fit max-w-[82%] rounded-[18px] rounded-br-md bg-accent px-3.5 py-2 text-on-accent">
              <p className="text-[11px] font-extrabold">You</p>
              <p className="text-sm font-semibold break-words">{msg.body}</p>
            </div>
          );
        } else {
          content = (
            <div className="flex items-end gap-2">
              <span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-chip font-display text-xs font-extrabold">
                {initial(msg.handle)}
              </span>
              <div className="max-w-[78%] rounded-[18px] rounded-bl-md border border-hairline bg-surface-raised px-3.5 py-2">
                <p className="arena-accent-ink text-[11px] font-extrabold break-all">{msg.handle}</p>
                <p className="text-sm font-semibold break-words">{msg.body}</p>
              </div>
            </div>
          );
        }

        return <li key={msg.id}>{content}</li>;
      })}
    </ol>
  );
}
