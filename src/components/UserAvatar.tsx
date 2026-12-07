"use client";

import { useEffect, useState } from "react";

interface UserAvatarProps {
  avatarUrl: string | null;
  name: string;
  size?: "sm" | "lg";
}

type AvatarKind = "photo" | "placeholder";

function isKnownPlaceholderUrl(url: string | null): boolean {
  if (!url) return true;
  const trimmed = url.trim();
  if (!trimmed) return true;
  return trimmed.includes("default-user");
}

function getCachedKind(url: string | null): AvatarKind | null {
  if (!url || isKnownPlaceholderUrl(url)) return "placeholder";
  if (typeof window === "undefined") return null;
  try {
    const cached = localStorage.getItem(`quizzy_dp_kind:${url}`);
    if (cached === "photo" || cached === "placeholder") return cached;
  } catch {
    // Ignore storage errors
  }
  return null;
}

function cacheKind(url: string, kind: AvatarKind) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(`quizzy_dp_kind:${url}`, kind);
  } catch {
    // Ignore storage errors
  }
}

/**
 * Inspects a 24x24 sample of an avatar image to detect Google's flat-color + white-letter
 * auto-generated placeholder images vs real user photos.
 */
function looksLikeGeneratedLetterAvatar(img: HTMLImageElement): boolean {
  try {
    const size = 24;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return false;

    ctx.drawImage(img, 0, 0, size, size);
    const { data } = ctx.getImageData(0, 0, size, size);

    const sampleAt = (x: number, y: number): [number, number, number] => {
      const i = (y * size + x) * 4;
      return [data[i], data[i + 1], data[i + 2]];
    };

    const corners = [
      sampleAt(1, 1),
      sampleAt(size - 2, 1),
      sampleAt(1, size - 2),
      sampleAt(size - 2, size - 2),
    ];

    const [br, bg, bb] = corners[0];
    const cornersMatch = corners.every(
      ([r, g, b]) =>
        Math.abs(r - br) <= 14 &&
        Math.abs(g - bg) <= 14 &&
        Math.abs(b - bb) <= 14
    );

    if (!cornersMatch) return false;

    // Count pixels lying closely on the linear blend between background color (t=0) and white (t=1)
    let onWhiteRamp = 0;
    const totalPixels = size * size;
    const dr = 255 - br;
    const dg = 255 - bg;
    const db = 255 - bb;
    const denom = dr * dr + dg * dg + db * db;

    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];

      if (denom < 25) {
        if (
          Math.abs(r - br) <= 18 &&
          Math.abs(g - bg) <= 18 &&
          Math.abs(b - bb) <= 18
        ) {
          onWhiteRamp++;
        }
        continue;
      }

      const rawT =
        ((r - br) * dr + (g - bg) * dg + (b - bb) * db) / denom;
      const t = Math.max(0, Math.min(1, rawT));
      const projR = br + dr * t;
      const projG = bg + dg * t;
      const projB = bb + db * t;

      const err =
        Math.abs(r - projR) + Math.abs(g - projG) + Math.abs(b - projB);
      if (err <= 42) {
        onWhiteRamp++;
      }
    }

    return onWhiteRamp / totalPixels >= 0.9;
  } catch {
    return false;
  }
}

export function UserAvatar({
  avatarUrl,
  name,
  size = "sm",
}: UserAvatarProps) {
  const [detectedByUrl, setDetectedByUrl] = useState<
    Record<string, AvatarKind>
  >({});
  const [imgFailed, setImgFailed] = useState(false);

  const cachedKind = getCachedKind(avatarUrl);
  const currentKind: AvatarKind | null =
    cachedKind ?? (avatarUrl ? detectedByUrl[avatarUrl] ?? null : "placeholder");

  useEffect(() => {
    if (!avatarUrl || isKnownPlaceholderUrl(avatarUrl) || cachedKind) {
      return;
    }

    let cancelled = false;
    const probe = new window.Image();
    probe.crossOrigin = "anonymous";

    probe.onload = () => {
      if (cancelled) return;
      const kind: AvatarKind = looksLikeGeneratedLetterAvatar(probe)
        ? "placeholder"
        : "photo";
      cacheKind(avatarUrl, kind);
      setDetectedByUrl((prev) => ({ ...prev, [avatarUrl]: kind }));
    };

    probe.onerror = () => {
      if (cancelled) return;
      // Fallback: if CORS blocks pixel inspection, render image unless main <img> fails
      setDetectedByUrl((prev) => ({ ...prev, [avatarUrl]: "photo" }));
    };

    probe.src = avatarUrl;
    return () => {
      cancelled = true;
    };
  }, [avatarUrl, cachedKind]);

  const initial = (name.trim().charAt(0) || "S").toUpperCase();
  const dimensions =
    size === "lg"
      ? "h-[76px] w-[76px] text-[28px]"
      : "h-11 w-11 text-sm";

  const showPhoto = Boolean(avatarUrl && currentKind === "photo" && !imgFailed);

  if (showPhoto && avatarUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={avatarUrl}
        alt={name || "Profile photo"}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`${dimensions} shrink-0 rounded-full border border-hairline object-cover`}
      />
    );
  }

  return (
    <div
      className={`accent-transition flex shrink-0 items-center justify-center rounded-full bg-accent font-extrabold text-on-accent shadow-xs ${dimensions}`}
      aria-label={`${name || "Scholar"} initial avatar`}
    >
      {initial}
    </div>
  );
}
