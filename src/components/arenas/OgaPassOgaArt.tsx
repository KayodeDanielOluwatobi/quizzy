"use client";

import { useCardArtPlayback } from "./useCardArtPlayback";
import "./arenaCardArt.css";

export function OgaPassOgaArt({ className = "" }: { className?: string }) {
  const { containerRef, phase, isPaused } = useCardArtPlayback(2600);

  return (
    <div
      ref={containerRef}
      data-phase={phase}
      data-paused={isPaused ? "true" : "false"}
      aria-hidden="true"
      className={`oga-art-root pointer-events-none select-none ${className}`}
    >
      <svg
        className="oga-art-svg block h-full w-full"
        viewBox="0 0 300 150"
        preserveAspectRatio="xMidYMid meet"
        focusable="false"
        aria-hidden="true"
      >
        <path
          className="oga-art-boom"
          d="M62 66l7 17 18-6-9 17 15 9-19 3 1 20-13-15-13 15 1-20-19-3 15-9-9-17 18 6z"
          fill="#FFE45C"
        />
        <rect x="40" y="134" width="220" height="12" rx="6" fill="#1C1B19" />
        <g className="oga-art-arm" fill="none" strokeLinecap="round">
          <path d="M94 126Q108 92 144 66" stroke="#8D5524" strokeWidth="30" />
          <path d="M206 126Q192 92 156 66" stroke="#C68642" strokeWidth="30" />
          <path d="M94 126L106 106" stroke="#1C1B19" strokeWidth="36" />
          <path d="M206 126L194 106" stroke="#fff" strokeWidth="36" />
          <rect x="126" y="36" width="48" height="42" rx="17" fill="#C68642" />
          <path d="M128 56Q134 30 156 36L168 50Q148 48 142 74Z" fill="#8D5524" />
          <path d="M155 50h17M153 60h20M151 69h18" stroke="#8D5524" strokeWidth="3.5" />
        </g>
        <path
          className="oga-art-sweat"
          d="M222 40q8 12 0 15q-8-3 0-15zM76 34q6 9 0 12q-6-3 0-12z"
          fill="#fff"
        />
      </svg>
    </div>
  );
}
