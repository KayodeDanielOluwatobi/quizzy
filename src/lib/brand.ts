export const APP_NAME = "Quizzy";
export const APP_TAGLINE = "Practice like it's exam day.";

export interface AccentSwatch {
  id: string;
  name: string;
  hex: string;
  tint: string;
  onAccent: string;
  glow: string;
  darkHex?: string;
  darkOnAccent?: string;
  darkGlow?: string;
}

export const ACCENT_SWATCHES: AccentSwatch[] = [
  {
    id: "tangerine",
    name: "Tangerine",
    hex: "#FF6A2B",
    tint: "#FFE1D5",
    onAccent: "#1C1B19",
    glow: "rgba(255, 106, 43, 0.42)",
  },
  {
    id: "cobalt",
    name: "Cobalt",
    hex: "#2563EB",
    tint: "#DCE8FF",
    onAccent: "#FFFFFF",
    glow: "rgba(37, 99, 235, 0.34)",
  },
  {
    id: "berry",
    name: "Berry",
    hex: "#E11D74",
    tint: "#FCE0ED",
    onAccent: "#FFFFFF",
    glow: "rgba(225, 29, 116, 0.34)",
  },
  {
    id: "violet",
    name: "Violet",
    hex: "#6D28D9",
    tint: "#EAE1FF",
    onAccent: "#FFFFFF",
    glow: "rgba(109, 40, 217, 0.34)",
    darkHex: "#A78BFA",
    darkOnAccent: "#14130F",
    darkGlow: "rgba(167, 139, 250, 0.36)",
  },
  {
    id: "sunflower",
    name: "Marigold",
    hex: "#F59E0B",
    tint: "#FEF0C7",
    onAccent: "#1C1B19",
    glow: "rgba(245, 158, 11, 0.38)",
  },
  {
    id: "teal",
    name: "Teal",
    hex: "#0D9488",
    tint: "#D4F5F0",
    onAccent: "#FFFFFF",
    glow: "rgba(13, 148, 136, 0.34)",
  },
  {
    id: "lime",
    name: "Neon Lime",
    hex: "#9EF01A",
    tint: "#ECFCCB",
    onAccent: "#1C1B19",
    glow: "rgba(158, 240, 26, 0.42)",
    darkHex: "#B8FF2C",
    darkOnAccent: "#14130F",
    darkGlow: "rgba(184, 255, 44, 0.4)",
  },
  {
    id: "black",
    name: "Black",
    hex: "#1C1B19",
    tint: "#E6E4DF",
    onAccent: "#FFFFFF",
    glow: "rgba(28, 27, 25, 0.22)",
  },
];

export function getAccentSwatch(hex?: string | null): AccentSwatch {
  if (!hex) return ACCENT_SWATCHES[0];
  return (
    ACCENT_SWATCHES.find((s) => s.hex.toLowerCase() === hex.toLowerCase()) ||
    ACCENT_SWATCHES[0]
  );
}

export const CHOWDECK_GREETINGS = [
  { lang: "English", text: "Have you read today?" },
  { lang: "Pidgin", text: "You don read today?" },
];

export const FUTA_DEPARTMENTS = [
  "Biochemistry",
  "Electrical and Electronics Engineering",
  "Computer Science",
  "Mechanical Engineering",
  "Civil Engineering",
  "Software Engineering",
  "Anatomy",
  "Physiology",
  "Medicine and Surgery",
  "Microbiology",
  "Industrial Chemistry",
  "Physics",
  "Mathematics",
  "Architecture",
];

export const LEVELS = ["100L", "200L", "300L", "400L", "500L"] as const;

export const SCHOOLS = [
  { id: "FUTA, Akure", short: "F", name: "FUTA, Akure", isFuta: true },
  { id: "UNILAG, Lagos", short: "U", name: "UNILAG, Lagos", isFuta: false },
  { id: "OAU, Ile-Ife", short: "O", name: "OAU, Ile-Ife", isFuta: false },
  { id: "UI, Ibadan", short: "I", name: "UI, Ibadan", isFuta: false },
  { id: "UNN, Nsukka", short: "N", name: "UNN, Nsukka", isFuta: false },
  { id: "ABU, Zaria", short: "A", name: "ABU, Zaria", isFuta: false },
  { id: "UNILORIN, Ilorin", short: "L", name: "UNILORIN, Ilorin", isFuta: false },
  { id: "UNIBEN, Benin", short: "B", name: "UNIBEN, Benin", isFuta: false },
  { id: "UNIPORT, Port Harcourt", short: "P", name: "UNIPORT, Port Harcourt", isFuta: false },
  { id: "LASU, Lagos", short: "S", name: "LASU, Lagos", isFuta: false },
  { id: "FUNAAB, Abeokuta", short: "F", name: "FUNAAB, Abeokuta", isFuta: false },
  { id: "FUTMINNA, Minna", short: "M", name: "FUTMINNA, Minna", isFuta: false },
  { id: "FUTO, Owerri", short: "O", name: "FUTO, Owerri", isFuta: false },
  { id: "BUK, Kano", short: "K", name: "BUK, Kano", isFuta: false },
  { id: "AAUA, Akungba", short: "A", name: "AAUA, Akungba", isFuta: false },
  { id: "EKSU, Ado-Ekiti", short: "E", name: "EKSU, Ado-Ekiti", isFuta: false },
  { id: "Covenant University", short: "C", name: "Covenant University", isFuta: false },
  {
    id: "Federal University of Health Sciences, Otukpo (FUHSO)",
    short: "F",
    name: "Federal University of Health Sciences, Otukpo (FUHSO)",
    isFuta: false,
  },
  { id: "Other University", short: "U", name: "Other University", isFuta: false },
];

export interface CourseEligibility {
  schoolContains?: string;
  departments?: string[];
  levels?: string[];
  exclude?: CourseEligibility[];
}

export interface CourseMeta {
  title: string;
  format: "cbt" | "theory" | "practical";
  deptBadge: string;
  eligibility?: CourseEligibility;
}

const FUTA_PHYSIO_300L: CourseEligibility = {
  schoolContains: "FUTA",
  departments: ["Physiology"],
  levels: ["300L"],
};

export const COURSE_METADATA: Record<string, CourseMeta> = {
  "BCH 301": {
    title: "Carbohydrate Metabolism",
    format: "theory",
    deptBadge: "BCH",
    eligibility: {
      schoolContains: "FUTA",
      departments: ["Physiology"],
      levels: ["300L"],
    },
  },
  "BCH 201": {
    title: "Biochemistry",
    format: "cbt",
    deptBadge: "BCH",
    eligibility: {
      departments: [
        "Biochemistry",
        "Physiology",
        "Anatomy",
        "Medicine and Surgery",
        "Microbiology",
      ],
      exclude: [FUTA_PHYSIO_300L],
    },
  },
  "INCOURSE 01": {
    title: "Anatomy MCQ & MTF 01",
    format: "cbt",
    deptBadge: "ANA",
    eligibility: {
      departments: ["Anatomy", "Physiology", "Medicine and Surgery"],
      exclude: [FUTA_PHYSIO_300L],
    },
  },
  "INCOURSE 02": {
    title: "Anatomy MCQ & MTF 02",
    format: "cbt",
    deptBadge: "ANA",
    eligibility: {
      departments: ["Anatomy", "Physiology", "Medicine and Surgery"],
      exclude: [FUTA_PHYSIO_300L],
    },
  },
};

export function getCourseMeta(code: string, fallbackTitle: string): CourseMeta {
  const found = COURSE_METADATA[code];
  if (found) return found;
  const badge = code.split(/\s+/)[0]?.slice(0, 3).toUpperCase() || "CRS";
  return {
    title: fallbackTitle,
    format: "cbt",
    deptBadge: badge,
  };
}

function matchesEligibilityRule(
  rule: CourseEligibility,
  profile: { school?: string; department?: string; level?: string }
): boolean {
  if (
    rule.schoolContains &&
    !(profile.school || "")
      .toUpperCase()
      .includes(rule.schoolContains.toUpperCase())
  ) {
    return false;
  }

  if (
    rule.departments &&
    !rule.departments.some(
      (d) => d.toLowerCase() === (profile.department || "").toLowerCase()
    )
  ) {
    return false;
  }

  if (
    rule.levels &&
    !rule.levels.some(
      (l) => l.toLowerCase() === (profile.level || "").toLowerCase()
    )
  ) {
    return false;
  }

  return true;
}

export function isCourseEligibleForProfile(
  code: string,
  profile: { school?: string; department?: string; level?: string } | null
): boolean {
  const meta = COURSE_METADATA[code];
  const rule = meta?.eligibility;
  if (!rule) return true;
  if (!profile) return false;
  if (!matchesEligibilityRule(rule, profile)) return false;
  if (rule.exclude?.some((ex) => matchesEligibilityRule(ex, profile))) {
    return false;
  }
  return true;
}
