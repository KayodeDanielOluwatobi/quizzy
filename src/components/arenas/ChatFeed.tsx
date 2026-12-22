"use client";

import { motion, useReducedMotion } from "framer-motion";
import { ChemText } from "@/components/ChemText";
import { LETTERS, type ArenaMessage } from "./types";

// Messages saved before meta was added carry no structured answer, so parse body.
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

function senderColorClass(handle: string) {
  let hash = 0;
  for (let i = 0; i < handle.length; i++) {
    hash = (hash * 31 + handle.charCodeAt(i)) | 0;
  }
  return SENDER_COLORS[Math.abs(hash) % SENDER_COLORS.length];
}

const initial = (handle: string) =>
  Array.from(handle.replace(/^@/, ""))[0]?.toUpperCase() ?? "?";

function isBotKind(kind: string) {
  return kind === "bot_question" || kind === "bot_winner" || kind === "bot_timeout";
}

function BotHeader() {
  return (
    <div className="mb-1 flex items-center gap-1.5">
      <span className="arena-accent-ink text-[12px] font-extrabold">Sability Bot</span>
      <span className="rounded bg-accent-tint px-1.5 py-0.5 text-[9px] font-extrabold tracking-wide text-ink uppercase">
        Bot
      </span>
    </div>
  );
}

function BotAvatar({ visible }: { visible: boolean }) {
  if (!visible) return <span aria-hidden="true" className="h-7 w-7 shrink-0" />;
  return (
    <span
      aria-hidden="true"
      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent font-display text-[10px] font-extrabold text-on-accent"
    >
      SB
    </span>
  );
}

export function ChatFeed({
  messages,
  myId,
  myHandle,
}: {
  messages: ArenaMessage[];
  myId: string;
  myHandle: string;
}) {
  const reduceMotion = useReducedMotion();

  if (messages.length === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center px-6 text-center">
        <p className="font-display text-lg font-extrabold text-ink">The room is quiet</p>
        <p className="mt-1 text-xs text-muted-ink">
          Sability Bot will drop the next question right in this chat.
        </p>
      </div>
    );
  }

  return (
    <ol className="flex flex-col pb-2">
      {messages.map((msg, idx) => {
        const prev = idx > 0 ? messages[idx - 1] : null;
        const currIsBot = isBotKind(msg.kind);
        const prevIsBot = prev ? isBotKind(prev.kind) : false;
        const sameSender = Boolean(
          prev &&
            ((currIsBot && prevIsBot) ||
              (!currIsBot && !prevIsBot && msg.user_id && msg.user_id === prev.user_id))
        );
        const spacingClass = idx === 0 ? "" : sameSender ? "mt-1" : "mt-2.5";
        const time = formatClock(msg.created_at);

        // 1. Bot Question bubble (left side, options as plain text only)
        if (msg.kind === "bot_question") {
          const options = Array.isArray(msg.meta?.options)
            ? msg.meta.options.slice(0, 4)
            : [];
          return (
            <li key={msg.id} className={`${spacingClass} flex items-end justify-start gap-2`}>
              <BotAvatar visible={!sameSender} />
              <div
                className={`arena-chem max-w-[86%] rounded-[16px] ${
                  sameSender ? "" : "rounded-tl-[4px]"
                } border border-hairline bg-surface-raised px-3.5 py-2.5 text-ink shadow-xs`}
              >
                {!sameSender && <BotHeader />}
                <p className="text-[14px] leading-snug font-bold">
                  <ChemText text={msg.body} />
                </p>
                {options.length > 0 && (
                  <div className="mt-2 space-y-1 border-t border-hairline/70 pt-2 text-[13px] leading-snug font-semibold">
                    {options.map((opt, i) => (
                      <p key={`${msg.id}-opt-${i}`}>
                        <span className="mr-1.5 font-display font-extrabold text-muted-ink">
                          {LETTERS[i]}.
                        </span>
                        <ChemText text={opt} />
                      </p>
                    ))}
                  </div>
                )}
                <div className="mt-1.5 flex items-center justify-between gap-4 text-[10px] text-muted-ink">
                  <span className="font-semibold">
                    {options.length > 0 ? "Type A, B, C, or D" : "Type your answer"}
                  </span>
                  <span className="shrink-0 tabular-nums">{time}</span>
                </div>
              </div>
            </li>
          );
        }

        // 2. Bot Winner bubble (left side)
        if (msg.kind === "bot_winner") {
          const w = parseWinner(msg);
          const mine = w.handle === myHandle;
          return (
            <li key={msg.id} className={`${spacingClass} flex items-end justify-start gap-2`}>
              <BotAvatar visible={!sameSender} />
              <motion.div
                initial={reduceMotion ? false : { scale: 0.96, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: "spring", stiffness: 360, damping: 24 }}
                className={`arena-chem max-w-[86%] rounded-[16px] ${
                  sameSender ? "" : "rounded-tl-[4px]"
                } border border-accent/35 bg-accent-tint/70 px-3.5 py-2.5 text-ink shadow-xs`}
              >
                {!sameSender && <BotHeader />}
                <p className="text-[13.5px] leading-snug font-extrabold">
                  {mine
                    ? `🏆 You got it first${w.time ? ` in ${w.time}s` : ""}! (+${w.points} pts, +${w.xp} XP)`
                    : `🏆 ${w.handle} got it first${w.time ? ` in ${w.time}s` : ""}! (+${w.points} pts)`}
                </p>
                {w.answer && (
                  <p className="mt-1 text-[13px] font-bold">
                    Answer: <ChemText text={w.answer} />
                  </p>
                )}
                {w.explanation && (
                  <p className="mt-0.5 text-[12px] leading-relaxed text-ink/85">
                    <ChemText text={w.explanation} />
                  </p>
                )}
                <div className="mt-1 flex justify-end text-[10px] text-muted-ink tabular-nums">
                  {time}
                </div>
              </motion.div>
            </li>
          );
        }

        // 3. Bot Timeout bubble (left side)
        if (msg.kind === "bot_timeout") {
          const t = parseTimeout(msg);
          return (
            <li key={msg.id} className={`${spacingClass} flex items-end justify-start gap-2`}>
              <BotAvatar visible={!sameSender} />
              <div
                className={`arena-chem max-w-[86%] rounded-[16px] ${
                  sameSender ? "" : "rounded-tl-[4px]"
                } border border-danger/30 bg-surface-raised px-3.5 py-2.5 text-ink shadow-xs`}
              >
                {!sameSender && <BotHeader />}
                <p className="text-[13px] font-extrabold text-danger">
                  ⏰ Time&apos;s up! Nobody got it.
                </p>
                {t.answer && (
                  <p className="mt-1 text-[13px] font-bold">
                    Answer: <ChemText text={t.answer} />
                  </p>
                )}
                {t.explanation && (
                  <p className="mt-0.5 text-[12px] leading-relaxed text-ink/85">
                    <ChemText text={t.explanation} />
                  </p>
                )}
                <div className="mt-1 flex justify-end text-[10px] text-muted-ink tabular-nums">
                  {time}
                </div>
              </div>
            </li>
          );
        }

        // 4. Current user's message (ONLY bubble on the right side)
        if (msg.user_id === myId) {
          return (
            <li key={msg.id} className={`${spacingClass} flex justify-end`}>
              <div
                className={`max-w-[80%] rounded-[16px] ${
                  sameSender ? "" : "rounded-tr-[4px]"
                } bg-accent px-3 py-1.5 text-on-accent shadow-xs`}
              >
                <p className="text-[14px] leading-snug font-medium break-words">
                  <span>{msg.body}</span>
                  <span className="ml-2 inline-flex items-center gap-0.5 align-bottom text-[10px] leading-none opacity-75 tabular-nums">
                    {time}
                    <span aria-hidden="true" className="tracking-[-0.18em]">
                      ✓✓
                    </span>
                  </span>
                </p>
              </div>
            </li>
          );
        }

        // 5. Other students' messages (left side)
        return (
          <li key={msg.id} className={`${spacingClass} flex items-end justify-start gap-2`}>
            {sameSender ? (
              <span aria-hidden="true" className="h-7 w-7 shrink-0" />
            ) : (
              <span
                aria-hidden="true"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-chip font-display text-[11px] font-extrabold text-ink"
              >
                {initial(msg.handle)}
              </span>
            )}
            <div
              className={`max-w-[80%] rounded-[16px] ${
                sameSender ? "" : "rounded-tl-[4px]"
              } border border-hairline bg-surface-raised px-3 py-1.5 text-ink shadow-xs`}
            >
              {!sameSender && (
                <p className={`mb-0.5 text-[11.5px] font-extrabold break-all ${senderColorClass(msg.handle)}`}>
                  {msg.handle}
                </p>
              )}
              <p className="text-[14px] leading-snug font-medium break-words">
                <span>{msg.body}</span>
                <span className="ml-2 inline-block align-bottom text-[10px] leading-none text-muted-ink tabular-nums">
                  {time}
                </span>
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
