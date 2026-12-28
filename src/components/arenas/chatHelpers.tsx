"use client";

import type { ReactNode } from "react";

export interface MentionCandidate {
  handle: string;
  label: string;
  isBot?: boolean;
}

const EMOJI_CHAR_RE = /(?:\p{Extended_Pictographic}|\p{Regional_Indicator})/u;
const ASCII_ALNUM_RE = /[A-Za-z0-9]/;
const MENTION_SPLIT_RE = /(@[A-Za-z0-9_]{2,24})/g;
const MENTION_EXACT_RE = /^@[A-Za-z0-9_]{2,24}$/;
const MENTION_TAIL_RE = /(^|\s)@([A-Za-z0-9_]{0,24})$/;

export function isSingleEmoji(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed || trimmed.length > 16) return false;
  if (ASCII_ALNUM_RE.test(trimmed)) return false;
  if (!EMOJI_CHAR_RE.test(trimmed)) return false;
  if (typeof Intl !== "undefined" && typeof Intl.Segmenter === "function") {
    const seg = new Intl.Segmenter(undefined, { granularity: "grapheme" });
    const count = Array.from(seg.segment(trimmed)).length;
    return count === 1;
  }
  const stripped = trimmed.replace(/[\uFE0E\uFE0F\u200D]/g, "");
  return Array.from(stripped).length === 1;
}

export function renderMentionText(text: string, onMine: boolean): ReactNode {
  const parts = text.split(MENTION_SPLIT_RE);
  if (parts.length === 1) return text;
  return parts.map((part, i) => {
    if (!MENTION_EXACT_RE.test(part)) return part;
    return (
      <span
        key={`${part}-${i}`}
        className={
          onMine
            ? "rounded bg-black/20 px-1 font-extrabold text-white underline decoration-white/60 underline-offset-2"
            : "arena-accent-ink rounded bg-accent-tint px-1 font-extrabold"
        }
      >
        {part}
      </span>
    );
  });
}

const BOT_TOKEN_RE =
  /(\*\*[^*\n]+?\*\*|\*(?!\s)[^*\n]+?(?<!\s)\*|@[A-Za-z0-9_]{2,24}|\b(?:Word|Answer):\s*[A-Za-z0-9][A-Za-z0-9'\- ]{0,28}(?=[!.,\s()]|$)|\+\d+\s*(?:pts?|XP)\b|\b\d+\s*pts?\b|\b\d+[x×]\s*streak!?|\b(?:Game over!|Time's up!|Correct!|Wrong!))/gi;

function renderBotInlineMentions(text: string, keyPrefix: string): ReactNode {
  const parts = text.split(MENTION_SPLIT_RE);
  if (parts.length === 1) return text;
  return parts.map((part, i) => {
    if (!MENTION_EXACT_RE.test(part)) return part;
    return (
      <span
        key={`${keyPrefix}-m-${i}`}
        className="arena-accent-ink rounded bg-accent-tint px-1 font-extrabold"
      >
        {part}
      </span>
    );
  });
}

export function renderBotText(text: string): ReactNode {
  if (!text) return text;
  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  let matchIndex = 0;
  BOT_TOKEN_RE.lastIndex = 0;

  let m: RegExpExecArray | null;
  while ((m = BOT_TOKEN_RE.exec(text)) !== null) {
    if (m.index > lastIndex) {
      nodes.push(text.slice(lastIndex, m.index));
    }
    const token = m[0];
    const key = `bt-${matchIndex++}`;

    if (token.startsWith("**") && token.endsWith("**") && token.length > 4) {
      nodes.push(
        <strong key={key} className="font-extrabold text-ink">
          {renderBotInlineMentions(token.slice(2, -2), key)}
        </strong>
      );
    } else if (token.startsWith("*") && token.endsWith("*") && token.length > 2) {
      nodes.push(
        <em key={key} className="italic text-ink/90">
          {renderBotInlineMentions(token.slice(1, -1), key)}
        </em>
      );
    } else if (MENTION_EXACT_RE.test(token)) {
      nodes.push(
        <span
          key={key}
          className="arena-accent-ink rounded bg-accent-tint px-1 font-extrabold"
        >
          {token}
        </span>
      );
    } else if (/^(?:Word|Answer):/i.test(token)) {
      const colonIdx = token.indexOf(":");
      const label = token.slice(0, colonIdx + 1);
      const val = token.slice(colonIdx + 1).trim();
      nodes.push(
        <span key={key}>
          <em className="italic opacity-80">{label} </em>
          <strong className="font-extrabold tracking-wide text-ink">{val}</strong>
        </span>
      );
    } else {
      nodes.push(
        <strong key={key} className="font-extrabold text-ink">
          {token}
        </strong>
      );
    }
    lastIndex = m.index + token.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }
  return nodes.length > 0 ? nodes : text;
}

export function extractMentionQuery(
  text: string
): { query: string; startIndex: number } | null {
  const match = text.match(MENTION_TAIL_RE);
  if (!match) return null;
  const query = match[2].toLowerCase();
  const startIndex = text.length - match[2].length - 1;
  return { query, startIndex };
}

export function applyMention(text: string, handle: string): string {
  const cleanHandle = handle.replace(/^@+/, "").replace(/[^A-Za-z0-9_]/g, "");
  if (!cleanHandle) return text;
  const match = extractMentionQuery(text);
  if (!match) return text;
  const before = text.slice(0, match.startIndex);
  return `${before}@${cleanHandle} `.slice(0, 140);
}

export function MentionSuggestionsBar({
  suggestions,
  onPick,
}: {
  suggestions: MentionCandidate[];
  onPick: (handle: string) => void;
}) {
  if (suggestions.length === 0) return null;
  return (
    <div
      role="listbox"
      aria-label="Mention suggestions"
      className="no-scrollbar mb-1.5 flex items-center gap-1.5 overflow-x-auto px-0.5 py-0.5"
    >
      {suggestions.map((item) => (
        <button
          key={item.handle}
          type="button"
          role="option"
          aria-selected="false"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => onPick(item.handle)}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-hairline bg-surface-raised px-3 py-1.5 text-xs font-bold text-ink shadow-xs transition-colors hover:border-accent hover:bg-accent-tint active:scale-95"
        >
          <span className="arena-accent-ink font-extrabold">@{item.handle}</span>
          {item.isBot ? (
            <span className="rounded bg-accent-tint px-1.5 py-px text-[9px] font-extrabold tracking-wide text-ink uppercase">
              Bot
            </span>
          ) : item.label && item.label.toLowerCase() !== item.handle.toLowerCase() ? (
            <span className="max-w-[90px] truncate text-[10.5px] font-semibold text-muted-ink">
              {item.label}
            </span>
          ) : null}
        </button>
      ))}
    </div>
  );
}
