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

export interface ArenaMessage {
  id: string;
  clientKey?: string;
  user_id: string | null;
  handle: string;
  body: string;
  kind: string;
  meta?: {
    mode?: "type" | "mcq";
    options?: string[] | null;
    answer?: string;
    explanation?: string;
    winner_handle?: string;
    winner_ms?: number;
    points?: number;
    xp?: number;
  } | null;
  created_at: string;
  pending?: boolean;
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

export const LETTERS = ["A", "B", "C", "D"] as const;

export const MODE_LABELS: Record<ArenaRoom["mode"], string> = {
  type: "Fast-Type",
  mcq: "Speed MCQ",
  mixed: "Mixed",
};
