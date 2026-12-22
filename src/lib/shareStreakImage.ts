import { APP_NAME, APP_TAGLINE } from "@/lib/brand";
import { getStreakTier } from "@/lib/streaks";

export interface ShareStreakCardInput {
  studentName: string;
  streakCount: number;
  longestStreak: number;
  school?: string | null;
}

let streakFontsPromise: Promise<{
  displayFont: string;
  bodyFont: string;
}> | null = null;

function ensureStreakFonts(): Promise<{
  displayFont: string;
  bodyFont: string;
}> {
  if (typeof window === "undefined" || typeof FontFace === "undefined") {
    return Promise.resolve({
      displayFont: "sans-serif",
      bodyFont: "sans-serif",
    });
  }
  if (streakFontsPromise) return streakFontsPromise;

  streakFontsPromise = (async () => {
    const specs = [
      {
        family: "SabilityDisplay",
        url: "url(/fonts/BricolageGrotesque-ExtraBold.ttf)",
        weight: "800",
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
    await Promise.all(
      specs.map(async (s) => {
        try {
          const ff = new FontFace(s.family, s.url, { weight: s.weight });
          await ff.load();
          document.fonts.add(ff);
        } catch {
          // Fallback to system fonts
        }
      })
    );
    return {
      displayFont: `"SabilityDisplay", "Bricolage Grotesque", sans-serif`,
      bodyFont: `"SabilityBody", "Plus Jakarta Sans", sans-serif`,
    };
  })();

  return streakFontsPromise;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export async function generateStreakCardBlob(
  input: ShareStreakCardInput
): Promise<Blob | null> {
  const { displayFont, bodyFont } = await ensureStreakFonts();
  const tier = getStreakTier(Math.max(1, input.streakCount), true);

  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  // Background gradient
  const bg = ctx.createLinearGradient(0, 0, 1080, 1350);
  bg.addColorStop(0, "#14130F");
  bg.addColorStop(0.55, "#1E1B16");
  bg.addColorStop(1, "#11100C");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1080, 1350);

  // Ambient tier glow
  const glow = ctx.createRadialGradient(540, 500, 40, 540, 500, 470);
  glow.addColorStop(0, `${tier.accentHex}55`);
  glow.addColorStop(0.55, `${tier.accentHex}1F`);
  glow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 1080, 1350);

  // Inner card border
  roundRect(ctx, 72, 72, 936, 1206, 56);
  ctx.fillStyle = "rgba(255,255,255,0.035)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.12)";
  ctx.lineWidth = 2;
  ctx.stroke();

  // Top brand wordmark
  ctx.textAlign = "center";
  ctx.fillStyle = "#F4F1EC";
  ctx.font = `800 54px ${displayFont}`;
  ctx.fillText(APP_NAME, 540, 185);

  ctx.fillStyle = "rgba(244,241,236,0.58)";
  ctx.font = `600 24px ${bodyFont}`;
  ctx.fillText("STUDY STREAK MILESTONE", 540, 234);

  // Flame icon
  const flameImg = await loadImage(tier.iconSrc);
  if (flameImg) {
    ctx.drawImage(flameImg, 400, 290, 280, 280);
  }

  // Huge streak number
  ctx.fillStyle = "#FFFFFF";
  ctx.font = `800 210px ${displayFont}`;
  ctx.fillText(String(input.streakCount), 540, 770);

  ctx.fillStyle = "rgba(255,255,255,0.88)";
  ctx.font = `700 44px ${displayFont}`;
  ctx.fillText(input.streakCount === 1 ? "DAY STREAK" : "DAYS STREAK", 540, 838);

  // Tier pill
  const pillText = `${tier.label.toUpperCase()} TIER`;
  ctx.font = `700 26px ${bodyFont}`;
  const pillW = Math.max(240, ctx.measureText(pillText).width + 72);
  roundRect(ctx, 540 - pillW / 2, 885, pillW, 64, 32);
  ctx.fillStyle = `${tier.accentHex}30`;
  ctx.fill();
  ctx.strokeStyle = `${tier.accentHex}BB`;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = "#FFFFFF";
  ctx.fillText(pillText, 540, 926);

  // Personal best & student name
  ctx.fillStyle = "rgba(244,241,236,0.92)";
  ctx.font = `700 34px ${bodyFont}`;
  ctx.fillText(input.studentName, 540, 1065);

  const metaParts = [`Personal best: ${input.longestStreak} days`];
  if (input.school) {
    metaParts.push(input.school);
  }
  ctx.fillStyle = "rgba(244,241,236,0.58)";
  ctx.font = `600 26px ${bodyFont}`;
  ctx.fillText(metaParts.join("  ·  "), 540, 1114);

  // Footer tagline (no URL per user preference)
  ctx.fillStyle = "rgba(244,241,236,0.45)";
  ctx.font = `600 22px ${bodyFont}`;
  ctx.fillText(APP_TAGLINE, 540, 1215);

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), "image/png");
  });
}

export async function shareStreakCard(
  input: ShareStreakCardInput
): Promise<"shared" | "downloaded" | "failed"> {
  try {
    const blob = await generateStreakCardBlob(input);
    if (!blob) return "failed";

    const fileName = `sability-${input.streakCount}-day-streak.png`;
    const file = new File([blob], fileName, { type: "image/png" });

    if (
      typeof navigator !== "undefined" &&
      typeof navigator.share === "function" &&
      typeof navigator.canShare === "function" &&
      navigator.canShare({ files: [file] })
    ) {
      await navigator.share({
        files: [file],
        title: `${input.streakCount}-day streak on ${APP_NAME}`,
        text: `Just hit a ${input.streakCount}-day study streak on ${APP_NAME}!`,
      });
      return "shared";
    }

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    return "downloaded";
  } catch {
    return "failed";
  }
}
