export const APP_NAME = "Quizzy";
export const APP_TAGLINE = "Practice like it's exam day.";

export interface AccentSwatch {
  id: string;
  name: string;
  hex: string;
  tint: string;
  onAccent: string;
  glow: string;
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
  { lang: "Yoruba", text: "Ṣé o ti kàwé lónìí?" },
  { lang: "Hausa", text: "Ka yi karatu yau?" },
  { lang: "Igbo", text: "Ị gụrụ akwụkwọ taa?" },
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
  { id: "Other University", short: "S", name: "Other University", isFuta: false },
];

export interface CourseMeta {
  title: string;
  format: "cbt" | "theory" | "practical";
  deptBadge: string;
}

export const COURSE_METADATA: Record<string, CourseMeta> = {
  "BCH 301": {
    title: "Carbohydrate Metabolism",
    format: "theory",
    deptBadge: "BCH",
  },
  "BCH 201": {
    title: "Biochemistry",
    format: "cbt",
    deptBadge: "BCH",
  },
  "INCOURSE 01": {
    title: "Anatomy MCQ & MTF 01",
    format: "cbt",
    deptBadge: "ANA",
  },
  "INCOURSE 02": {
    title: "Anatomy MCQ & MTF 02",
    format: "cbt",
    deptBadge: "ANA",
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
