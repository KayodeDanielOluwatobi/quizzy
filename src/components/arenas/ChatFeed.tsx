"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ChemText } from "@/components/ChemText";
import { AnimatedEmoji } from "./AnimatedEmoji";
import { isSingleEmoji, renderBotText, renderMentionText } from "./chatHelpers";
import {
  dayKey,
  formatDayStamp,
  LETTERS,
  QUICK_REACTION_EMOJIS,
  type ArenaMessage,
  type ArenaReplyRef,
} from "./types";

function parseWinner(msg: ArenaMessage) {
  const match = msg.body.match(
    /^(.*?) got it first in ([\d.]+)s! \(\+10 pts\)\s*([\s\S]*)$/
  );
  return {
    handle: msg.meta?.winner_handle ?? match?.[1] ?? "Someone",
    time:
      msg.meta?.winner_ms != null
        ? (msg.meta.winner_ms / 1000).toFixed(1)
        : match?.[2],
    answer: msg.meta?.answer,
    explanation: msg.meta?.explanation ?? match?.[3] ?? "",
    points: msg.meta?.points ?? 10,
    xp: msg.meta?.xp ?? 10,
  };
}

function parseTimeout(msg: ArenaMessage) {
  if (msg.meta?.answer)
    return {
      answer: msg.meta.answer,
      explanation: msg.meta.explanation ?? "",
    };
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

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fall through to textarea copy
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

const SENDER_COLORS = [
  "text-emerald-600 dark:text-emerald-400",
  "text-sky-600 dark:text-sky-400",
  "text-amber-600 dark:text-amber-400",
  "text-rose-600 dark:text-rose-400",
  "text-violet-600 dark:text-violet-400",
  "text-teal-600 dark:text-teal-400",
] as const;

const AVATAR_BG = [
  "bg-emerald-600",
  "bg-sky-600",
  "bg-amber-600",
  "bg-rose-600",
  "bg-violet-600",
  "bg-teal-600",
] as const;

function hashHandle(handle: string) {
  let hash = 0;
  for (let i = 0; i < handle.length; i++) {
    hash = (hash * 31 + handle.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

function senderColorClass(handle: string) {
  return SENDER_COLORS[hashHandle(handle) % SENDER_COLORS.length];
}

function avatarBgClass(handle: string) {
  return AVATAR_BG[hashHandle(handle) % AVATAR_BG.length];
}

function handleInitial(handle: string) {
  const clean = handle.replace(/^@+/, "").trim();
  return Array.from(clean)[0]?.toUpperCase() || "S";
}

function isBotKind(kind: string) {
  return (
    kind === "bot_question" ||
    kind === "bot_winner" ||
    kind === "bot_timeout" ||
    kind === "bot_banter"
  );
}

function hasVisibleReactions(msg: ArenaMessage) {
  const r = msg.meta?.reactions;
  if (!r) return false;
  return Object.values(r).some((users) => Array.isArray(users) && users.length > 0);
}

function BotHeader() {
  return (
    <div className="mb-0.5 flex items-center gap-1.5">
      <span className="arena-accent-ink text-[11.5px] font-extrabold">
        Sability Bot
      </span>
      <span className="rounded bg-accent-tint px-1 py-px text-[9px] font-extrabold tracking-wide text-ink uppercase">
        Bot
      </span>
    </div>
  );
}

function SenderAvatar({
  isBot,
  handle,
  visible,
}: {
  isBot: boolean;
  handle: string;
  visible: boolean;
}) {
  if (!visible) {
    return <span aria-hidden="true" className="w-[26px] shrink-0" />;
  }
  if (isBot) {
    return (
      <span
        aria-hidden="true"
        className="mt-0.5 flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full border border-accent/40 bg-card-strong text-[11px] font-extrabold text-white shadow-xs"
      >
        S
      </span>
    );
  }
  return (
    <span
      aria-hidden="true"
      className={`mt-0.5 flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full text-[11px] font-extrabold text-white shadow-xs ${avatarBgClass(handle)}`}
    >
      {handleInitial(handle)}
    </span>
  );
}

function ReplyArrowIcon({ size = 14 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.3"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polyline points="9 17 4 12 9 7" />
      <path d="M20 18v-2a4 4 0 0 0-4-4H4" />
    </svg>
  );
}

function ReplyQuote({
  reply,
  onMine,
  onJump,
}: {
  reply: ArenaReplyRef;
  onMine: boolean;
  onJump?: (id: string) => void;
}) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onJump?.(reply.id);
      }}
      className={`mb-1 flex w-full flex-col items-start rounded-lg border-l-[3px] px-2 py-1 text-left transition-opacity hover:opacity-90 ${
        onMine
          ? "border-white/80 bg-black/15 text-white"
          : "border-accent bg-chip/70 text-ink"
      }`}
    >
      <span
        className={`text-[10.5px] leading-tight font-extrabold ${
          onMine ? "text-white/95" : "arena-accent-ink"
        }`}
      >
        {reply.handle}
      </span>
      <span
        className={`line-clamp-2 text-[11.5px] leading-tight ${
          onMine ? "text-white/80" : "text-muted-ink"
        }`}
      >
        {reply.body}
      </span>
    </button>
  );
}

function ReactionRow({
  reactions,
  myId,
  alignRight,
  onToggle,
}: {
  reactions?: Record<string, string[]> | null;
  myId: string;
  alignRight: boolean;
  onToggle?: (emoji: string) => void;
}) {
  if (!reactions) return null;
  const entries = Object.entries(reactions).filter(
    ([, users]) => Array.isArray(users) && users.length > 0
  );
  if (entries.length === 0) return null;
  return (
    <div
      className={`relative z-10 -mt-2.5 flex flex-wrap gap-1 ${
        alignRight ? "justify-end pr-2" : "justify-start pl-[40px]"
      }`}
    >
      {entries.map(([emoji, users]) => {
        const mine = users.includes(myId);
        return (
          <button
            key={emoji}
            type="button"
            onClick={() => onToggle?.(emoji)}
            className={`inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 leading-none font-bold shadow-sm ring-2 ring-paper/85 transition-transform active:scale-90 ${
              mine
                ? "border-accent/60 bg-accent-tint text-ink"
                : "border-hairline bg-surface-raised text-ink"
            }`}
          >
            <AnimatedEmoji emoji={emoji} size={18} animateOnceMs={3200} />
            {users.length > 1 && (
              <span className="text-[11px] font-extrabold tabular-nums">
                {users.length}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function ChatFeed({
  messages,
  myId,
  myHandle,
  initialMessageIds,
  onRetry,
  onReply,
  onReact,
  onOpenEmojiReact,
  onCopied,
}: {
  messages: ArenaMessage[];
  myId: string;
  myHandle: string;
  initialMessageIds?: Set<string>;
  onRetry?: (msg: ArenaMessage) => void;
  onReply?: (reply: ArenaReplyRef) => void;
  onReact?: (messageId: string, emoji: string) => void;
  onOpenEmojiReact?: (messageId: string) => void;
  onCopied?: () => void;
}) {
  const reduceMotion = useReducedMotion();
  const [actionMsgId, setActionMsgId] = useState<string | null>(null);
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const [swipeState, setSwipeState] = useState<{
    id: string;
    offset: number;
  } | null>(null);

  const pressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const gestureRef = useRef<{
    id: string;
    x: number;
    y: number;
    locked: boolean;
    crossed: boolean;
    msg: ArenaMessage;
  } | null>(null);

  useEffect(() => {
    if (!highlightId) return;
    const t = setTimeout(() => setHighlightId(null), 1300);
    return () => clearTimeout(t);
  }, [highlightId]);

  useEffect(() => {
    if (!actionMsgId) return;
    const close = () => setActionMsgId(null);
    window.addEventListener("pointerdown", close);
    return () => window.removeEventListener("pointerdown", close);
  }, [actionMsgId]);

  const cancelPress = () => {
    if (pressTimerRef.current) {
      clearTimeout(pressTimerRef.current);
      pressTimerRef.current = null;
    }
  };

  const makeGestureHandlers = (msg: ArenaMessage) => {
    const canAct = !msg.id.startsWith("temp-") && !msg.id.startsWith("bc-");
    if (!canAct) return {};
    return {
      onPointerDown: (e: React.PointerEvent) => {
        if (e.button === 2) return;
        cancelPress();
        gestureRef.current = {
          id: msg.id,
          x: e.clientX,
          y: e.clientY,
          locked: false,
          crossed: false,
          msg,
        };
        pressTimerRef.current = setTimeout(() => {
          setActionMsgId(msg.id);
          pressTimerRef.current = null;
          gestureRef.current = null;
        }, 400);
      },
      onPointerMove: (e: React.PointerEvent) => {
        const g = gestureRef.current;
        if (!g || g.id !== msg.id) return;
        const dx = e.clientX - g.x;
        const dy = e.clientY - g.y;
        if (Math.abs(dx) > 8 || Math.abs(dy) > 8) {
          cancelPress();
        }
        if (!onReply) return;
        if (!g.locked) {
          if (dx > 10 && dx > Math.abs(dy) * 1.25) {
            g.locked = true;
          } else if (Math.abs(dy) > 12) {
            gestureRef.current = null;
            return;
          } else {
            return;
          }
        }
        const offset = Math.max(0, Math.min(56, dx * 0.72));
        if (offset >= 42 && !g.crossed) {
          g.crossed = true;
          try {
            navigator.vibrate?.(12);
          } catch {
            // ignore
          }
        }
        setSwipeState({ id: msg.id, offset });
      },
      onPointerUp: () => {
        cancelPress();
        const g = gestureRef.current;
        if (g && g.id === msg.id && g.locked && g.crossed && onReply) {
          onReply({
            id: g.msg.id,
            handle: g.msg.handle,
            body: g.msg.body.slice(0, 120),
          });
        }
        gestureRef.current = null;
        setSwipeState(null);
      },
      onPointerCancel: () => {
        cancelPress();
        gestureRef.current = null;
        setSwipeState(null);
      },
      onContextMenu: (e: React.MouseEvent) => {
        e.preventDefault();
        cancelPress();
        gestureRef.current = null;
        setSwipeState(null);
        setActionMsgId(msg.id);
      },
    };
  };

  const jumpToMessage = (id: string) => {
    const el = document.querySelector(`[data-msg-id="${CSS.escape(id)}"]`);
    if (el instanceof HTMLElement) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      setHighlightId(id);
    }
  };

  const renderSwipeIndicator = (msgId: string) => {
    if (!swipeState || swipeState.id !== msgId || swipeState.offset < 6) {
      return null;
    }
    const progress = Math.min(1, swipeState.offset / 42);
    return (
      <span
        aria-hidden="true"
        style={{
          opacity: progress,
          transform: `translateY(-50%) scale(${0.65 + progress * 0.35})`,
        }}
        className={`pointer-events-none absolute top-1/2 left-1 z-0 flex h-7 w-7 items-center justify-center rounded-full shadow-xs ${
          progress >= 1
            ? "bg-accent text-on-accent"
            : "bg-surface-raised text-muted-ink"
        }`}
      >
        <ReplyArrowIcon size={14} />
      </span>
    );
  };

  const renderHoverReplyBtn = (msg: ArenaMessage) => {
    if (!onReply || msg.id.startsWith("temp-") || msg.id.startsWith("bc-")) {
      return null;
    }
    return (
      <button
        type="button"
        onClick={() =>
          onReply({
            id: msg.id,
            handle: msg.handle,
            body: msg.body.slice(0, 120),
          })
        }
        aria-label="Reply to message"
        title="Reply"
        className="hidden h-7 w-7 shrink-0 items-center justify-center self-center rounded-full bg-surface-raised text-muted-ink opacity-0 shadow-xs transition-opacity hover:text-ink group-hover:opacity-100 sm:flex"
      >
        <ReplyArrowIcon size={13} />
      </button>
    );
  };

  const renderActionBar = (msg: ArenaMessage, alignRight: boolean) => {
    if (actionMsgId !== msg.id) return null;
    return (
      <div
        onPointerDown={(e) => e.stopPropagation()}
        className={`absolute -top-12 z-30 flex items-center gap-0.5 rounded-full border border-hairline bg-surface-raised px-1.5 py-1 shadow-lg ${
          alignRight ? "right-0" : "left-[32px]"
        }`}
      >
        {QUICK_REACTION_EMOJIS.map((emoji) => (
          <button
            key={emoji}
            type="button"
            onClick={() => {
              onReact?.(msg.id, emoji);
              setActionMsgId(null);
            }}
            className="flex h-8 w-8 items-center justify-center rounded-full transition-transform hover:bg-chip active:scale-90"
          >
            <AnimatedEmoji emoji={emoji} size={24} animateOnceMs={0} />
          </button>
        ))}
        {onOpenEmojiReact && (
          <button
            type="button"
            aria-label="More reactions"
            onClick={() => {
              const targetId = msg.id;
              setActionMsgId(null);
              onOpenEmojiReact(targetId);
            }}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-chip text-ink transition-transform hover:bg-accent-tint active:scale-90"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
          </button>
        )}
        <button
          type="button"
          onClick={async () => {
            const ok = await copyText(msg.body);
            setActionMsgId(null);
            if (ok) onCopied?.();
          }}
          className="ml-0.5 inline-flex items-center gap-1 rounded-full bg-chip px-2.5 py-1 text-[11px] font-extrabold text-ink hover:bg-accent-tint"
        >
          <svg
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
          </svg>
          <span>Copy</span>
        </button>
      </div>
    );
  };

  if (messages.length === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center px-6 text-center">
        <p className="font-display text-lg font-extrabold text-ink">
          The room is quiet
        </p>
        <p className="mt-1 text-xs text-muted-ink">
          Tap Start Speed Race below whenever you are ready to play.
        </p>
      </div>
    );
  }

  return (
    <ol className="flex flex-col pb-2">
      {messages.map((msg, idx) => {
        const prev = idx > 0 ? messages[idx - 1] : null;
        const currDay = dayKey(msg.created_at);
        const prevDay = prev ? dayKey(prev.created_at) : "";
        const showDayStamp = Boolean(currDay && currDay !== prevDay);
        const currIsBot = isBotKind(msg.kind);
        const prevIsBot = prev ? isBotKind(prev.kind) : false;
        const sameSender = Boolean(
          prev &&
            !showDayStamp &&
            ((currIsBot && prevIsBot) ||
              (!currIsBot &&
                !prevIsBot &&
                msg.user_id &&
                msg.user_id === prev.user_id))
        );
        const spacingClass =
          idx === 0 ? "" : showDayStamp ? "mt-2" : sameSender ? "mt-0.5" : "mt-2";
        const reactionPad = hasVisibleReactions(msg) ? "mb-2.5" : "";
        const time = formatClock(msg.created_at);
        const key = msg.clientKey ?? msg.id;
        const isExisting = Boolean(
          initialMessageIds &&
            (initialMessageIds.has(msg.id) ||
              (msg.clientKey && initialMessageIds.has(msg.clientKey)))
        );
        const bubbleAnim =
          reduceMotion || isExisting
            ? { initial: false as const }
            : {
                initial: { opacity: 0, y: 6, scale: 0.97 },
                animate: { opacity: 1, y: 0, scale: 1 },
                transition: { duration: 0.16, ease: [0.22, 1, 0.36, 1] as const },
              };
        const isHighlighted = highlightId === msg.id;
        const highlightRowClass = isHighlighted
          ? "-mx-3 px-3 py-0.5 bg-accent/25 transition-colors duration-300"
          : "-mx-3 px-3 py-0.5 bg-transparent transition-colors duration-300";
        const canReact =
          Boolean(onReact) &&
          !msg.id.startsWith("temp-") &&
          !msg.id.startsWith("bc-");
        const isSwiping = swipeState?.id === msg.id;
        const swipeStyle = isSwiping
          ? { transform: `translateX(${swipeState.offset}px)` }
          : undefined;
        const swipeTransition = isSwiping
          ? ""
          : "transition-transform duration-200 ease-out";

        const dateStampEl = showDayStamp ? (
          <div className="my-2.5 flex justify-center">
            <span className="rounded-full border border-hairline bg-surface-raised/95 px-3 py-0.5 text-[10.5px] font-bold text-muted-ink shadow-xs">
              {formatDayStamp(msg.created_at)}
            </span>
          </div>
        ) : null;

        // 1. Bot Question bubble
        if (msg.kind === "bot_question") {
          const options = Array.isArray(msg.meta?.options)
            ? msg.meta.options.slice(0, 4)
            : [];
          return (
            <motion.li
              key={key}
              data-msg-id={msg.id}
              {...bubbleAnim}
              className={`group relative ${spacingClass} ${reactionPad}`}
            >
              {dateStampEl}
              <div className={highlightRowClass}>
              {renderActionBar(msg, false)}
              {renderSwipeIndicator(msg.id)}
              <div
                {...makeGestureHandlers(msg)}
                style={swipeStyle}
                className={`relative z-10 flex touch-pan-y items-start gap-1.5 ${swipeTransition}`}
              >
                <SenderAvatar isBot handle="Sability Bot" visible={!sameSender} />
                <div
                  className={`arena-chem max-w-[84%] sm:max-w-[68%] rounded-[12px] ${
                    sameSender ? "" : "wa-bubble-in"
                  } border border-hairline bg-surface-raised px-3 py-2 text-ink shadow-xs select-none`}
                >
                  {!sameSender && <BotHeader />}
                  <p className="text-[14px] leading-snug font-bold">
                    <ChemText text={msg.body} />
                  </p>
                  {options.length > 0 && (
                    <div className="mt-1.5 space-y-0.5 border-t border-hairline/70 pt-1.5 text-[13px] leading-snug font-semibold">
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
                  <div className="mt-1 flex items-center justify-between gap-4 text-[10px] text-muted-ink">
                    <span className="font-semibold">
                      {options.length > 0
                        ? "Type A, B, C, or D"
                        : "Type your answer"}
                    </span>
                    <span className="shrink-0 tabular-nums">{time}</span>
                  </div>
                </div>
                {renderHoverReplyBtn(msg)}
              </div>
              <ReactionRow
                reactions={msg.meta?.reactions}
                myId={myId}
                alignRight={false}
                onToggle={canReact ? (e) => onReact?.(msg.id, e) : undefined}
              />
              </div>
            </motion.li>
          );
        }

        // 2. Bot Winner bubble
        if (msg.kind === "bot_winner") {
          const w = parseWinner(msg);
          const mine = w.handle === myHandle;
          return (
            <motion.li
              key={key}
              data-msg-id={msg.id}
              {...bubbleAnim}
              className={`group relative ${spacingClass} ${reactionPad}`}
            >
              {dateStampEl}
              <div className={highlightRowClass}>
              {renderActionBar(msg, false)}
              {renderSwipeIndicator(msg.id)}
              <div
                {...makeGestureHandlers(msg)}
                style={swipeStyle}
                className={`relative z-10 flex touch-pan-y items-start gap-1.5 ${swipeTransition}`}
              >
                <SenderAvatar isBot handle="Sability Bot" visible={!sameSender} />
                <div
                  className={`arena-chem max-w-[84%] sm:max-w-[68%] rounded-[12px] ${
                    sameSender ? "" : "wa-bubble-in wa-bubble-in-tint"
                  } border border-accent/35 bg-accent-tint/85 px-3 py-2 text-ink shadow-xs select-none`}
                >
                  {!sameSender && <BotHeader />}
                  <p className="text-[13.5px] leading-snug font-extrabold">
                    {mine
                      ? `🏆 You got it first${w.time ? ` in ${w.time}s` : ""}! (+${w.points} pts, +${w.xp} XP)`
                      : `🏆 ${w.handle} got it first${w.time ? ` in ${w.time}s` : ""}! (+${w.points} pts)`}
                  </p>
                  {w.answer && (
                    <p className="mt-0.5 text-[13px] font-bold">
                      Answer: <ChemText text={w.answer} />
                    </p>
                  )}
                  {w.explanation && (
                    <p className="mt-0.5 text-[12px] leading-relaxed text-ink/85">
                      <ChemText text={w.explanation} />
                    </p>
                  )}
                  <div className="mt-0.5 flex justify-end text-[10px] text-muted-ink tabular-nums">
                    {time}
                  </div>
                </div>
                {renderHoverReplyBtn(msg)}
              </div>
              <ReactionRow
                reactions={msg.meta?.reactions}
                myId={myId}
                alignRight={false}
                onToggle={canReact ? (e) => onReact?.(msg.id, e) : undefined}
              />
              </div>
            </motion.li>
          );
        }

        // 3. Bot Timeout bubble
        if (msg.kind === "bot_timeout") {
          const t = parseTimeout(msg);
          return (
            <motion.li
              key={key}
              data-msg-id={msg.id}
              {...bubbleAnim}
              className={`group relative ${spacingClass} ${reactionPad}`}
            >
              {dateStampEl}
              <div className={highlightRowClass}>
              {renderActionBar(msg, false)}
              {renderSwipeIndicator(msg.id)}
              <div
                {...makeGestureHandlers(msg)}
                style={swipeStyle}
                className={`relative z-10 flex touch-pan-y items-start gap-1.5 ${swipeTransition}`}
              >
                <SenderAvatar isBot handle="Sability Bot" visible={!sameSender} />
                <div
                  className={`arena-chem max-w-[84%] sm:max-w-[68%] rounded-[12px] ${
                    sameSender ? "" : "wa-bubble-in"
                  } border border-danger/30 bg-surface-raised px-3 py-2 text-ink shadow-xs select-none`}
                >
                  {!sameSender && <BotHeader />}
                  <p className="text-[13px] font-extrabold text-danger">
                    ⏰ Time&apos;s up! Nobody got it.
                  </p>
                  {t.answer && (
                    <p className="mt-0.5 text-[13px] font-bold">
                      Answer: <ChemText text={t.answer} />
                    </p>
                  )}
                  {t.explanation && (
                    <p className="mt-0.5 text-[12px] leading-relaxed text-ink/85">
                      <ChemText text={t.explanation} />
                    </p>
                  )}
                  <div className="mt-0.5 flex justify-end text-[10px] text-muted-ink tabular-nums">
                    {time}
                  </div>
                </div>
                {renderHoverReplyBtn(msg)}
              </div>
              <ReactionRow
                reactions={msg.meta?.reactions}
                myId={myId}
                alignRight={false}
                onToggle={canReact ? (e) => onReact?.(msg.id, e) : undefined}
              />
              </div>
            </motion.li>
          );
        }

        // 4. Bot Banter bubble
        if (msg.kind === "bot_banter") {
          return (
            <motion.li
              key={key}
              data-msg-id={msg.id}
              {...bubbleAnim}
              className={`group relative ${spacingClass} ${reactionPad}`}
            >
              {dateStampEl}
              <div className={highlightRowClass}>
              {renderActionBar(msg, false)}
              {renderSwipeIndicator(msg.id)}
              <div
                {...makeGestureHandlers(msg)}
                style={swipeStyle}
                className={`relative z-10 flex touch-pan-y items-start gap-1.5 ${swipeTransition}`}
              >
                <SenderAvatar isBot handle="Sability Bot" visible={!sameSender} />
                <div
                  className={`arena-chem max-w-[84%] sm:max-w-[68%] rounded-[12px] ${
                    sameSender ? "" : "wa-bubble-in"
                  } border border-accent/25 bg-surface-raised px-3 py-2 text-ink shadow-xs select-none`}
                >
                  {!sameSender && <BotHeader />}
                  {msg.meta?.reply_to && (
                    <ReplyQuote
                      reply={msg.meta.reply_to}
                      onMine={false}
                      onJump={jumpToMessage}
                    />
                  )}
                  <p className="text-[13.5px] leading-snug font-normal">
                    {renderBotText(msg.body)}
                  </p>
                  <div className="mt-0.5 flex justify-end text-[10px] text-muted-ink tabular-nums">
                    {time}
                  </div>
                </div>
                {renderHoverReplyBtn(msg)}
              </div>
              <ReactionRow
                reactions={msg.meta?.reactions}
                myId={myId}
                alignRight={false}
                onToggle={canReact ? (e) => onReact?.(msg.id, e) : undefined}
              />
              </div>
            </motion.li>
          );
        }

        // 5. Current user's message (right side)
        if (msg.user_id === myId) {
          const isFailed = msg.status === "failed";
          const isChecking = msg.status === "checking" || Boolean(msg.pending);
          const singleEmoji =
            !isFailed && !msg.meta?.reply_to && isSingleEmoji(msg.body);
          return (
            <motion.li
              key={key}
              data-msg-id={msg.id}
              {...bubbleAnim}
              className={`group relative ${spacingClass} ${reactionPad} flex flex-col items-end`}
            >
              {dateStampEl && <div className="w-full">{dateStampEl}</div>}
              <div className={`flex w-full flex-col items-end ${highlightRowClass}`}>
              {renderActionBar(msg, true)}
              {renderSwipeIndicator(msg.id)}
              <div
                {...makeGestureHandlers(msg)}
                style={swipeStyle}
                className={`relative z-10 flex w-full touch-pan-y items-center justify-end gap-1.5 ${swipeTransition}`}
              >
                {renderHoverReplyBtn(msg)}
                {singleEmoji ? (
                  <div className="flex flex-col items-end rounded-[16px] px-1 py-0.5 select-none">
                    <AnimatedEmoji emoji={msg.body.trim()} size={58} animateOnceMs={3600} replayOnTap />
                    <span className="mt-0.5 inline-flex items-center gap-1 rounded-full bg-surface-raised/85 px-1.5 py-0.5 text-[10px] leading-none font-semibold text-muted-ink shadow-xs tabular-nums">
                      <span>{time}</span>
                      <span
                        aria-label={isChecking ? "Sending" : "Sent"}
                        className={isChecking ? "opacity-70" : "tracking-[-0.18em]"}
                      >
                        {isChecking ? "✓" : "✓✓"}
                      </span>
                    </span>
                  </div>
                ) : (
                  <div
                    className={`max-w-[82%] sm:max-w-[65%] rounded-[12px] ${
                      sameSender ? "" : "rounded-tr-[2px]"
                    } ${
                      isFailed
                        ? "border border-danger/50 bg-danger-tint text-danger"
                        : "arena-bubble-out"
                    } px-2.5 py-1.5 shadow-xs select-none`}
                  >
                    {msg.meta?.reply_to && (
                      <ReplyQuote
                        reply={msg.meta.reply_to}
                        onMine={!isFailed}
                        onJump={jumpToMessage}
                      />
                    )}
                    <p className="text-[14px] leading-snug font-medium break-words">
                      <span>{renderMentionText(msg.body, !isFailed)}</span>
                      <span className="ml-2 inline-flex items-center gap-1 align-bottom text-[10px] leading-none opacity-85 tabular-nums">
                        <span>{time}</span>
                        {!isFailed && (
                          <span
                            aria-label={isChecking ? "Sending" : "Sent"}
                            className={
                              isChecking ? "opacity-70" : "tracking-[-0.18em]"
                            }
                          >
                            {isChecking ? "✓" : "✓✓"}
                          </span>
                        )}
                      </span>
                    </p>
                  </div>
                )}
              </div>
              <ReactionRow
                reactions={msg.meta?.reactions}
                myId={myId}
                alignRight
                onToggle={canReact ? (e) => onReact?.(msg.id, e) : undefined}
              />
              {isFailed && onRetry && (
                <button
                  type="button"
                  onClick={() => onRetry(msg)}
                  className="mt-0.5 rounded-full bg-danger-tint px-2 py-0.5 text-[10px] font-extrabold text-danger hover:underline"
                >
                  Not sent · Tap to retry
                </button>
              )}
              </div>
            </motion.li>
          );
        }

        // 6. Other students' messages (left side)
        const otherSingleEmoji = !msg.meta?.reply_to && isSingleEmoji(msg.body);
        return (
          <motion.li
            key={key}
            data-msg-id={msg.id}
            {...bubbleAnim}
            className={`group relative ${spacingClass} ${reactionPad}`}
          >
            {dateStampEl}
            <div className={highlightRowClass}>
            {renderActionBar(msg, false)}
            {renderSwipeIndicator(msg.id)}
            <div
              {...makeGestureHandlers(msg)}
              style={swipeStyle}
              className={`relative z-10 flex touch-pan-y items-start gap-1.5 ${swipeTransition}`}
            >
              <SenderAvatar
                isBot={false}
                handle={msg.handle}
                visible={!sameSender}
              />
              {otherSingleEmoji ? (
                <div className="flex flex-col items-start rounded-[16px] px-1 py-0.5 select-none">
                  {!sameSender && (
                    <p
                      className={`mb-0.5 rounded-full bg-surface-raised/85 px-2 py-0.5 text-[11px] font-extrabold shadow-xs ${senderColorClass(msg.handle)}`}
                    >
                      {msg.handle}
                    </p>
                  )}
                  <AnimatedEmoji emoji={msg.body.trim()} size={58} animateOnceMs={3600} replayOnTap />
                  <span className="mt-0.5 rounded-full bg-surface-raised/85 px-1.5 py-0.5 text-[10px] leading-none font-semibold text-muted-ink shadow-xs tabular-nums">
                    {time}
                  </span>
                </div>
              ) : (
                <div
                  className={`max-w-[78%] sm:max-w-[62%] rounded-[12px] ${
                    sameSender ? "" : "wa-bubble-in"
                  } border border-hairline bg-surface-raised px-2.5 py-1.5 text-ink shadow-xs select-none`}
                >
                  {!sameSender && (
                    <p
                      className={`mb-0.5 text-[11.5px] font-extrabold break-all ${senderColorClass(msg.handle)}`}
                    >
                      {msg.handle}
                    </p>
                  )}
                  {msg.meta?.reply_to && (
                    <ReplyQuote
                      reply={msg.meta.reply_to}
                      onMine={false}
                      onJump={jumpToMessage}
                    />
                  )}
                  <p className="text-[14px] leading-snug font-medium break-words">
                    <span>{renderMentionText(msg.body, false)}</span>
                    <span className="ml-2 inline-block align-bottom text-[10px] leading-none text-muted-ink tabular-nums">
                      {time}
                    </span>
                  </p>
                </div>
              )}
              {renderHoverReplyBtn(msg)}
            </div>
            <ReactionRow
              reactions={msg.meta?.reactions}
              myId={myId}
              alignRight={false}
              onToggle={canReact ? (e) => onReact?.(msg.id, e) : undefined}
            />
            </div>
          </motion.li>
        );
      })}
    </ol>
  );
}
