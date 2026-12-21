export type ExamReminderKey = "7d" | "3d" | "1d" | "morning";

export interface ExamReminderOption {
  key: ExamReminderKey;
  label: string;
  shortLabel: string;
  minDaysLeft: number;
  trigger: string;
  description: string;
}

export const EXAM_REMINDER_OPTIONS: readonly ExamReminderOption[] = [
  {
    key: "7d",
    label: "1 week before",
    shortLabel: "1 wk",
    minDaysLeft: 7,
    trigger: "-P7D",
    description: "1 week left until your exam",
  },
  {
    key: "3d",
    label: "3 days before",
    shortLabel: "3 days",
    minDaysLeft: 3,
    trigger: "-P3D",
    description: "3 days left until your exam",
  },
  {
    key: "1d",
    label: "1 day before",
    shortLabel: "1 day",
    minDaysLeft: 1,
    trigger: "-P1D",
    description: "Tomorrow is exam day",
  },
  {
    key: "morning",
    label: "Exam morning (7 AM)",
    shortLabel: "7 AM day-of",
    minDaysLeft: 0,
    trigger: "-PT60M",
    description: "Exam day is here. You've got this!",
  },
] as const;

export const STUDY_TIME_PRESETS = [
  { label: "7:00 AM", value: "07:00" },
  { label: "4:00 PM", value: "16:00" },
  { label: "8:00 PM", value: "20:00" },
  { label: "9:30 PM", value: "21:30" },
] as const;

export interface ExamCalendarOptions {
  examTitle: string;
  examDateISO: string;
  daysLeft: number;
  recommendedPace: number;
  reminders: ExamReminderKey[];
  includeDailyStudy: boolean;
  studyTime: string;
  userId?: string | null;
  appUrl?: string;
}

const DEFAULT_APP_URL = "https://quizzy-ng.netlify.app";

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r\n|\n|\r/g, "\\n")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,");
}

function foldIcsLine(line: string): string {
  if (line.length <= 75) return line;
  const chunks: string[] = [];
  chunks.push(line.slice(0, 75));
  let offset = 75;
  while (offset < line.length) {
    chunks.push(` ${line.slice(offset, offset + 74)}`);
    offset += 74;
  }
  return chunks.join("\r\n");
}

function slugify(value: string): string {
  const cleaned = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32);
  return cleaned || "exam";
}

function parseLocalDateISO(dateISO: string): Date | null {
  const parts = dateISO.split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

function toLocalDateISO(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function normalizeTimeHHMM(timeHHMM: string): { hour: number; minute: number; hhmm: string } {
  const [hRaw, mRaw] = timeHHMM.split(":").map(Number);
  const hour = Number.isFinite(hRaw) ? Math.min(23, Math.max(0, hRaw)) : 20;
  const minute = Number.isFinite(mRaw) ? Math.min(59, Math.max(0, mRaw)) : 0;
  return {
    hour,
    minute,
    hhmm: `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`,
  };
}

function formatIcsLocalDateTime(dateISO: string, timeHHMM: string): string {
  const compactDate = dateISO.replace(/-/g, "");
  const { hour, minute } = normalizeTimeHHMM(timeHHMM);
  return `${compactDate}T${String(hour).padStart(2, "0")}${String(minute).padStart(2, "0")}00`;
}

function addMinutesToTime(timeHHMM: string, mins: number): string {
  const { hour, minute } = normalizeTimeHHMM(timeHHMM);
  const total = Math.min(23 * 60 + 59, hour * 60 + minute + mins);
  const endHour = Math.floor(total / 60);
  const endMinute = total % 60;
  return `${String(endHour).padStart(2, "0")}:${String(endMinute).padStart(2, "0")}`;
}

function formatUtcTimestamp(date: Date = new Date()): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  const hh = String(date.getUTCHours()).padStart(2, "0");
  const mm = String(date.getUTCMinutes()).padStart(2, "0");
  const ss = String(date.getUTCSeconds()).padStart(2, "0");
  return `${y}${m}${d}T${hh}${mm}${ss}Z`;
}

export function getStudyScheduleStartAndCount(
  examDateISO: string,
  studyTime: string
): { startDateISO: string; count: number } | null {
  const examDate = parseLocalDateISO(examDateISO);
  if (!examDate) return null;

  const now = new Date();
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (examDate.getTime() <= todayMidnight.getTime()) return null;

  const { hour, minute } = normalizeTimeHHMM(studyTime);
  const todayStudyAt = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    hour,
    minute,
    0,
    0
  );

  const fifteenMinsMs = 15 * 60 * 1000;
  const startDate = new Date(todayMidnight);
  if (todayStudyAt.getTime() - now.getTime() < fifteenMinsMs) {
    startDate.setDate(startDate.getDate() + 1);
  }

  const msPerDay = 24 * 60 * 60 * 1000;
  const count = Math.round((examDate.getTime() - startDate.getTime()) / msPerDay);
  if (count <= 0) return null;

  return {
    startDateISO: toLocalDateISO(startDate),
    count,
  };
}

export function buildExamCalendarIcs(options: ExamCalendarOptions): string {
  const title = options.examTitle.trim() || "Next Exam";
  const url = options.appUrl || DEFAULT_APP_URL;
  const userSlug = slugify(options.userId || "student");
  const examSlug = slugify(title);
  const dtStamp = formatUtcTimestamp();
  const sequence = Math.max(1, Math.floor((Date.now() - 1700000000000) / 1000));
  const clampedDaysLeft = Math.max(0, options.daysLeft);

  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "PRODID:-//Sability//Exam Countdown//EN",
    "VERSION:2.0",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
  ];

  // Event 1: Exam Day with selected countdown alarms
  lines.push(
    "BEGIN:VEVENT",
    `UID:sability-exam-${userSlug}-${examSlug}@sability.app`,
    `DTSTAMP:${dtStamp}`,
    `SEQUENCE:${sequence}`,
    `DTSTART:${formatIcsLocalDateTime(options.examDateISO, "08:00")}`,
    `DTEND:${formatIcsLocalDateTime(options.examDateISO, "09:00")}`,
    `SUMMARY:${escapeIcsText(title)}`,
    `DESCRIPTION:${escapeIcsText(
      `Exam countdown via Sability. Recommended pace: ${options.recommendedPace} Qs/day. Practice now: ${url}`
    )}`,
    `URL:${url}`,
    "STATUS:CONFIRMED"
  );

  const selectedSet = new Set<ExamReminderKey>(options.reminders);
  for (const opt of EXAM_REMINDER_OPTIONS) {
    if (!selectedSet.has(opt.key)) continue;
    if (opt.minDaysLeft > clampedDaysLeft) continue;
    lines.push(
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      `TRIGGER:${opt.trigger}`,
      `DESCRIPTION:${escapeIcsText(`${title}: ${opt.description}`)}`,
      "END:VALARM"
    );
  }

  lines.push("END:VEVENT");

  // Event 2: Optional recurring daily study reminder up to the day before exam
  if (options.includeDailyStudy) {
    const schedule = getStudyScheduleStartAndCount(
      options.examDateISO,
      options.studyTime
    );
    if (schedule) {
      const { hhmm } = normalizeTimeHHMM(options.studyTime);
      const endHHMM = addMinutesToTime(hhmm, 30);
      lines.push(
        "BEGIN:VEVENT",
        `UID:sability-study-${userSlug}-${examSlug}@sability.app`,
        `DTSTAMP:${dtStamp}`,
        `SEQUENCE:${sequence}`,
        `DTSTART:${formatIcsLocalDateTime(schedule.startDateISO, hhmm)}`,
        `DTEND:${formatIcsLocalDateTime(schedule.startDateISO, endHHMM)}`,
        `RRULE:FREQ=DAILY;COUNT=${schedule.count}`,
        `SUMMARY:${escapeIcsText(`Sability Study: ${title}`)}`,
        `DESCRIPTION:${escapeIcsText(
          `Daily target: ${options.recommendedPace} questions for ${title}. Practice now: ${url}`
        )}`,
        `URL:${url}`,
        "STATUS:CONFIRMED",
        "BEGIN:VALARM",
        "ACTION:DISPLAY",
        "TRIGGER:-PT0M",
        `DESCRIPTION:${escapeIcsText(
          `Time for your ${options.recommendedPace}-question Sability session for ${title}!`
        )}`,
        "END:VALARM",
        "END:VEVENT"
      );
    }
  }

  lines.push("END:VCALENDAR");

  return `${lines.map(foldIcsLine).join("\r\n")}\r\n`;
}

export function downloadExamCalendarIcs(options: ExamCalendarOptions): void {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  const appUrl = options.appUrl || window.location.origin || DEFAULT_APP_URL;
  const ics = buildExamCalendarIcs({ ...options, appUrl });
  const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
  const objectUrl = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = `${slugify(options.examTitle)}-reminders.ics`;
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  window.setTimeout(() => {
    URL.revokeObjectURL(objectUrl);
  }, 1500);
}

export function buildGoogleCalendarExamUrl(options: ExamCalendarOptions): string {
  const title = options.examTitle.trim() || "Next Exam";
  const url = options.appUrl || DEFAULT_APP_URL;
  const start = formatIcsLocalDateTime(options.examDateISO, "08:00");
  const end = formatIcsLocalDateTime(options.examDateISO, "09:00");

  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: title,
    dates: `${start}/${end}`,
    details: `Exam countdown via Sability. Recommended pace: ${options.recommendedPace} Qs/day.\nPractice here: ${url}`,
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function buildGoogleCalendarStudyUrl(
  options: ExamCalendarOptions
): string | null {
  const schedule = getStudyScheduleStartAndCount(
    options.examDateISO,
    options.studyTime
  );
  if (!schedule) return null;

  const title = options.examTitle.trim() || "Next Exam";
  const url = options.appUrl || DEFAULT_APP_URL;
  const { hhmm } = normalizeTimeHHMM(options.studyTime);
  const endHHMM = addMinutesToTime(hhmm, 30);
  const start = formatIcsLocalDateTime(schedule.startDateISO, hhmm);
  const end = formatIcsLocalDateTime(schedule.startDateISO, endHHMM);

  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: `Sability Study: ${title}`,
    dates: `${start}/${end}`,
    recur: `RRULE:FREQ=DAILY;COUNT=${schedule.count}`,
    details: `Daily target: ${options.recommendedPace} questions for ${title}.\nPractice here: ${url}`,
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
