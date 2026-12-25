export interface ArenaRoom {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: string;
  mode: "type" | "mcq" | "mixed";
  track_scope: string;
  is_pro_only: boolean;
}

export interface ArenaRound {
  id: string;
  question_text: string;
  mode: "type" | "mcq";
  options: string[] | null;
  starts_at: string;
  ends_at: string;
  status: string;
}

export interface ArenaReplyRef {
  id: string;
  handle: string;
  body: string;
}

export interface ArenaMessage {
  id: string;
  clientKey?: string;
  user_id: string | null;
  handle: string;
  body: string;
  kind: string;
  meta?: {
    round_id?: string;
    mode?: "type" | "mcq";
    options?: string[] | null;
    starts_at?: string;
    ends_at?: string;
    round_number?: number;
    answer?: string;
    explanation?: string;
    winner_handle?: string;
    winner_ms?: number;
    points?: number;
    xp?: number;
    reply_to?: ArenaReplyRef | null;
    reactions?: Record<string, string[]> | null;
    session_id?: string;
    q_index?: number;
    choice_index?: number;
    image_url?: string | null;
  } | null;
  created_at: string;
  pending?: boolean;
  status?: "checking" | "sent" | "failed";
  retryText?: string;
}

export interface ArenaScore {
  user_id: string;
  handle: string;
  points: number;
  wins: number;
}

export interface ArenaStanding {
  rank: number;
  points: number;
  wins: number;
}

export type ArenaWallpaper = "doodle" | "tinted" | "warm" | "clean";

export const ARENA_WALLPAPERS: readonly { id: ArenaWallpaper; label: string }[] = [
  { id: "doodle", label: "Doodle" },
  { id: "tinted", label: "Accent" },
  { id: "warm", label: "Warm" },
  { id: "clean", label: "Clean" },
] as const;

export const WALLPAPER_STORAGE_KEY = "sability_arena_wallpaper";

export const QUICK_REACTION_EMOJIS = ["😂", "❤️", "🔥", "👏", "😭", "😮", "💀"] as const;

export const LETTERS = ["A", "B", "C", "D"] as const;

export const MODE_LABELS: Record<ArenaRoom["mode"], string> = {
  type: "Fast-Type",
  mcq: "Speed MCQ",
  mixed: "Mixed",
};

export function formatDayStamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const now = new Date();
  const startOfDay = (d: Date) =>
    new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diffDays = Math.round((startOfDay(now) - startOfDay(date)) / 86_400_000);
  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function dayKey(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}
