export type StreakTierId = "unlit" | "spark" | "blaze" | "plasma" | "legend";

export const STREAK_MILESTONES = [3, 7, 14, 30, 60, 100] as const;

export interface StreakTierMeta {
  id: StreakTierId;
  label: string;
  rangeLabel: string;
  iconSrc: string;
  animIconSrc?: string;
  animRotateClass?: string;
  filterClass: string;
  pillGlowClass: string;
  badgeBgClass: string;
  accentHex: string;
  nextTierDays: number | null;
}

export function getStreakTier(
  streakCount: number,
  isLitToday: boolean
): StreakTierMeta {
  if (streakCount <= 0 || !isLitToday) {
    return {
      id: "unlit",
      label: streakCount > 0 ? "At risk" : "Unlit",
      rangeLabel: "Study 1 question today",
      iconSrc: "/icons/flames/unlit.webp",
      filterClass: "",
      pillGlowClass: "",
      badgeBgClass: "bg-chip text-muted-ink",
      accentHex: "#8B857B",
      nextTierDays: streakCount > 0 ? null : 1,
    };
  }

  if (streakCount < 7) {
    return {
      id: "spark",
      label: "Spark",
      rangeLabel: "Days 1 to 6",
      iconSrc: "/icons/flames/spark.webp",
      animIconSrc: "/icons/flames/spark-anim.webp",
      filterClass: "",
      pillGlowClass: "",
      badgeBgClass: "bg-[#FFF3E0] text-[#C2410C]",
      accentHex: "#FF8A00",
      nextTierDays: 7,
    };
  }

  if (streakCount < 14) {
    return {
      id: "blaze",
      label: "Blaze",
      rangeLabel: "Days 7 to 13",
      iconSrc: "/icons/flames/blaze.webp",
      animIconSrc: "/icons/streak-flame-anim.webp",
      animRotateClass: "-rotate-[12deg]",
      filterClass: "",
      pillGlowClass: "ring-1 ring-[#FF3D8A]/25",
      badgeBgClass: "bg-[#FFE4F0] text-[#BE185D]",
      accentHex: "#FF3D8A",
      nextTierDays: 14,
    };
  }

  if (streakCount < 30) {
    return {
      id: "plasma",
      label: "Plasma",
      rangeLabel: "Days 14 to 29",
      iconSrc: "/icons/flames/plasma.webp",
      filterClass: "",
      pillGlowClass: "ring-1 ring-[#0EA5E9]/30",
      badgeBgClass: "bg-[#E0F2FE] text-[#0369A1]",
      accentHex: "#0EA5E9",
      nextTierDays: 30,
    };
  }

  return {
    id: "legend",
    label: "Legend",
    rangeLabel: "30+ days",
    iconSrc: "/icons/flames/legend.webp",
    filterClass: "",
    pillGlowClass: "ring-1 ring-[#8B5CF6]/40 shadow-[0_0_12px_rgba(139,92,246,0.28)]",
    badgeBgClass: "bg-[#EDE9FE] text-[#6D28D9]",
    accentHex: "#7C3AED",
    nextTierDays: null,
  };
}

export function isStreakMilestone(days: number): boolean {
  return (STREAK_MILESTONES as readonly number[]).includes(days);
}

export function getNextMilestone(days: number): number {
  for (const m of STREAK_MILESTONES) {
    if (m > days) return m;
  }
  return Math.ceil((days + 1) / 50) * 50;
}
