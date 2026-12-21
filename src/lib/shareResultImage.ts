import { APP_NAME, APP_TAGLINE, getAccentSwatch } from "@/lib/brand";

export interface ShareTopicBar {
  title: string;
  pct: number;
  isStrong: boolean;
}

export interface ShareResultImageInput {
  courseCode: string;
  courseTitle: string;
  mode: "tutor" | "exam";
  studentName: string;
  percentage: number;
  earnedScore: number;
  total: number;
  headline: string;
  streakCount: number;
  xpEarned: number;
  timeTakenText: string;
  accentColor?: string | null;
  topicBars: ShareTopicBar[];
}

let cachedCanvasFontsPromise: Promise<{
  displayFont: string;
  bodyFont: string;
}> | null = null;

function resolveBrandFonts(): { displayFont: string; bodyFont: string } {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return { displayFont: "sans-serif", bodyFont: "sans-serif" };
  }

  const bodyFont =
    getComputedStyle(document.body).fontFamily || "Plus Jakarta Sans, sans-serif";

  const probe = document.createElement("span");
  probe.className = "font-display";
  probe.style.position = "absolute";
  probe.style.visibility = "hidden";
  document.body.appendChild(probe);
  const displayFont = getComputedStyle(probe).fontFamily || bodyFont;
  document.body.removeChild(probe);

  return { displayFont, bodyFont };
}

function ensureCanvasBrandFonts(): Promise<{
  displayFont: string;
  bodyFont: string;
}> {
  if (typeof window === "undefined" || typeof FontFace === "undefined") {
    return Promise.resolve(resolveBrandFonts());
  }

  if (cachedCanvasFontsPromise) {
    return cachedCanvasFontsPromise;
  }

  cachedCanvasFontsPromise = (async () => {
    const specs: Array<{
      family: string;
      url: string;
      weight: string;
    }> = [
      {
        family: "SabilityDisplay",
        url: "url(/fonts/BricolageGrotesque-Bold.ttf)",
        weight: "700",
      },
      {
        family: "SabilityDisplay",
        url: "url(/fonts/BricolageGrotesque-ExtraBold.ttf)",
        weight: "800",
      },
      {
        family: "SabilityBody",
        url: "url(/fonts/PlusJakartaSans-Regular.ttf)",
        weight: "500",
      },
      {
        family: "SabilityBody",
        url: "url(/fonts/PlusJakartaSans-SemiBold.ttf)",
        weight: "600",
      },
      {
        family: "SabilityBody",
        url: "url(/fonts/PlusJakartaSans-Bold.ttf)",
        weight: "700",
      },
    ];

    const results = await Promise.allSettled(
      specs.map(async ({ family, url, weight }) => {
        const face = new FontFace(family, url, { weight, style: "normal" });
        const loaded = await face.load();
        document.fonts?.add(loaded);
        return family;
      })
    );

    const hasDisplay = results.some(
      (r) => r.status === "fulfilled" && r.value === "SabilityDisplay"
    );
    const hasBody = results.some(
      (r) => r.status === "fulfilled" && r.value === "SabilityBody"
    );

    if (hasDisplay || hasBody) {
      const fallback = resolveBrandFonts();
      return {
        displayFont: hasDisplay
          ? '"SabilityDisplay", sans-serif'
          : fallback.displayFont,
        bodyFont: hasBody ? '"SabilityBody", sans-serif' : fallback.bodyFont,
      };
    }

    return resolveBrandFonts();
  })();

  return cachedCanvasFontsPromise;
}

function loadAppIconImage(): Promise<HTMLImageElement | null> {
  if (typeof window === "undefined") return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = "/icons/icon-192.png";
  });
}

function drawVectorBrandIcon(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number
) {
  ctx.save();
  ctx.fillStyle = "#FF6A2B";
  ctx.beginPath();
  ctx.roundRect(x, y, size, size, size * 0.24);
  ctx.fill();

  const cx = x + size * 0.48;
  const cy = y + size * 0.48;
  const r = size * 0.26;
  ctx.strokeStyle = "#FFFFFF";
  ctx.lineWidth = Math.max(2, size * 0.11);
  ctx.lineCap = "round";

  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(cx + r * 0.72, cy + r * 0.72);
  ctx.lineTo(x + size * 0.81, y + size * 0.81);
  ctx.stroke();

  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.085, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function fitText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let trimmed = text;
  while (trimmed.length > 1 && ctx.measureText(`${trimmed}...`).width > maxWidth) {
    trimmed = trimmed.slice(0, -1);
  }
  return `${trimmed}...`;
}

export async function renderBrandedResultCardBlob(
  input: ShareResultImageInput
): Promise<Blob | null> {
  if (typeof document === "undefined") return null;

  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed with available fonts
    }
  }

  const [iconImg, { displayFont, bodyFont }] = await Promise.all([
    loadAppIconImage(),
    ensureCanvasBrandFonts(),
  ]);
  const swatch = getAccentSwatch(input.accentColor);
  const isBlackAccent = swatch.id === "black";
  const darkAccent = isBlackAccent ? "#FF6A2B" : swatch.darkHex || swatch.hex;
  const lightAccent = isBlackAccent ? "#1C1B19" : swatch.hex;

  const canvas = document.createElement("canvas");
  canvas.width = 900;
  canvas.height = 1140;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  // 1. Warm paper background + top accent stripe
  ctx.fillStyle = "#F4F1EC";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = darkAccent;
  ctx.fillRect(0, 0, canvas.width, 10);

  // Subtle ambient glow behind bottom footer
  const bottomGlow = ctx.createRadialGradient(450, 1020, 40, 450, 1020, 440);
  bottomGlow.addColorStop(0, swatch.tint);
  bottomGlow.addColorStop(1, "rgba(244,241,236,0)");
  ctx.fillStyle = bottomGlow;
  ctx.fillRect(0, 580, 900, 560);

  // 2. Top Branded Bar: Sability App Icon + Wordmark + Mode Pill
  const padX = 56;
  const cardW = canvas.width - padX * 2;

  if (iconImg) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(padX, 46, 56, 56, 14);
    ctx.clip();
    ctx.drawImage(iconImg, padX, 46, 56, 56);
    ctx.restore();
  } else {
    drawVectorBrandIcon(ctx, padX, 46, 56);
  }

  ctx.fillStyle = "#1C1B19";
  ctx.font = `800 34px ${displayFont}`;
  ctx.fillText(APP_NAME, padX + 72, 74);

  ctx.fillStyle = "#6B6760";
  ctx.font = `500 19px ${bodyFont}`;
  ctx.fillText(APP_TAGLINE, padX + 72, 99);

  // Course + Mode badge on top right
  const modeLabel = `${input.courseCode} · ${input.mode === "exam" ? "EXAM" : "TUTOR"}`;
  ctx.font = `700 20px ${bodyFont}`;
  const pillW = Math.min(280, ctx.measureText(modeLabel).width + 40);
  const pillX = canvas.width - padX - pillW;
  ctx.fillStyle = "#14130F";
  ctx.beginPath();
  ctx.roundRect(pillX, 52, pillW, 44, 22);
  ctx.fill();

  ctx.fillStyle = "#FFFFFF";
  ctx.textAlign = "center";
  ctx.fillText(modeLabel, pillX + pillW / 2, 81);
  ctx.textAlign = "left";

  // Course subtitle
  ctx.fillStyle = "#6B6760";
  ctx.font = `600 22px ${bodyFont}`;
  ctx.fillText(
    fitText(ctx, `${input.courseCode} · ${input.courseTitle}`, cardW),
    padX,
    144
  );

  // 3. Dark Obsidian Branded Hero Score Card
  const heroY = 168;
  const heroH = 382;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(padX, heroY, cardW, heroH, 32);
  ctx.clip();

  ctx.fillStyle = "#14130F";
  ctx.fillRect(padX, heroY, cardW, heroH);

  // Subtle internal accent mesh glow
  const heroGlow = ctx.createRadialGradient(
    padX + cardW * 0.82,
    heroY + 70,
    20,
    padX + cardW * 0.82,
    heroY + 70,
    360
  );
  heroGlow.addColorStop(0, `${darkAccent}40`);
  heroGlow.addColorStop(1, "rgba(20,19,15,0)");
  ctx.fillStyle = heroGlow;
  ctx.fillRect(padX, heroY, cardW, heroH);

  // Left side of Hero Card: Big Percentage + Fraction + Headline
  ctx.fillStyle = darkAccent;
  ctx.font = `800 124px ${displayFont}`;
  ctx.fillText(`${input.percentage}%`, padX + 44, heroY + 158);

  ctx.fillStyle = "#FFFFFF";
  ctx.font = `800 32px ${displayFont}`;
  const headlineLine = fitText(
    ctx,
    `${input.earnedScore}/${input.total} · ${input.headline}`,
    cardW - 260
  );
  ctx.fillText(headlineLine, padX + 44, heroY + 224);

  // Right side of Hero Card: Circular Progress Ring
  const ringCx = padX + cardW - 116;
  const ringCy = heroY + 144;
  const ringR = 68;

  ctx.strokeStyle = "rgba(255,255,255,0.12)";
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(ringCx, ringCy, ringR, 0, Math.PI * 2);
  ctx.stroke();

  if (input.percentage > 0) {
    const startAngle = -Math.PI / 2;
    const endAngle = startAngle + (Math.PI * 2 * Math.min(100, input.percentage)) / 100;
    ctx.strokeStyle = darkAccent;
    ctx.lineWidth = 14;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(ringCx, ringCy, ringR, startAngle, endAngle);
    ctx.stroke();
  }

  ctx.fillStyle = "#FFFFFF";
  ctx.font = `700 22px ${displayFont}`;
  ctx.textAlign = "center";
  ctx.fillText(`${input.earnedScore}/${input.total}`, ringCx, ringCy + 8);
  ctx.textAlign = "left";

  // Bottom stats strip inside Hero Card
  ctx.strokeStyle = "rgba(255,255,255,0.12)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(padX + 44, heroY + 286);
  ctx.lineTo(padX + cardW - 44, heroY + 286);
  ctx.stroke();

  ctx.fillStyle = "rgba(255,255,255,0.88)";
  ctx.font = `600 23px ${bodyFont}`;
  ctx.fillText(
    fitText(
      ctx,
      `${input.studentName} · ${input.streakCount} day streak · +${input.xpEarned} XP · ${input.timeTakenText}`,
      cardW - 88
    ),
    padX + 44,
    heroY + 336
  );

  ctx.restore();

  // 4. Topic Highlights Card
  const topicsY = 582;
  ctx.fillStyle = "#1C1B19";
  ctx.font = `800 26px ${displayFont}`;
  ctx.fillText("Topic highlights", padX, topicsY);

  const visibleBars = input.topicBars.slice(0, 4);
  if (visibleBars.length === 0) {
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.roundRect(padX, topicsY + 22, cardW, 100, 22);
    ctx.fill();

    ctx.fillStyle = "#6B6760";
    ctx.font = `500 21px ${bodyFont}`;
    ctx.fillText("Completed session recorded on Sability.", padX + 28, topicsY + 78);
  } else {
    visibleBars.forEach((bar, i) => {
      const y = topicsY + 24 + i * 94;
      ctx.fillStyle = "#FFFFFF";
      ctx.strokeStyle = "rgba(28,27,25,0.10)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(padX, y, cardW, 78, 18);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#1C1B19";
      ctx.font = `700 21px ${bodyFont}`;
      ctx.fillText(fitText(ctx, bar.title, cardW - 120), padX + 24, y + 32);

      ctx.fillStyle = bar.isStrong ? lightAccent : "#1C1B19";
      ctx.font = `800 21px ${displayFont}`;
      ctx.textAlign = "right";
      ctx.fillText(`${bar.pct}%`, padX + cardW - 24, y + 32);
      ctx.textAlign = "left";

      // Progress bar track
      const trackX = padX + 24;
      const trackY = y + 48;
      const trackW = cardW - 48;
      ctx.fillStyle = "#E6E2DA";
      ctx.beginPath();
      ctx.roundRect(trackX, trackY, trackW, 13, 6.5);
      ctx.fill();

      if (bar.pct > 0) {
        ctx.fillStyle = bar.isStrong ? lightAccent : "#1C1B19";
        ctx.beginPath();
        ctx.roundRect(
          trackX,
          trackY,
          Math.max(16, (trackW * Math.min(100, bar.pct)) / 100),
          13,
          6.5
        );
        ctx.fill();
      }
    });
  }

  // 5. Branded Footer
  const footerY = 1044;
  ctx.strokeStyle = "rgba(28,27,25,0.12)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(padX, footerY);
  ctx.lineTo(padX + cardW, footerY);
  ctx.stroke();

  ctx.fillStyle = "#1C1B19";
  ctx.font = `800 22px ${displayFont}`;
  ctx.fillText(APP_NAME, padX, footerY + 42);
  const brandW = ctx.measureText(APP_NAME).width;

  ctx.fillStyle = "#6B6760";
  ctx.font = `500 19px ${bodyFont}`;
  ctx.fillText("·  Practice like it's exam day.", padX + brandW + 12, footerY + 42);

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), "image/png");
  });
}
