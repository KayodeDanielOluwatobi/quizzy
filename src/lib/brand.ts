import { UNIVERSITY_DEPARTMENTS } from "@/lib/universities";

export const APP_NAME = "Sability";
export const APP_TAGLINE = "Practice like it's exam day.";
export const SUPPORT_WHATSAPP_NUMBER = "2348146219868";

export function buildWhatsAppRequestUrl(params: {
  name?: string | null;
  school?: string | null;
  department?: string | null;
  level?: string | null;
}): string {
  const name = params.name?.trim() || "a student";
  const contextParts = [params.school, params.department, params.level].filter(
    (v): v is string => Boolean(v && v.trim())
  );
  const text =
    contextParts.length > 0
      ? `Hi! I'm ${name} (${contextParts.join(", ")}) on ${APP_NAME}. I'm reaching out about: `
      : `Hi! I'm ${name} on ${APP_NAME}. I'm reaching out about: `;
  return `https://wa.me/${SUPPORT_WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
}

export interface StudyContextInput {
  study_track?: string | null;
  school?: string | null;
  department?: string | null;
  level?: string | null;
  exam_targets?: string[] | null;
}

export type SponsorRecipientId =
  | "mum"
  | "dad"
  | "sibling"
  | "relative"
  | "anyone";

export const SPONSOR_RECIPIENTS: readonly {
  id: SponsorRecipientId;
  label: string;
}[] = [
  { id: "mum", label: "Mum" },
  { id: "dad", label: "Dad" },
  { id: "sibling", label: "Big Bro / Sis" },
  { id: "relative", label: "Uncle / Aunty" },
  { id: "anyone", label: "Anyone else" },
] as const;

export function cleanSchoolShortLabel(school?: string | null): string {
  const raw = (school || "").trim();
  if (!raw || raw.toLowerCase() === "other university") return "";
  const acronymMatch = raw.match(/\(([A-Z]{2,10})\)/);
  if (acronymMatch?.[1]) return acronymMatch[1];
  const commaIdx = raw.indexOf(",");
  if (commaIdx > 0) return raw.slice(0, commaIdx).trim();
  return raw;
}

function cleanSecondaryTargets(examTargets?: string[] | null): string[] {
  const cleaned: string[] = [];
  for (const item of examTargets || []) {
    const trimmed = item.trim();
    if (!trimmed || /^ss1/i.test(trimmed)) continue;
    let label = trimmed;
    if (/^jamb/i.test(trimmed)) label = "JAMB";
    else if (/^waec/i.test(trimmed)) label = "WAEC";
    else if (/^neco/i.test(trimmed)) label = "NECO";
    else if (/post[- ]?utme/i.test(trimmed)) label = "Post-UTME";
    if (!cleaned.includes(label)) cleaned.push(label);
    if (cleaned.length >= 2) break;
  }
  return cleaned;
}

export function formatStudyContextForMessage(
  input?: StudyContextInput | null
): string {
  const track = input?.study_track;

  if (track === "secondary") {
    const targets = cleanSecondaryTargets(input?.exam_targets);
    if (targets.length === 0) return "my exams";
    if (targets.length === 1) return `my ${targets[0]} exam`;
    return `my ${targets[0]} and ${targets[1]} exams`;
  }

  if (track === "scholarship") {
    const raw = (input?.school || "").trim();
    if (
      !raw ||
      /^(other scholarship|scholarship prep|aptitude test)/i.test(raw)
    ) {
      return "my scholarship aptitude test";
    }
    if (/ptdf/i.test(raw)) return "my PTDF scholarship test";
    if (/mtn/i.test(raw)) return "my MTN Foundation scholarship test";
    return `my ${raw} scholarship test`;
  }

  const rawLevel = (input?.level || "").trim().toUpperCase();
  const level = /^\d00L$/.test(rawLevel) ? rawLevel : "";
  const rawDept = (input?.department || "").trim();
  const dept =
    rawDept &&
    rawDept.length <= 28 &&
    !/^(other|general|undecided)$/i.test(rawDept)
      ? rawDept
      : "";
  const shortSchool = cleanSchoolShortLabel(input?.school);

  if (level && dept && shortSchool) {
    return `my ${level} ${dept} exams at ${shortSchool}`;
  }
  if (dept && shortSchool) return `my ${dept} exams at ${shortSchool}`;
  if (level && shortSchool) return `my ${level} exams at ${shortSchool}`;
  if (shortSchool) return `my semester exams at ${shortSchool}`;
  if (level && dept) return `my ${level} ${dept} exams`;
  if (dept) return `my ${dept} exams`;
  return "my semester exams";
}

export function formatStudyBadgeForSponsor(
  input?: StudyContextInput | null
): string {
  const track = input?.study_track;

  if (track === "secondary") {
    const targets = cleanSecondaryTargets(input?.exam_targets);
    if (targets.length === 0) return "Exam Prep";
    return `${targets.join(" & ")} Prep`;
  }

  if (track === "scholarship") {
    const raw = (input?.school || "").trim();
    if (!raw || /^(other scholarship|scholarship prep)/i.test(raw)) {
      return "Scholarship Test Prep";
    }
    if (/ptdf/i.test(raw)) return "PTDF Scholarship Prep";
    if (/mtn/i.test(raw)) return "MTN Foundation Prep";
    return `${raw} Prep`;
  }

  const rawLevel = (input?.level || "").trim().toUpperCase();
  const level = /^\d00L$/.test(rawLevel) ? rawLevel : "";
  const rawDept = (input?.department || "").trim();
  const dept =
    rawDept &&
    rawDept.length <= 28 &&
    !/^(other|general|undecided)$/i.test(rawDept)
      ? rawDept
      : "";
  const shortSchool = cleanSchoolShortLabel(input?.school);
  const levelDept = [level, dept].filter(Boolean).join(" ");
  return [levelDept, shortSchool].filter(Boolean).join(" · ") || "University Exams";
}

export function buildSponsorRequestMessage(params: {
  recipient: SponsorRecipientId;
  studyContext: string;
  amountText: string;
  durationLabel: string;
  transfer?: {
    accountNumber: string;
    bankName: string;
    accountName: string;
    expiresClock: string;
  } | null;
  payUrl?: string | null;
  hour?: number;
}): string {
  const hr =
    typeof params.hour === "number" ? params.hour : new Date().getHours();
  const greeting =
    hr < 12 ? "Good morning" : hr < 17 ? "Good afternoon" : "Good evening";
  const gLower = greeting.toLowerCase();
  const { studyContext, amountText, durationLabel, transfer, payUrl } = params;

  let opening: string;
  let closing: string;

  switch (params.recipient) {
    case "mum":
      opening = `Mummy, ${gLower}. Please could you help me sort out ${amountText} for Sability Pro (${durationLabel})? It's what I use to drill past questions and mocks for ${studyContext}, and my free daily cap keeps cutting me off when I'm locked in.`;
      closing = "Love you Mum, thank you so much! 🙏";
      break;
    case "dad":
      opening = `Daddy, ${gLower}. Quick favour pls, I need ${amountText} for a ${durationLabel} Sability Pro pass so I can keep running timed mocks and past questions for ${studyContext}. Once you send it, it activates right away and won't auto-renew.`;
      closing = "Thank you so much Dad! 🙏";
      break;
    case "sibling":
      opening = `${greeting}! Abeg help me run ${amountText} for Sability Pro (${durationLabel}). I'm grinding ${studyContext} right now and free mode keeps locking me out after 15 questions. I'll appreciate it loads.`;
      closing = "You're the real MVP, thank you! 🙏";
      break;
    case "relative":
      opening = `${greeting} ma/sir. I hope you're doing well! I'm preparing for ${studyContext} and Sability has been really helpful for past questions and timed mocks. Please could you help me get the ${durationLabel} Pro pass for ${amountText}? It's a one-time payment with no auto-debit.`;
      closing = "Thank you so much, I really appreciate it! 🙏";
      break;
    default:
      opening = `${greeting}! Please could you help me pay ${amountText} for a ${durationLabel} Sability Pro pass? I'm using it to practice for ${studyContext}, and it unlocks unlimited past questions, mocks, and ad-free study.`;
      closing = "Thank you so much! 🙏";
      break;
  }

  const parts: string[] = [opening];

  if (transfer) {
    const expiryNote = transfer.expiresClock
      ? `Works until ${transfer.expiresClock} (one-time payment)`
      : "One-time payment, expires in 30 minutes";
    parts.push(
      [
        `Transfer exactly ${amountText} here:`,
        `Bank: ${transfer.bankName}`,
        `Account: ${transfer.accountNumber}`,
        `Name: ${transfer.accountName}`,
        expiryNote,
      ].join("\n")
    );
  }

  if (payUrl) {
    parts.push(
      transfer
        ? `Or pay with card / get a fresh account here:\n${payUrl}`
        : `You can pay securely here:\n${payUrl}`
    );
  }

  parts.push(closing);
  return parts.join("\n\n");
}

export function buildWhatsAppParentPayUrl(params?: {
  name?: string | null;
  trackLabel?: string | null;
  planLabel?: string | null;
  priceText?: string | null;
  durationLabel?: string | null;
}): string {
  const shortTrack = cleanSchoolShortLabel(params?.trackLabel);
  const rawTrack = (shortTrack || params?.trackLabel || "my exams").trim();
  const track = rawTrack.replace(/\s+prep$/i, "") || "my exams";
  const studyContext = /^my\s/i.test(track)
    ? track
    : /exam|test|jamb|waec|neco|utme/i.test(track)
      ? `my ${track}`
      : `my semester exams at ${track}`;
  const amountText = params?.priceText?.trim() || "";
  const duration = params?.durationLabel?.trim() || params?.planLabel?.trim() || "3-month";
  const message = buildSponsorRequestMessage({
    recipient: "anyone",
    studyContext,
    amountText: amountText || "my Sability Pro pass",
    durationLabel: duration.replace(/^the\s+/i, "").replace(/\s+for\s+sability\s+pro$/i, ""),
  });
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

export function buildWhatsAppTransferDetailsUrl(params: {
  planLabel: string;
  amountText: string;
  accountNumber: string;
  bankName: string;
  accountName: string;
  expiresTimeText: string;
}): string {
  const text = [
    `Good day! Please could you help me transfer ${params.amountText} for ${params.planLabel} on ${APP_NAME}?`,
    "",
    `Account number: ${params.accountNumber}`,
    `Bank: ${params.bankName}`,
    `Account name: ${params.accountName}`,
    `Exact amount: ${params.amountText}`,
    "",
    `This temporary Paystack account expires at ${params.expiresTimeText}, and my pass unlocks automatically once the transfer arrives. Thank you so much! 🙏`,
  ].join("\n");
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export function buildWhatsAppAdvertiseUrl(params?: {
  school?: string | null;
  studyTrack?: string | null;
}): string {
  const contextParts = [params?.school, params?.studyTrack].filter(
    (v): v is string => Boolean(v && v.trim())
  );
  const text =
    contextParts.length > 0
      ? `Hi! I'd like to advertise my brand/business on ${APP_NAME} (targeting ${contextParts.join(", ")}). Please share sponsor rates and verification steps.`
      : `Hi! I'd like to advertise my brand/business on ${APP_NAME}. Please share sponsor rates and verification steps.`;
  return `https://wa.me/${SUPPORT_WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
}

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
    darkHex: "#F5F5F7",
    darkOnAccent: "#1C1B19",
    darkGlow: "rgba(245, 245, 247, 0.28)",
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
  { lang: "Sabi", text: "You don sabi am?" },
];

export const FUTA_DEPARTMENTS = UNIVERSITY_DEPARTMENTS["FUTA, Akure"];

export const LEVELS = ["100L", "200L", "300L", "400L", "500L"] as const;

export const STUDY_TRACKS = [
  {
    id: "university" as const,
    title: "University (Undergraduate)",
    subtitle: "Course packs, past questions & CBT/theory drills",
  },
  {
    id: "secondary" as const,
    title: "Secondary / Exam Prep",
    subtitle: "JAMB UTME, WAEC (WASSCE), NECO & Post-UTME",
  },
  {
    id: "scholarship" as const,
    title: "Scholarship & Aptitude Tests",
    subtitle: "MTN, PTDF, NNPC/Total, Chevening & aptitude drills",
  },
] as const;

export const SECONDARY_EXAMS = [
  "JAMB UTME",
  "WAEC (WASSCE)",
  "NECO",
  "Post-UTME",
  "SS1 - SS3",
] as const;

export const SECONDARY_STREAMS = ["Science", "Commercial", "Art"] as const;

export const NIGERIAN_STATES = [
  "Abia",
  "Adamawa",
  "Akwa Ibom",
  "Anambra",
  "Bauchi",
  "Bayelsa",
  "Benue",
  "Borno",
  "Cross River",
  "Delta",
  "Ebonyi",
  "Edo",
  "Ekiti",
  "Enugu",
  "FCT (Abuja)",
  "Gombe",
  "Imo",
  "Jigawa",
  "Kaduna",
  "Kano",
  "Katsina",
  "Kebbi",
  "Kogi",
  "Kwara",
  "Lagos",
  "Nasarawa",
  "Niger",
  "Ogun",
  "Ondo",
  "Osun",
  "Oyo",
  "Plateau",
  "Rivers",
  "Sokoto",
  "Taraba",
  "Yobe",
  "Zamfara",
] as const;

export const JAMB_SUBJECTS: Record<string, readonly string[]> = {
  Science: [
    "Use of English",
    "Mathematics",
    "Physics",
    "Chemistry",
    "Biology",
    "Agricultural Science",
    "Geography",
    "Computer Studies",
    "Physical & Health Education",
  ],
  Commercial: [
    "Use of English",
    "Mathematics",
    "Economics",
    "Principles of Accounts",
    "Commerce",
    "Government",
  ],
  Art: [
    "Use of English",
    "Literature-in-English",
    "Government",
    "Christian Religious Studies (CRS)",
    "Islamic Studies (IRS)",
    "History",
    "Economics",
    "Art",
    "Music",
    "Yoruba",
    "Igbo",
    "Hausa",
    "French",
    "Arabic",
  ],
};

export const SECONDARY_SUBJECTS: Record<string, readonly string[]> = {
  Science: [
    "English Language",
    "Mathematics",
    "Civic Education",
    "Physics",
    "Chemistry",
    "Biology",
    "Further Mathematics",
    "Agricultural Science",
    "Geography",
    "Technical Drawing",
    "Computer Studies / ICT",
    "Data Processing",
    "Animal Husbandry",
    "Foods & Nutrition",
    "Health / Physical Education",
    "Economics",
    "Yoruba",
    "Igbo",
    "Hausa",
    "French",
  ],
  Commercial: [
    "English Language",
    "Mathematics",
    "Civic Education",
    "Economics",
    "Financial Accounting",
    "Commerce",
    "Marketing",
    "Office Practice",
    "Bookkeeping",
    "Government",
    "Geography",
    "Data Processing",
    "Computer Studies / ICT",
    "Agricultural Science",
    "Store Management",
    "Insurance",
    "Yoruba",
    "Igbo",
    "Hausa",
    "French",
  ],
  Art: [
    "English Language",
    "Mathematics",
    "Civic Education",
    "Literature-in-English",
    "Government",
    "Christian Religious Studies (CRS)",
    "Islamic Studies (IRS)",
    "History",
    "Economics",
    "Visual Arts",
    "Music",
    "Home Management",
    "Data Processing",
    "Catering Craft Practice",
    "Tourism",
    "Yoruba",
    "Igbo",
    "Hausa",
    "French",
    "Arabic",
  ],
};

export const SCHOLARSHIP_EXAMS = [
  "MTN Foundation",
  "PTDF / NNPC / Chevron",
  "Agbami / TotalEnergies",
  "Commonwealth / Chevening",
  "Other Scholarship",
] as const;

export const SCHOLARSHIP_FOCUS_AREAS = [
  "Quantitative Reasoning",
  "Verbal Reasoning",
  "Logical & Abstract",
  "General Knowledge",
] as const;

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
  studyTracks?: ("university" | "secondary" | "scholarship")[];
  schoolContains?: string;
  departments?: string[];
  levels?: string[];
  exclude?: CourseEligibility[];
}

export interface CourseMeta {
  title: string;
  format: "cbt" | "theory" | "practical";
  deptBadge: string;
  icon?: string;
  eligibility?: CourseEligibility;
}

const FUTA_PHYSIO_300L: CourseEligibility = {
  schoolContains: "FUTA",
  departments: ["Physiology"],
  levels: ["300L"],
};

export const COURSE_METADATA: Record<string, CourseMeta> = {
  "PHS 303": {
    title: "Principles of Environmental Health",
    format: "cbt",
    deptBadge: "PHS",
    icon: "/icons/courses/phs-303.webp",
    eligibility: {
      studyTracks: ["university"],
      schoolContains: "FUTA",
      departments: ["Public Health Science"],
      levels: ["300L"],
    },
  },
  "PHS 309": {
    title: "Health Equity and Social Justice",
    format: "cbt",
    deptBadge: "PHS",
    icon: "/icons/courses/phs-309.webp",
    eligibility: {
      studyTracks: ["university"],
      schoolContains: "FUTA",
      departments: ["Public Health Science"],
      levels: ["300L"],
    },
  },
  "PHS 311": {
    title: "Health Problems of Special Groups",
    format: "cbt",
    deptBadge: "PHS",
    icon: "/icons/courses/phs-311.webp",
    eligibility: {
      studyTracks: ["university"],
      schoolContains: "FUTA",
      departments: ["Public Health Science"],
      levels: ["300L"],
    },
  },
  "PHS 315": {
    title: "Health System Management & Health Economics",
    format: "cbt",
    deptBadge: "PHS",
    icon: "/icons/courses/phs-315.webp",
    eligibility: {
      studyTracks: ["university"],
      schoolContains: "FUTA",
      departments: ["Public Health Science"],
      levels: ["300L"],
    },
  },
  "PHS 307": {
    title: "Experimental Physiology",
    format: "practical",
    deptBadge: "PIO",
    icon: "/icons/courses/phs-307.webp",
    eligibility: {
      studyTracks: ["university"],
      schoolContains: "FUTA",
      departments: ["Physiology"],
      levels: ["300L"],
    },
  },
  "BCH 301": {
    title: "Carbohydrate Metabolism",
    format: "theory",
    deptBadge: "BCH",
    icon: "/icons/courses/bch-301.webp",
    eligibility: {
      schoolContains: "FUTA",
      departments: ["Physiology"],
      levels: ["300L"],
    },
  },
  "BCH 303": {
    title: "Metabolism of Amino Acids",
    format: "theory",
    deptBadge: "BCH",
    icon: "/icons/courses/bch-303.webp",
    eligibility: {
      studyTracks: ["university"],
      schoolContains: "FUTA",
      departments: ["Physiology", "Biochemistry"],
      levels: ["300L"],
    },
  },
  "BCH 307": {
    title: "Metabolism of Lipids",
    format: "theory",
    deptBadge: "BCH",
    icon: "/icons/courses/bch-307.webp",
    eligibility: {
      studyTracks: ["university"],
      schoolContains: "FUTA",
      departments: ["Physiology", "Biochemistry"],
      levels: ["300L"],
    },
  },
  "BCH 201": {
    title: "Biochemistry",
    format: "cbt",
    deptBadge: "BCH",
    icon: "/icons/courses/bch-201.webp",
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
    icon: "/icons/courses/anatomy.webp",
    eligibility: {
      departments: ["Anatomy", "Physiology", "Medicine and Surgery"],
      exclude: [FUTA_PHYSIO_300L],
    },
  },
  "INCOURSE 02": {
    title: "Anatomy MCQ & MTF 02",
    format: "cbt",
    deptBadge: "ANA",
    icon: "/icons/courses/anatomy.webp",
    eligibility: {
      departments: ["Anatomy", "Physiology", "Medicine and Surgery"],
      exclude: [FUTA_PHYSIO_300L],
    },
  },
  "JAMB ENG": {
    title: "Use of English (UTME)",
    format: "cbt",
    deptBadge: "ENG",
    icon: "/icons/courses/jamb-eng.webp",
    eligibility: {
      studyTracks: ["secondary"],
    },
  },
  "JAMB MTH": {
    title: "Mathematics (UTME)",
    format: "cbt",
    deptBadge: "MTH",
    icon: "/icons/courses/jamb-mth.webp",
    eligibility: {
      studyTracks: ["secondary"],
    },
  },
  "JAMB PHY": {
    title: "Physics (UTME)",
    format: "cbt",
    deptBadge: "PHY",
    icon: "/icons/courses/jamb-phy.webp",
    eligibility: {
      studyTracks: ["secondary"],
    },
  },
  "JAMB CHM": {
    title: "Chemistry (UTME)",
    format: "cbt",
    deptBadge: "CHM",
    icon: "/icons/courses/jamb-chm.webp",
    eligibility: {
      studyTracks: ["secondary"],
    },
  },
  "JAMB BIO": {
    title: "Biology (UTME)",
    format: "cbt",
    deptBadge: "BIO",
    icon: "/icons/courses/jamb-bio.webp",
    eligibility: {
      studyTracks: ["secondary"],
    },
  },
  "JAMB ECO": {
    title: "Economics (UTME)",
    format: "cbt",
    deptBadge: "ECO",
    icon: "/icons/courses/jamb-eco.webp",
    eligibility: {
      studyTracks: ["secondary"],
    },
  },
  ...Object.fromEntries(
    (["WAEC", "NECO"] as const).flatMap((body) =>
      [
        ["ENG", "Use of English", "/icons/courses/jamb-eng.webp"],
        ["MTH", "Mathematics", "/icons/courses/jamb-mth.webp"],
        ["PHY", "Physics", "/icons/courses/jamb-phy.webp"],
        ["CHM", "Chemistry", "/icons/courses/jamb-chm.webp"],
        ["BIO", "Biology", "/icons/courses/jamb-bio.webp"],
        ["ECO", "Economics", "/icons/courses/jamb-eco.webp"],
        ["GOV", "Government", "/icons/courses/ssce-gov.webp"],
        ["COM", "Commerce", "/icons/courses/ssce-com.webp"],
        ["ACC", "Accounting", "/icons/courses/ssce-acc.webp"],
        ["LIT", "Literature-in-English", "/icons/courses/ssce-lit.webp"],
        ["GEO", "Geography", "/icons/courses/ssce-geo.webp"],
        ["CRS", "CRS", "/icons/courses/ssce-crs.webp"],
      ].map(([sub, label, icon]) => [
        `${body} ${sub}`,
        {
          title: `${label} (${body})`,
          format: "cbt" as const,
          deptBadge: sub,
          ...(icon ? { icon } : {}),
          eligibility: {
            studyTracks: ["secondary"] as ("university" | "secondary" | "scholarship")[],
          },
        },
      ])
    )
  ),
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

export function getSecondaryExamFlags(examTargets?: string[] | null): {
  jamb: boolean;
  waec: boolean;
  neco: boolean;
  hasExplicit: boolean;
} {
  const list = Array.isArray(examTargets) ? examTargets : [];
  const joined = list.join(" ");
  const jamb = /jamb|utme/i.test(joined);
  const waec = /waec|wassce/i.test(joined);
  const neco = /neco/i.test(joined);
  if (!jamb && !waec && !neco) {
    return { jamb: true, waec: true, neco: true, hasExplicit: false };
  }
  return { jamb, waec, neco, hasExplicit: true };
}

export function isCourseEligibleForProfile(
  code: string,
  profile: {
    study_track?: "university" | "secondary" | "scholarship";
    exam_targets?: string[] | null;
    school?: string;
    department?: string;
    level?: string;
  } | null
): boolean {
  const meta = COURSE_METADATA[code];
  const rule = meta?.eligibility;
  const track = profile?.study_track || "university";
  if (track === "secondary") {
    if (!rule?.studyTracks?.includes("secondary")) return false;
    const flags = getSecondaryExamFlags(profile?.exam_targets);
    if (code.startsWith("JAMB ")) return flags.jamb;
    if (code.startsWith("WAEC ")) return flags.waec;
    if (code.startsWith("NECO ")) return flags.neco;
    return true;
  }
  if (track !== "university") {
    return Boolean(rule?.studyTracks?.includes(track));
  }
  if (!rule) return true;
  if (!profile) return false;
  if (rule.studyTracks && !rule.studyTracks.includes(track)) return false;
  if (!matchesEligibilityRule(rule, profile)) return false;
  if (rule.exclude?.some((ex) => matchesEligibilityRule(ex, profile))) {
    return false;
  }
  return true;
}
