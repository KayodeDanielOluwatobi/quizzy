"use client";

import { useCardArtPlayback } from "./useCardArtPlayback";
import "./arenaCardArt.css";

export function WordRushArt({ className = "" }: { className?: string }) {
  const { containerRef, phase, isPaused } = useCardArtPlayback(3400);

  return (
    <div
      ref={containerRef}
      data-phase={phase}
      data-paused={isPaused ? "true" : "false"}
      aria-hidden="true"
      className={`wr-art-root pointer-events-none select-none ${className}`}
    >
      <svg
        className="wr-art-svg block h-full w-full"
        viewBox="0 0 300 150"
        preserveAspectRatio="xMidYMid meet"
        fontSize="28"
        fontWeight="700"
        textAnchor="middle"
        focusable="false"
        aria-hidden="true"
      >
        <g fill="#fff">
          <rect x="30" y="34" width="44" height="56" rx="10" />
          <rect x="79" y="34" width="44" height="56" rx="10" />
          <rect x="226" y="34" width="44" height="56" rx="10" />
        </g>
        <g fill="#1C1B19">
          <rect x="128" y="34" width="44" height="56" rx="10" opacity=".25" />
          <rect x="177" y="34" width="44" height="56" rx="10" opacity=".25" />
          <text x="52" y="72">
            Z
          </text>
          <text x="101" y="72">
            E
          </text>
          <text x="248" y="72">
            A
          </text>
        </g>
        <g className="wr-art-f1">
          <rect x="128" y="34" width="44" height="56" rx="10" fill="#1C1B19" />
          <text x="150" y="72" fill="#fff">
            B
          </text>
        </g>
        <g className="wr-art-f2">
          <rect x="177" y="34" width="44" height="56" rx="10" fill="#1C1B19" />
          <text x="199" y="72" fill="#fff">
            R
          </text>
        </g>
        <g
          className="wr-art-win"
          fill="none"
          stroke="#fff"
          strokeWidth="5"
          strokeLinecap="round"
        >
          <rect x="22" y="26" width="256" height="72" rx="16" />
          <path d="M14 16l-8-8M286 16l8-8M14 108l-8 8M286 108l8 8" />
        </g>
        <g className="wr-art-cf" strokeWidth="8" strokeLinecap="round">
          <path stroke="#E8202E" d="M40 20l6 8M230 14l-8 10M20 80h10" />
          <path stroke="#00C2FF" d="M100 12v10M270 70l10 4M200 112l6 8" />
          <path stroke="#fff" d="M160 8l4 10M60 112l-6 8M284 30l-10 4" />
        </g>
        <text className="wr-art-pt" x="150" y="26" fontSize="24" fill="#1C1B19">
          +20
        </text>
        <rect x="40" y="122" width="220" height="10" rx="5" fill="#fff" />
        <rect
          className="wr-art-bar"
          x="40"
          y="122"
          width="220"
          height="10"
          rx="5"
          fill="#1C1B19"
        />
      </svg>
    </div>
  );
}
