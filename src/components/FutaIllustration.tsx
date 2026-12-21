"use client";

import { motion } from "framer-motion";

export function FutaIllustration({ isFuta = true }: { isFuta?: boolean }) {
  return (
    <div className="relative flex w-full items-center justify-center overflow-hidden pt-6 pb-2">
      <svg
        viewBox="0 0 360 280"
        className="w-full max-w-[360px] h-auto select-none"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label={isFuta ? "FUTA campus illustration" : "University campus illustration"}
      >
        {/* Warm horizon sun */}
        <motion.circle
          initial={{ scale: 0.85, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 220, damping: 24 }}
          cx="236"
          cy="104"
          r="56"
          fill="var(--accent)"
        />

        {/* Subtle ground band */}
        <rect x="0" y="216" width="360" height="64" rx="4" fill="var(--illus-ground)" />

        {/* Left academic block with crisp grid windows */}
        <motion.g
          initial={{ y: 18, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.08, type: "spring", stiffness: 260, damping: 26 }}
        >
          <rect x="64" y="122" width="124" height="94" rx="6" fill="var(--illus-building)" />
          {[0, 1, 2].map((row) =>
            [0, 1, 2, 3].map((col) => (
              <rect
                key={`${row}-${col}`}
                x={82 + col * 24}
                y={138 + row * 19}
                width="13"
                height="11"
                rx="2"
                fill="var(--illus-window)"
              />
            ))
          )}
        </motion.g>

        {/* Tall iconic campus clock/senate tower */}
        <motion.g
          initial={{ y: 24, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.14, type: "spring", stiffness: 260, damping: 26 }}
        >
          <rect x="206" y="76" width="50" height="140" rx="6" fill="var(--illus-building)" />
          <rect x="218" y="90" width="26" height="8" rx="4" fill="var(--accent)" />
        </motion.g>

        {/* Right companion hall */}
        <motion.g
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.18, type: "spring", stiffness: 260, damping: 26 }}
        >
          <rect x="268" y="138" width="44" height="78" rx="6" fill="var(--illus-hall)" />
        </motion.g>

        {/* Floating warm accent orb */}
        <motion.circle
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 0.72 }}
          transition={{ delay: 0.22, type: "spring", stiffness: 240, damping: 20 }}
          cx="48"
          cy="210"
          r="20"
          fill="var(--accent)"
        />
      </svg>
    </div>
  );
}
