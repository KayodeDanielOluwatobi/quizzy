"use client";

import { useEffect, useState } from "react";
import { useReducedMotion } from "framer-motion";

const KNOWN_NOTO_CODES: Record<string, string> = {
  "😂": "1f602",
  "❤️": "2764_fe0f",
  "❤": "2764",
  "🔥": "1f525",
  "👏": "1f44f",
  "😭": "1f62d",
  "😮": "1f62e",
  "💀": "1f480",
};

function toNotoCodepoint(emoji: string): string {
  const known = KNOWN_NOTO_CODES[emoji];
  if (known) return known;
  return Array.from(emoji)
    .map((ch) => ch.codePointAt(0)?.toString(16))
    .filter((hex): hex is string => Boolean(hex) && hex !== "fe0f")
    .join("_");
}

export function AnimatedEmoji({
  emoji,
  size = 22,
  animateOnceMs = 3200,
  className = "",
}: {
  emoji: string;
  size?: number;
  animateOnceMs?: number;
  className?: string;
}) {
  const reduceMotion = useReducedMotion();
  const [failedEmoji, setFailedEmoji] = useState<string | null>(null);
  const [settledKey, setSettledKey] = useState<string | null>(null);
  const code = toNotoCodepoint(emoji);
  const currentKey = `${emoji}:${code}`;

  useEffect(() => {
    if (reduceMotion || !code || animateOnceMs <= 0) return;
    const t = window.setTimeout(() => {
      setSettledKey(currentKey);
    }, animateOnceMs);
    return () => window.clearTimeout(t);
  }, [animateOnceMs, code, currentKey, reduceMotion]);

  const showFallback = Boolean(reduceMotion) || !code || failedEmoji === emoji;

  if (showFallback) {
    return (
      <span
        aria-hidden="true"
        className={`inline-flex items-center justify-center leading-none select-none ${className}`}
        style={{ fontSize: Math.round(size * 0.9), width: size, height: size }}
      >
        {emoji}
      </span>
    );
  }

  const ext = animateOnceMs > 0 && settledKey === currentKey ? "png" : "webp";

  return (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img
      src={`https://fonts.gstatic.com/s/e/notoemoji/latest/${code}/512.${ext}`}
      alt={emoji}
      width={size}
      height={size}
      loading="lazy"
      decoding="async"
      draggable={false}
      onError={() => setFailedEmoji(emoji)}
      className={`inline-block shrink-0 object-contain select-none ${className}`}
      style={{ width: size, height: size }}
    />
  );
}
