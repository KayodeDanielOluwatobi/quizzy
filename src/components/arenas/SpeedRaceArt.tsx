"use client";

import { useCardArtPlayback } from "./useCardArtPlayback";
import "./arenaCardArt.css";

export function SpeedRaceArt({ className = "" }: { className?: string }) {
  const { containerRef, phase, isPaused } = useCardArtPlayback(1800);

  return (
    <div
      ref={containerRef}
      data-phase={phase}
      data-paused={isPaused ? "true" : "false"}
      aria-hidden="true"
      className={`sr-art-root pointer-events-none select-none ${className}`}
    >
      <svg
        className="sr-art-svg block h-full w-full"
        viewBox="0 0 300 150"
        preserveAspectRatio="xMidYMid meet"
        focusable="false"
        aria-hidden="true"
      >
        <g className="sr-art-ring" fill="none" stroke="#fff" strokeWidth="5">
          <ellipse cx="150" cy="104" rx="66" ry="30" />
        </g>
        <rect x="88" y="112" width="124" height="28" rx="10" fill="#1C1B19" />
        <g className="sr-art-cap">
          <path d="M104 112q0-42 46-42t46 42z" fill="#E8202E" />
          <path
            d="M118 96q8-16 26-18"
            stroke="#fff"
            strokeWidth="5"
            strokeLinecap="round"
            fill="none"
          />
        </g>
        <g className="sr-art-hand-l">
          <path
            d="M30 14L96 56"
            stroke="#8D5524"
            strokeWidth="26"
            strokeLinecap="round"
          />
          <path
            d="M92 52q24-4 44 16l-8 12q-20-8-40 0z"
            fill="#8D5524"
            stroke="#8D5524"
            strokeWidth="8"
            strokeLinejoin="round"
          />
        </g>
        <g className="sr-art-hand-r">
          <path
            d="M270 14L204 56"
            stroke="#C68642"
            strokeWidth="26"
            strokeLinecap="round"
          />
          <path
            d="M208 52q-24-4-44 16l8 12q20-8 40 0z"
            fill="#C68642"
            stroke="#C68642"
            strokeWidth="8"
            strokeLinejoin="round"
          />
        </g>
        <rect className="sr-art-flash" width="300" height="150" fill="#fff" />
        <text
          className="sr-art-pt"
          x="150"
          y="40"
          textAnchor="middle"
          fontSize="36"
          fontWeight="800"
          fill="#1C1B19"
        >
          +10
        </text>
      </svg>
    </div>
  );
}
