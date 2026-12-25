"use client";

import { useMemo, useState } from "react";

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
  onPick,
  onClose,
}: {
  open: boolean;
  onPick: (emoji: string) => void;
  onClose: () => void;
}) {
  const [activeTab, setActiveTab] = useState<string>("smileys");
  const [query, setQuery] = useState("");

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
    return (
      CATEGORIES.find((c) => c.id === activeTab)?.emojis.map((e) => e.char) ||
      CATEGORIES[0].emojis.map((e) => e.char)
    );
  }, [activeTab, query]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-label="Emoji picker"
      className="mb-2 overflow-hidden rounded-[16px] border border-hairline bg-surface-raised shadow-lg"
    >
      <div className="flex items-center gap-1.5 border-b border-hairline px-2 py-1.5">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search emoji..."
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
          {CATEGORIES.map((cat) => {
            const active = activeTab === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveTab(cat.id)}
                onMouseDown={(e) => e.preventDefault()}
                title={cat.label}
                className={`flex h-8 flex-1 items-center justify-center rounded-lg text-base transition-colors ${
                  active ? "bg-accent-tint" : "hover:bg-chip"
                }`}
              >
                <span aria-hidden="true">{cat.icon}</span>
              </button>
            );
          })}
        </div>
      )}

      <div className="custom-scrollbar grid max-h-44 grid-cols-8 gap-0.5 overflow-y-auto p-1.5 sm:grid-cols-10">
        {visibleEmojis.length === 0 ? (
          <p className="col-span-full py-4 text-center text-xs font-semibold text-muted-ink">
            No matching emoji
          </p>
        ) : (
          visibleEmojis.map((char, i) => (
            <button
              key={`${char}-${i}`}
              type="button"
              onClick={() => onPick(char)}
              onMouseDown={(e) => e.preventDefault()}
              aria-label={`Insert ${char}`}
              className="flex h-9 w-full items-center justify-center rounded-lg text-xl transition-transform hover:bg-chip active:scale-90"
            >
              {char}
            </button>
          ))
        )}
      </div>
    </div>
  );
}
