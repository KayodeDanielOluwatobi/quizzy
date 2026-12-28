"use client";

import { useMemo, useState } from "react";
import { AnimatedEmoji } from "./AnimatedEmoji";

const RECENT_STORAGE_KEY = "sability_recent_emojis";
const MAX_RECENT = 16;

function readRecentEmojis(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(RECENT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((x): x is string => typeof x === "string" && x.length > 0).slice(0, MAX_RECENT);
  } catch {
    return [];
  }
}

function saveRecentEmojis(list: string[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(list.slice(0, MAX_RECENT)));
  } catch {
    // ignore storage errors
  }
}

interface EmojiCategory {
  id: string;
  label: string;
  icon: string;
  emojis: readonly { char: string; kw: string }[];
}

const CATEGORIES: readonly EmojiCategory[] = [
  {
    id: "smileys",
    label: "Smileys",
    icon: "😄",
    emojis: [
      { char: "😀", kw: "grin smile happy" },
      { char: "😄", kw: "smile happy laugh" },
      { char: "😁", kw: "grin teeth" },
      { char: "😂", kw: "laugh cry lol" },
      { char: "🤣", kw: "rofl laugh floor" },
      { char: "😊", kw: "blush warm smile" },
      { char: "😎", kw: "cool sunglasses" },
      { char: "😏", kw: "smirk" },
      { char: "🤩", kw: "star eyes wow" },
      { char: "🥳", kw: "party celebrate" },
      { char: "😭", kw: "cry sob sad" },
      { char: "😢", kw: "tear sad" },
      { char: "😤", kw: "huff steam mad" },
      { char: "😡", kw: "angry mad" },
      { char: "😱", kw: "shock scream" },
      { char: "😮", kw: "wow open mouth" },
      { char: "🤔", kw: "think hmm" },
      { char: "🤨", kw: "eyebrow suspect" },
      { char: "🙄", kw: "eye roll" },
      { char: "😬", kw: "awkward grimace" },
      { char: "😅", kw: "sweat nervous" },
      { char: "🫠", kw: "melt" },
      { char: "😴", kw: "sleep tired" },
      { char: "🤯", kw: "mind blown" },
      { char: "🥲", kw: "smile tear pain" },
      { char: "😒", kw: "unamused" },
      { char: "😑", kw: "blank" },
      { char: "🌚", kw: "dark moon shady" },
    ],
  },
  {
    id: "reactions",
    label: "React",
    icon: "🔥",
    emojis: [
      { char: "🔥", kw: "fire lit hot" },
      { char: "❤️", kw: "heart love" },
      { char: "💯", kw: "hundred perfect" },
      { char: "💀", kw: "skull dead funny" },
      { char: "⚡", kw: "fast bolt speed" },
      { char: "✨", kw: "sparkle shine" },
      { char: "💥", kw: "boom" },
      { char: "🏆", kw: "trophy win champion" },
      { char: "🥇", kw: "gold first" },
      { char: "👑", kw: "crown king oga" },
      { char: "🎯", kw: "target bullseye" },
      { char: "⭐", kw: "star" },
      { char: "💔", kw: "broken heart pain" },
      { char: "❗", kw: "exclamation" },
      { char: "❓", kw: "question" },
      { char: "✅", kw: "check correct" },
      { char: "❌", kw: "wrong cross" },
      { char: "⏰", kw: "timer clock" },
      { char: "⏳", kw: "hourglass wait" },
      { char: "🎉", kw: "confetti party" },
      { char: "🎊", kw: "celebrate" },
      { char: "🧠", kw: "brain smart" },
      { char: "👀", kw: "eyes look watch" },
      { char: "🚀", kw: "rocket fast" },
    ],
  },
  {
    id: "hands",
    label: "Hands",
    icon: "👏",
    emojis: [
      { char: "👏", kw: "clap bravo" },
      { char: "🙌", kw: "praise hands yay" },
      { char: "👍", kw: "thumbs up ok good" },
      { char: "👎", kw: "thumbs down no" },
      { char: "🤝", kw: "handshake deal" },
      { char: "🙏", kw: "pray please abeg" },
      { char: "💪", kw: "strong flex muscle" },
      { char: "✌️", kw: "peace victory" },
      { char: "👌", kw: "ok perfect" },
      { char: "🫶", kw: "heart hands love" },
      { char: "🫵", kw: "point you" },
      { char: "👆", kw: "up point" },
      { char: "👇", kw: "down point" },
      { char: "👋", kw: "wave hi bye" },
      { char: "🫡", kw: "salute respect" },
      { char: "🤞", kw: "fingers crossed luck" },
      { char: "🤌", kw: "italian chef kiss" },
      { char: "✊", kw: "fist power" },
    ],
  },
  {
    id: "study",
    label: "Study",
    icon: "📚",
    emojis: [
      { char: "📚", kw: "books study" },
      { char: "📖", kw: "book read" },
      { char: "✍️", kw: "write note" },
      { char: "📝", kw: "memo exam" },
      { char: "✏️", kw: "pencil" },
      { char: "🔬", kw: "microscope bio lab" },
      { char: "🧪", kw: "test tube chem" },
      { char: "⚗️", kw: "chemistry flask" },
      { char: "⚛️", kw: "atom physics" },
      { char: "📐", kw: "ruler math" },
      { char: "🧮", kw: "abacus math" },
      { char: "💡", kw: "idea light bulb" },
      { char: "🎓", kw: "graduation scholar" },
      { char: "🧬", kw: "dna genetics" },
      { char: "🌍", kw: "earth globe" },
      { char: "🔋", kw: "battery power" },
      { char: "💻", kw: "laptop cbt" },
      { char: "📱", kw: "phone network" },
      { char: "📶", kw: "signal network bars" },
      { char: "📡", kw: "antenna network" },
    ],
  },
  {
    id: "naija",
    label: "Vibes",
    icon: "🇳🇬",
    emojis: [
      { char: "🇳🇬", kw: "nigeria naija flag" },
      { char: "☕", kw: "coffee awake" },
      { char: "🍵", kw: "tea" },
      { char: "🍚", kw: "rice jollof" },
      { char: "🍗", kw: "chicken" },
      { char: "🥤", kw: "drink" },
      { char: "💸", kw: "money pay" },
      { char: "💰", kw: "bag money" },
      { char: "🏃", kw: "run fast speed" },
      { char: "🐢", kw: "slow turtle network" },
      { char: "🐌", kw: "snail slow lag" },
      { char: "🐐", kw: "goat greatest" },
      { char: "🦁", kw: "lion king" },
      { char: "🦅", kw: "eagle nigeria" },
      { char: "🌶️", kw: "pepper hot" },
      { char: "🎵", kw: "music vibe" },
      { char: "🍿", kw: "popcorn watch" },
      { char: "🫡", kw: "respect boss" },
    ],
  },
];

export function EmojiPickerSheet({
  open,
  title = "Emojis",
  onPick,
  onClose,
}: {
  open: boolean;
  title?: string;
  onPick: (emoji: string) => void;
  onClose: () => void;
}) {
  const [recent, setRecent] = useState<string[]>(() => readRecentEmojis());
  const [activeTab, setActiveTab] = useState<string>(() =>
    readRecentEmojis().length > 0 ? "recent" : "smileys"
  );
  const [query, setQuery] = useState("");

  const handleSelect = (emoji: string) => {
    setRecent((prev) => {
      const next = [emoji, ...prev.filter((item) => item !== emoji)].slice(0, MAX_RECENT);
      saveRecentEmojis(next);
      return next;
    });
    onPick(emoji);
  };

  const visibleEmojis = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q) {
      const seen = new Set<string>();
      const out: string[] = [];
      for (const cat of CATEGORIES) {
        for (const item of cat.emojis) {
          if (item.kw.includes(q) && !seen.has(item.char)) {
            seen.add(item.char);
            out.push(item.char);
          }
        }
      }
      return out;
    }
    if (activeTab === "recent") {
      return recent;
    }
    return (
      CATEGORIES.find((c) => c.id === activeTab)?.emojis.map((e) => e.char) ||
      CATEGORIES[0].emojis.map((e) => e.char)
    );
  }, [activeTab, query, recent]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-label={title}
      className="relative z-[70] mt-2 overflow-hidden rounded-[16px] border border-hairline bg-surface-raised shadow-lg"
    >
      <div className="flex items-center gap-1.5 border-b border-hairline px-2 py-1.5">
        <span className="hidden shrink-0 pl-1 text-[11px] font-extrabold text-muted-ink sm:inline">
          {title}
        </span>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={title === "Emojis" ? "Search emoji..." : `${title}...`}
          aria-label="Search emoji"
          className="h-8 min-w-0 flex-1 rounded-full bg-chip px-3 text-xs font-medium text-ink placeholder:text-muted-ink focus:outline-none"
        />
        <button
          type="button"
          onClick={onClose}
          onMouseDown={(e) => e.preventDefault()}
          aria-label="Close emoji picker"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold text-muted-ink hover:bg-chip hover:text-ink"
        >
          ×
        </button>
      </div>

      {!query.trim() && (
        <div className="flex items-center gap-1 border-b border-hairline px-2 py-1">
          <button
            type="button"
            onClick={() => setActiveTab("recent")}
            onMouseDown={(e) => e.preventDefault()}
            title="Recent"
            aria-label="Recent emojis"
            className={`flex h-8 flex-1 items-center justify-center rounded-lg text-sm transition-colors ${
              activeTab === "recent" ? "bg-accent-tint text-ink" : "text-muted-ink hover:bg-chip"
            }`}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="9" />
              <polyline points="12 7 12 12 15.5 14" />
            </svg>
          </button>
          {CATEGORIES.map((cat) => {
            const active = activeTab === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveTab(cat.id)}
                onMouseDown={(e) => e.preventDefault()}
                title={cat.label}
                aria-label={cat.label}
                className={`flex h-8 flex-1 items-center justify-center rounded-lg text-base transition-colors ${
                  active ? "bg-accent-tint" : "hover:bg-chip"
                }`}
              >
                <span aria-hidden="true" className="text-[17px] leading-none select-none">
                  {cat.icon}
                </span>
              </button>
            );
          })}
        </div>
      )}

      <div className="custom-scrollbar grid max-h-48 grid-cols-7 gap-0.5 overflow-y-auto p-1.5 sm:grid-cols-9">
        {visibleEmojis.length === 0 ? (
          <p className="col-span-full py-5 text-center text-xs font-semibold text-muted-ink">
            {activeTab === "recent" && !query.trim()
              ? "Pick an emoji to see it here"
              : "No matching emoji"}
          </p>
        ) : (
          visibleEmojis.map((char, i) => (
            <button
              key={`${char}-${i}`}
              type="button"
              onClick={() => handleSelect(char)}
              onMouseDown={(e) => e.preventDefault()}
              aria-label={`Select ${char}`}
              className="flex h-10 w-full items-center justify-center rounded-lg transition-transform hover:bg-chip active:scale-90"
            >
              {activeTab === "recent" && !query.trim() ? (
                <AnimatedEmoji emoji={char} size={26} animateOnceMs={0} />
              ) : (
                <span aria-hidden="true" className="text-[22px] leading-none select-none">
                  {char}
                </span>
              )}
            </button>
          ))
        )}
      </div>
    </div>
  );
}
