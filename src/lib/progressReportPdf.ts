import type { CourseSummary } from "@/types/quiz";
import { APP_NAME, APP_TAGLINE, getAccentSwatch } from "@/lib/brand";

export interface ProgressReportTopic {
  courseCode: string;
  sectionTitle: string;
  attempts: number;
  correct: number;
  accuracy: number;
}

export interface ProgressReportSession {
  id: string;
  course_code: string;
  course_title: string;
  mode: "tutor" | "exam";
  score: number;
  total_questions: number;
  accuracy_pct: number;
  elapsed_seconds: number;
  xp_earned: number;
  completed_at: string;
}

export interface ProgressReportGrowthSummary {
  quizzesFinished: number;
  avgAccuracy: number;
  bestScore: number | null;
  growthDelta: number | null;
  chartItems: ProgressReportSession[];
}

export interface ProgressReportExamTarget {
  title: string;
  dateISO: string;
  daysLeft: number;
}

export interface ProgressReportInput {
  studentName: string;
  school: string;
  department: string;
  level: string;
  plan: "free" | "premium";
  accentHex: string;
  xp: number;
  streakCount: number;
  dailyDone: number;
  dailyGoal: number;
  overallCoveragePct: number;
  growthSummary: ProgressReportGrowthSummary;
  courses: CourseSummary[];
  courseAccuracy: Record<string, number>;
  topicStats: ProgressReportTopic[];
  quizHistory: ProgressReportSession[];
  examTarget?: ProgressReportExamTarget | null;
}

type Rgb = [number, number, number];

function hexToRgb(hex: string, fallback: Rgb = [255, 106, 43]): Rgb {
  const cleaned = hex.replace("#", "").trim();
  if (!/^[0-9a-fA-F]{6}$/.test(cleaned)) return fallback;
  return [
    parseInt(cleaned.slice(0, 2), 16),
    parseInt(cleaned.slice(2, 4), 16),
    parseInt(cleaned.slice(4, 6), 16),
  ];
}

function mixRgb(a: Rgb, b: Rgb, weightB: number): Rgb {
  const w = Math.min(1, Math.max(0, weightB));
  return [
    Math.round(a[0] * (1 - w) + b[0] * w),
    Math.round(a[1] * (1 - w) + b[1] * w),
    Math.round(a[2] * (1 - w) + b[2] * w),
  ];
}

function pdfSafeText(value: string): string {
  return value
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/[^\x20-\xFF]/g, "")
    .trim();
}

function formatDuration(secs: number): string {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${m}:${s < 10 ? "0" : ""}${s}`;
}

function formatReportDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatShortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

function slugifyFilename(value: string): string {
  const clean = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 28);
  return clean || "scholar";
}

async function loadAppIconDataUrl(): Promise<string | null> {
  if (typeof window === "undefined") return null;
  try {
    const res = await fetch("/icons/icon-192.png", { cache: "force-cache" });
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise<string | null>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () =>
        resolve(typeof reader.result === "string" ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

async function loadAssetBase64(url: string): Promise<string | null> {
  if (typeof window === "undefined") return null;
  try {
    const res = await fetch(url, { cache: "force-cache" });
    if (!res.ok) return null;
    const buffer = await res.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    let binary = "";
    const chunkSize = 0x8000;
    for (let i = 0; i < bytes.length; i += chunkSize) {
      binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
    }
    return btoa(binary);
  } catch {
    return null;
  }
}

export async function downloadProgressReportPdf(
  input: ProgressReportInput
): Promise<void> {
  const [
    { jsPDF },
    iconDataUrl,
    bricolageBoldB64,
    jakartaRegularB64,
    jakartaBoldB64,
  ] = await Promise.all([
    import("jspdf"),
    loadAppIconDataUrl(),
    loadAssetBase64("/fonts/BricolageGrotesque-Bold.ttf"),
    loadAssetBase64("/fonts/PlusJakartaSans-Regular.ttf"),
    loadAssetBase64("/fonts/PlusJakartaSans-Bold.ttf"),
  ]);

  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  let displayFont = "helvetica";
  let bodyFont = "helvetica";

  if (jakartaRegularB64 && jakartaBoldB64) {
    doc.addFileToVFS("PlusJakartaSans-Regular.ttf", jakartaRegularB64);
    doc.addFont("PlusJakartaSans-Regular.ttf", "PlusJakartaSans", "normal");
    doc.addFileToVFS("PlusJakartaSans-Bold.ttf", jakartaBoldB64);
    doc.addFont("PlusJakartaSans-Bold.ttf", "PlusJakartaSans", "bold");
    bodyFont = "PlusJakartaSans";
  }

  if (bricolageBoldB64) {
    doc.addFileToVFS("BricolageGrotesque-Bold.ttf", bricolageBoldB64);
    doc.addFont("BricolageGrotesque-Bold.ttf", "BricolageGrotesque", "bold");
    if (jakartaRegularB64) {
      doc.addFont("PlusJakartaSans-Regular.ttf", "BricolageGrotesque", "normal");
    }
    displayFont = "BricolageGrotesque";
  } else if (bodyFont !== "helvetica") {
    displayFont = bodyFont;
  }

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 14;
  const contentWidth = pageWidth - marginX * 2;
  const bottomLimit = pageHeight - 18;

  const swatch = getAccentSwatch(input.accentHex);
  const isBlackAccent = swatch.id === "black";
  const accentRgb: Rgb = hexToRgb(swatch.hex);
  const darkHeaderAccentRgb: Rgb = isBlackAccent
    ? [255, 106, 43]
    : hexToRgb(swatch.darkHex || swatch.hex);
  const onDarkAccentRgb: Rgb = isBlackAccent
    ? [28, 27, 25]
    : hexToRgb(swatch.darkOnAccent || swatch.onAccent);

  const paperRgb: Rgb = [244, 241, 236];
  const inkRgb: Rgb = [28, 27, 25];
  const mutedRgb: Rgb = [107, 103, 96];
  const darkCardRgb: Rgb = [20, 19, 15];
  const borderRgb: Rgb = [224, 219, 210];
  const whiteRgb: Rgb = [255, 255, 255];
  const altRowRgb: Rgb = [250, 248, 244];
  const chipRgb: Rgb = [235, 231, 224];
  const greenRgb: Rgb = [22, 138, 86];
  const greenTintRgb: Rgb = [224, 246, 234];
  const dangerRgb: Rgb = [179, 38, 30];
  const dangerTintRgb: Rgb = [251, 228, 226];
  const accentSoftRgb: Rgb = isBlackAccent
    ? [255, 225, 213]
    : mixRgb(accentRgb, whiteRgb, 0.82);

  let y = 0;

  const paintPageBackground = () => {
    doc.setFillColor(...paperRgb);
    doc.rect(0, 0, pageWidth, pageHeight, "F");
    const topBarRgb: Rgb = isBlackAccent ? [255, 106, 43] : accentRgb;
    doc.setFillColor(...topBarRgb);
    doc.rect(0, 0, pageWidth, 2.5, "F");
  };

  const ensureSpace = (neededMm: number, onNewPage?: () => void) => {
    if (y + neededMm <= bottomLimit) return;
    doc.addPage();
    paintPageBackground();
    y = 14;
    onNewPage?.();
  };

  const drawSectionTitle = (title: string, rightText?: string) => {
    doc.setFont(displayFont, "bold");
    doc.setFontSize(10.5);
    doc.setTextColor(...inkRgb);
    doc.text(pdfSafeText(title).toUpperCase(), marginX, y);

    if (rightText) {
      doc.setFont(bodyFont, "bold");
      doc.setFontSize(8.5);
      doc.setTextColor(...mutedRgb);
      doc.text(pdfSafeText(rightText), pageWidth - marginX, y, {
        align: "right",
      });
    }
    y += 4.5;
  };

  // Page 1 setup
  paintPageBackground();
  y = 11;

  // 1. Branded Dark Header Card
  const headerH = 31;
  doc.setFillColor(...darkCardRgb);
  doc.roundedRect(marginX, y, contentWidth, headerH, 4.5, 4.5, "F");

  // Subtle decorative glow bar inside header
  doc.setFillColor(...darkHeaderAccentRgb);
  doc.roundedRect(marginX, y, 2.2, headerH, 1, 1, "F");

  // App Icon (PNG from /icons/icon-192.png or crisp vector fallback)
  const iconX = marginX + 7;
  const iconY = y + 7.5;
  const iconSize = 15.5;
  if (iconDataUrl) {
    try {
      doc.addImage(iconDataUrl, "PNG", iconX, iconY, iconSize, iconSize);
    } catch {
      doc.setFillColor(255, 106, 43);
      doc.roundedRect(iconX, iconY, iconSize, iconSize, 3.5, 3.5, "F");
      doc.setDrawColor(255, 255, 255);
      doc.setLineWidth(1.3);
      doc.circle(iconX + 7.4, iconY + 7.4, 3.9, "S");
      doc.line(iconX + 10.2, iconY + 10.2, iconX + 12.6, iconY + 12.6);
      doc.setFillColor(255, 255, 255);
      doc.circle(iconX + 7.4, iconY + 7.4, 1.25, "F");
    }
  } else {
    doc.setFillColor(255, 106, 43);
    doc.roundedRect(iconX, iconY, iconSize, iconSize, 3.5, 3.5, "F");
    doc.setDrawColor(255, 255, 255);
    doc.setLineWidth(1.3);
    doc.circle(iconX + 7.4, iconY + 7.4, 3.9, "S");
    doc.line(iconX + 10.2, iconY + 10.2, iconX + 12.6, iconY + 12.6);
    doc.setFillColor(255, 255, 255);
    doc.circle(iconX + 7.4, iconY + 7.4, 1.25, "F");
  }

  // Brand name & tagline
  doc.setFont(displayFont, "bold");
  doc.setFontSize(18);
  doc.setTextColor(...whiteRgb);
  doc.text(APP_NAME, iconX + iconSize + 4.5, y + 14);

  doc.setFont(bodyFont, "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(185, 179, 168);
  doc.text(pdfSafeText(APP_TAGLINE), iconX + iconSize + 4.5, y + 20);

  // Right report pill & generated date
  const pillW = 35;
  const pillX = pageWidth - marginX - 6 - pillW;
  const pillY = y + 7.5;
  doc.setFillColor(...darkHeaderAccentRgb);
  doc.roundedRect(pillX, pillY, pillW, 6.2, 3, 3, "F");
  doc.setFont(bodyFont, "bold");
  doc.setFontSize(7.2);
  doc.setTextColor(...onDarkAccentRgb);
  doc.text("PROGRESS REPORT", pillX + pillW / 2, pillY + 4.2, {
    align: "center",
  });

  const generatedLabel = formatReportDate(new Date().toISOString());
  doc.setFont(bodyFont, "normal");
  doc.setFontSize(8);
  doc.setTextColor(214, 209, 200);
  doc.text(
    `Generated ${generatedLabel}`,
    pageWidth - marginX - 6,
    y + 21,
    { align: "right" }
  );

  y += headerH + 5;

  // 2. Student Profile Card
  const hasExamTarget = Boolean(input.examTarget);
  const profileH = hasExamTarget ? 25 : 19;
  doc.setFillColor(...whiteRgb);
  doc.setDrawColor(...borderRgb);
  doc.setLineWidth(0.3);
  doc.roundedRect(marginX, y, contentWidth, profileH, 3.5, 3.5, "FD");

  doc.setFont(displayFont, "bold");
  doc.setFontSize(13.5);
  doc.setTextColor(...inkRgb);
  doc.text(pdfSafeText(input.studentName || "Scholar"), marginX + 5, y + 7.5);

  doc.setFont(bodyFont, "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(...mutedRgb);
  const metaLine = pdfSafeText(
    `${input.school}  |  ${input.department}  |  ${input.level}`
  );
  doc.text(doc.splitTextToSize(metaLine, contentWidth - 42)[0] || "", marginX + 5, y + 13.5);

  // Plan Badge
  const isPremium = input.plan === "premium";
  const badgeText = isPremium ? "PREMIUM" : "FREE PLAN";
  const badgeW = 24;
  const badgeX = pageWidth - marginX - 5 - badgeW;
  doc.setFillColor(...(isPremium ? accentSoftRgb : chipRgb));
  doc.roundedRect(badgeX, y + 5.5, badgeW, 6, 3, 3, "F");
  doc.setFont(bodyFont, "bold");
  doc.setFontSize(7);
  doc.setTextColor(...inkRgb);
  doc.text(badgeText, badgeX + badgeW / 2, y + 9.5, { align: "center" });

  if (input.examTarget) {
    const daysText =
      input.examTarget.daysLeft === 0
        ? "Exam day"
        : input.examTarget.daysLeft === 1
          ? "1 day left"
          : `${input.examTarget.daysLeft} days left`;
    doc.setFont(bodyFont, "bold");
    doc.setFontSize(8);
    const targetTextRgb: Rgb = isBlackAccent ? [210, 75, 25] : accentRgb;
    doc.setTextColor(...targetTextRgb);
    doc.text(
      pdfSafeText(
        `Exam Target: ${input.examTarget.title} (${formatReportDate(input.examTarget.dateISO)} - ${daysText})`
      ),
      marginX + 5,
      y + 20.5
    );
  }

  y += profileH + 5.5;

  // 3. 4 KPI Summary Cards
  const cardGap = 3;
  const kpiW = (contentWidth - cardGap * 3) / 4;
  const kpiH = 20;

  const trendText =
    input.growthSummary.growthDelta === null
      ? "Starting out"
      : input.growthSummary.growthDelta > 0
        ? `+${input.growthSummary.growthDelta}% trend`
        : input.growthSummary.growthDelta < 0
          ? `${input.growthSummary.growthDelta}% trend`
          : "Steady";

  const kpis = [
    {
      label: "TOTAL XP",
      value: input.xp.toLocaleString(),
      sub: `${input.dailyDone}/${input.dailyGoal} today`,
      highlight: false,
    },
    {
      label: "DAY STREAK",
      value: `${input.streakCount}d`,
      sub: input.streakCount > 0 ? "Active momentum" : "Start today",
      highlight: true,
    },
    {
      label: "AVG ACCURACY",
      value: `${input.growthSummary.avgAccuracy}%`,
      sub: trendText,
      highlight: false,
    },
    {
      label: "QUIZZES DONE",
      value: String(input.growthSummary.quizzesFinished),
      sub:
        input.growthSummary.bestScore !== null
          ? `Best: ${input.growthSummary.bestScore}%`
          : `Coverage: ${input.overallCoveragePct}%`,
      highlight: false,
    },
  ];

  kpis.forEach((kpi, idx) => {
    const x = marginX + idx * (kpiW + cardGap);
    doc.setFillColor(...whiteRgb);
    doc.setDrawColor(...borderRgb);
    doc.setLineWidth(0.3);
    doc.roundedRect(x, y, kpiW, kpiH, 3.2, 3.2, "FD");

    doc.setFont(bodyFont, "bold");
    doc.setFontSize(6.8);
    doc.setTextColor(...mutedRgb);
    doc.text(kpi.label, x + 3.5, y + 5.2);

    doc.setFont(displayFont, "bold");
    doc.setFontSize(14);
    doc.setTextColor(
      ...(kpi.highlight && !isBlackAccent ? accentRgb : inkRgb)
    );
    doc.text(pdfSafeText(kpi.value), x + 3.5, y + 12.2);

    doc.setFont(bodyFont, "normal");
    doc.setFontSize(7.2);
    doc.setTextColor(...mutedRgb);
    doc.text(pdfSafeText(kpi.sub), x + 3.5, y + 17.2);
  });

  y += kpiH + 7;

  // 4. Score Trend Bar Chart
  const chartItems = input.growthSummary.chartItems;
  if (chartItems.length > 0) {
    const chartBoxH = 44;
    ensureSpace(chartBoxH + 10);
    drawSectionTitle("Recent Score Trend", `Last ${chartItems.length} sessions`);

    doc.setFillColor(...whiteRgb);
    doc.setDrawColor(...borderRgb);
    doc.setLineWidth(0.3);
    doc.roundedRect(marginX, y, contentWidth, chartBoxH, 3.5, 3.5, "FD");

    const chartInnerX = marginX + 8;
    const chartInnerW = contentWidth - 16;
    const baseLineY = y + 32;
    const maxBarH = 21;

    // 70% benchmark dashed line
    const targetLineY = baseLineY - maxBarH * 0.7;
    doc.setDrawColor(208, 202, 192);
    doc.setLineWidth(0.25);
    doc.setLineDashPattern([1.5, 1.5], 0);
    doc.line(chartInnerX, targetLineY, chartInnerX + chartInnerW, targetLineY);
    doc.setLineDashPattern([], 0);

    doc.setFont(bodyFont, "normal");
    doc.setFontSize(6.2);
    doc.setTextColor(...mutedRgb);
    doc.text("70%", marginX + 2.2, targetLineY + 1);

    const slotW = chartInnerW / chartItems.length;
    const barW = Math.min(14, slotW * 0.54);

    chartItems.forEach((item, idx) => {
      const centerX = chartInnerX + slotW * idx + slotW / 2;
      const barX = centerX - barW / 2;
      const pct = Math.min(100, Math.max(0, item.accuracy_pct));
      const barH = Math.max(2.5, (pct / 100) * maxBarH);
      const barY = baseLineY - barH;

      // Track background
      doc.setFillColor(...chipRgb);
      doc.roundedRect(barX, baseLineY - maxBarH, barW, maxBarH, 1.5, 1.5, "F");

      // Filled bar
      const isStrong = pct >= 70;
      const barFillRgb: Rgb = isStrong
        ? isBlackAccent
          ? [255, 106, 43]
          : accentRgb
        : inkRgb;
      doc.setFillColor(...barFillRgb);
      doc.roundedRect(barX, barY, barW, barH, 1.5, 1.5, "F");

      // Percentage above bar
      doc.setFont(bodyFont, "bold");
      doc.setFontSize(7.2);
      doc.setTextColor(...inkRgb);
      doc.text(`${pct}%`, centerX, baseLineY - maxBarH - 1.8, {
        align: "center",
      });

      // Course code below bar
      doc.setFont(bodyFont, "bold");
      doc.setFontSize(6.8);
      doc.setTextColor(...mutedRgb);
      doc.text(
        pdfSafeText(item.course_code.replace(/\s+/g, "")).slice(0, 8),
        centerX,
        baseLineY + 5.2,
        { align: "center" }
      );
    });

    y += chartBoxH + 7;
  }

  // 5. Course Coverage Breakdown
  if (input.courses.length > 0) {
    ensureSpace(24);
    drawSectionTitle("Course Coverage", `${input.overallCoveragePct}% overall`);

    const rowH = 12;
    const cols = 2;
    const colGap = 4;
    const colW = (contentWidth - colGap) / cols;

    for (let i = 0; i < input.courses.length; i += cols) {
      ensureSpace(rowH + 3);
      for (let c = 0; c < cols; c++) {
        const course = input.courses[i + c];
        if (!course) continue;
        const pct = Math.min(100, Math.max(0, input.courseAccuracy[course.code] || 0));
        const x = marginX + c * (colW + colGap);

        doc.setFillColor(...whiteRgb);
        doc.setDrawColor(...borderRgb);
        doc.setLineWidth(0.25);
        doc.roundedRect(x, y, colW, rowH, 2.5, 2.5, "FD");

        doc.setFont(bodyFont, "bold");
        doc.setFontSize(8.2);
        doc.setTextColor(...inkRgb);
        doc.text(pdfSafeText(course.code), x + 3.2, y + 4.8);

        doc.setFont(bodyFont, "normal");
        doc.setFontSize(7.2);
        doc.setTextColor(...mutedRgb);
        const titleFit = doc.splitTextToSize(pdfSafeText(course.title), colW - 30)[0] || "";
        doc.text(titleFit, x + 20, y + 4.8);

        doc.setFont(bodyFont, "bold");
        doc.setFontSize(8);
        doc.setTextColor(...inkRgb);
        doc.text(`${pct}%`, x + colW - 3.2, y + 4.8, { align: "right" });

        // Progress bar
        const trackX = x + 3.2;
        const trackY = y + 7.5;
        const trackW = colW - 6.4;
        doc.setFillColor(...chipRgb);
        doc.roundedRect(trackX, trackY, trackW, 2.1, 1, 1, "F");
        if (pct > 0) {
          const covFillRgb: Rgb = isBlackAccent ? [255, 106, 43] : accentRgb;
          doc.setFillColor(...covFillRgb);
          doc.roundedRect(
            trackX,
            trackY,
            Math.max(2.5, (trackW * pct) / 100),
            2.1,
            1,
            1,
            "F"
          );
        }
      }
      y += rowH + 2.5;
    }

    y += 4.5;
  }

  // 6. Topic Accuracy Map
  if (input.topicStats.length > 0) {
    ensureSpace(22);
    drawSectionTitle("Topic Accuracy", `${input.topicStats.length} topics`);

    const sortedTopics = [...input.topicStats].sort(
      (a, b) => b.attempts - a.attempts || b.accuracy - a.accuracy
    );

    sortedTopics.forEach((topic) => {
      ensureSpace(12);
      doc.setFillColor(...whiteRgb);
      doc.setDrawColor(...borderRgb);
      doc.setLineWidth(0.25);
      doc.roundedRect(marginX, y, contentWidth, 10.5, 2.2, 2.2, "FD");

      doc.setFont(bodyFont, "bold");
      doc.setFontSize(8);
      doc.setTextColor(...inkRgb);
      const topicLabel = pdfSafeText(`${topic.courseCode} - ${topic.sectionTitle}`);
      doc.text(
        doc.splitTextToSize(topicLabel, contentWidth - 36)[0] || "",
        marginX + 3.5,
        y + 4.5
      );

      doc.setFont(bodyFont, "bold");
      doc.setFontSize(8);
      doc.setTextColor(...(topic.accuracy >= 70 ? greenRgb : inkRgb));
      doc.text(
        `${topic.accuracy}% (${topic.correct}/${topic.attempts})`,
        pageWidth - marginX - 3.5,
        y + 4.5,
        { align: "right" }
      );

      const barX = marginX + 3.5;
      const barY = y + 6.7;
      const barW = contentWidth - 7;
      doc.setFillColor(...chipRgb);
      doc.roundedRect(barX, barY, barW, 1.9, 0.9, 0.9, "F");
      if (topic.accuracy > 0) {
        const topicFillRgb: Rgb =
          topic.accuracy >= 70
            ? isBlackAccent
              ? [255, 106, 43]
              : accentRgb
            : inkRgb;
        doc.setFillColor(...topicFillRgb);
        doc.roundedRect(
          barX,
          barY,
          Math.max(2, (barW * Math.min(100, topic.accuracy)) / 100),
          1.9,
          0.9,
          0.9,
          "F"
        );
      }

      y += 12;
    });

    y += 4;
  }

  // 7. Finished Quizzes Table
  if (input.quizHistory.length > 0) {
    const drawTableHeader = () => {
      doc.setFillColor(...darkCardRgb);
      doc.roundedRect(marginX, y, contentWidth, 7.5, 2, 2, "F");
      doc.setFont(bodyFont, "bold");
      doc.setFontSize(7.3);
      doc.setTextColor(...whiteRgb);
      doc.text("COURSE", marginX + 3.5, y + 5);
      doc.text("MODE", marginX + 86, y + 5);
      doc.text("SCORE", marginX + 110, y + 5);
      doc.text("ACCURACY", marginX + 133, y + 5);
      doc.text("TIME", marginX + 157, y + 5);
      doc.text("DATE", pageWidth - marginX - 3.5, y + 5, { align: "right" });
      y += 8.5;
    };

    ensureSpace(24);
    drawSectionTitle("Finished Quizzes", `${input.quizHistory.length} recorded`);
    drawTableHeader();

    input.quizHistory.forEach((session, idx) => {
      ensureSpace(9.5, () => {
        drawSectionTitle("Finished Quizzes (continued)");
        drawTableHeader();
      });

      const rowH = 8.5;
      doc.setFillColor(...(idx % 2 === 0 ? whiteRgb : altRowRgb));
      doc.setDrawColor(...borderRgb);
      doc.setLineWidth(0.2);
      doc.roundedRect(marginX, y, contentWidth, rowH, 1.5, 1.5, "FD");

      doc.setFont(bodyFont, "bold");
      doc.setFontSize(7.8);
      doc.setTextColor(...inkRgb);
      const label = pdfSafeText(`${session.course_code} - ${session.course_title}`);
      doc.text(
        doc.splitTextToSize(label, 78)[0] || "",
        marginX + 3.5,
        y + 5.4
      );

      doc.setFont(bodyFont, "normal");
      doc.setFontSize(7.5);
      doc.setTextColor(...mutedRgb);
      doc.text(session.mode === "exam" ? "Exam" : "Tutor", marginX + 86, y + 5.4);
      doc.text(
        `${Number(session.score)}/${session.total_questions}`,
        marginX + 110,
        y + 5.4
      );

      // Accuracy pill
      const pct = session.accuracy_pct;
      const isGood = pct >= 70;
      const isLow = pct < 45;
      doc.setFillColor(
        ...(isGood ? greenTintRgb : isLow ? dangerTintRgb : chipRgb)
      );
      doc.roundedRect(marginX + 132, y + 1.8, 15, 5, 2.2, 2.2, "F");
      doc.setFont(bodyFont, "bold");
      doc.setFontSize(7.3);
      doc.setTextColor(
        ...(isGood ? greenRgb : isLow ? dangerRgb : inkRgb)
      );
      doc.text(`${pct}%`, marginX + 139.5, y + 5.3, { align: "center" });

      doc.setFont(bodyFont, "normal");
      doc.setFontSize(7.5);
      doc.setTextColor(...mutedRgb);
      doc.text(formatDuration(session.elapsed_seconds), marginX + 157, y + 5.4);
      doc.text(
        formatShortDate(session.completed_at),
        pageWidth - marginX - 3.5,
        y + 5.4,
        { align: "right" }
      );

      y += rowH + 1;
    });
  } else {
    ensureSpace(18);
    doc.setFillColor(...whiteRgb);
    doc.setDrawColor(...borderRgb);
    doc.setLineWidth(0.3);
    doc.roundedRect(marginX, y, contentWidth, 16, 3.5, 3.5, "FD");
    doc.setFont(bodyFont, "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(...mutedRgb);
    doc.text(
      "Complete your first Tutor or Exam session in Quizzy to populate session history here.",
      pageWidth / 2,
      y + 9.5,
      { align: "center" }
    );
    y += 20;
  }

  // Stamp branded footer on all pages
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(...borderRgb);
    doc.setLineWidth(0.25);
    doc.line(marginX, pageHeight - 13, pageWidth - marginX, pageHeight - 13);

    doc.setFont(displayFont, "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(...inkRgb);
    doc.text(`${APP_NAME}`, marginX, pageHeight - 8);
    const brandWidth = doc.getTextWidth(APP_NAME);

    doc.setFont(bodyFont, "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(...mutedRgb);
    doc.text(`  |  ${APP_TAGLINE}`, marginX + brandWidth, pageHeight - 8);

    doc.text(
      `quizzy-ng.netlify.app  |  Page ${p} of ${totalPages}`,
      pageWidth - marginX,
      pageHeight - 8,
      { align: "right" }
    );
  }

  const todayISO = new Date().toISOString().slice(0, 10);
  const fileName = `quizzy-progress-${slugifyFilename(input.studentName)}-${todayISO}.pdf`;
  doc.save(fileName);
}
