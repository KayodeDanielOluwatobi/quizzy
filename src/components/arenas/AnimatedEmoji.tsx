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
  replayOnTap = false,
  className = "",
}: {
  emoji: string;
  size?: number;
  animateOnceMs?: number;
  replayOnTap?: boolean;
  className?: string;
}) {
  const reduceMotion = useReducedMotion();
  const [failedEmoji, setFailedEmoji] = useState<string | null>(null);
  const [replayCount, setReplayCount] = useState(0);
  const [fadingKey, setFadingKey] = useState<string | null>(null);
  const [settledKey, setSettledKey] = useState<string | null>(null);
  const code = toNotoCodepoint(emoji);
  const currentKey = `${emoji}:${code}:${replayCount}`;

  useEffect(() => {
    if (reduceMotion || animateOnceMs <= 0) return;
    let unmountTimer: number | undefined;
    const fadeTimer = window.setTimeout(() => {
      setFadingKey(currentKey);
      unmountTimer = window.setTimeout(() => {
        setSettledKey(currentKey);
      }, 550);
    }, animateOnceMs);
    return () => {
      window.clearTimeout(fadeTimer);
      if (unmountTimer !== undefined) window.clearTimeout(unmountTimer);
    };
  }, [animateOnceMs, currentKey, reduceMotion]);

  const handleReplay = () => {
    if (!replayOnTap || reduceMotion) return;
    setFadingKey(null);
    setSettledKey(null);
    setReplayCount((c) => c + 1);
  };

  const interactiveProps =
    replayOnTap && !reduceMotion
      ? {
          role: "button" as const,
          tabIndex: 0,
          "aria-label": `Replay ${emoji} animation`,
          onClick: (e: React.MouseEvent) => {
            e.stopPropagation();
            handleReplay();
          },
          onKeyDown: (e: React.KeyboardEvent) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              e.stopPropagation();
              handleReplay();
            }
          },
        }
      : {};

  const showFallback = !code || failedEmoji === emoji;
  const isFading = fadingKey === currentKey;
  const isSettled = settledKey === currentKey;

  if (showFallback) {
    const animateFallback = !reduceMotion && animateOnceMs > 0 && !isSettled;
    return (
      <span
        key={replayCount}
        {...interactiveProps}
        aria-hidden={replayOnTap ? undefined : true}
        className={`inline-flex items-center justify-center leading-none select-none ${
          animateFallback ? "arena-emoji-wave" : ""
        } ${replayOnTap && !reduceMotion ? "cursor-pointer active:scale-95" : ""} ${className}`}
        style={{ fontSize: Math.round(size * 0.9), width: size, height: size }}
      >
        {emoji}
      </span>
    );
  }

  const staticUrl = `https://fonts.gstatic.com/s/e/notoemoji/latest/${code}/512.png`;
  const animatedUrl =
    replayCount > 0
      ? `https://fonts.gstatic.com/s/e/notoemoji/latest/${code}/512.webp#r=${replayCount}`
      : `https://fonts.gstatic.com/s/e/notoemoji/latest/${code}/512.webp`;

  if (reduceMotion) {
    return (
      /* eslint-disable-next-line @next/next/no-img-element */
      <img
        src={staticUrl}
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

  if (animateOnceMs <= 0) {
    return (
      /* eslint-disable-next-line @next/next/no-img-element */
      <img
        src={animatedUrl}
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

  return (
    <span
      {...interactiveProps}
      className={`relative inline-flex shrink-0 items-center justify-center select-none ${
        replayOnTap ? "cursor-pointer active:scale-95" : ""
      } ${className}`}
      style={{ width: size, height: size }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={staticUrl}
        alt={emoji}
        width={size}
        height={size}
        loading="lazy"
        decoding="async"
        draggable={false}
        onError={() => setFailedEmoji(emoji)}
        className={`h-full w-full object-contain transition-opacity duration-500 ease-out select-none ${
          isFading || isSettled ? "opacity-100" : "opacity-0"
        }`}
      />
      {!isSettled && (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          key={replayCount}
          src={animatedUrl}
          alt=""
          aria-hidden="true"
          width={size}
          height={size}
          loading="lazy"
          decoding="async"
          draggable={false}
          onError={() => setFailedEmoji(emoji)}
          className={`pointer-events-none absolute inset-0 h-full w-full object-contain transition-opacity duration-500 ease-out select-none ${
            isFading ? "opacity-0" : "opacity-100"
          }`}
        />
      )}
    </span>
  );
}
