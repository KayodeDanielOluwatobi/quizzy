"use client";

import { APP_NAME } from "@/lib/brand";

export function BrandMark({
  tone = "dark",
  size = "md",
}: {
  tone?: "dark" | "light";
  size?: "sm" | "md";
}) {
  const boxSize = size === "sm" ? "h-8 w-8 rounded-[10px]" : "h-9 w-9 rounded-[12px]";
  const textColor = tone === "light" ? "text-white" : "text-ink";

  return (
    <div className="inline-flex items-center gap-2.5">
      <div
        className={`${boxSize} flex items-center justify-center bg-[var(--brand)] shadow-sm`}
        aria-hidden="true"
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <circle
            cx="11.5"
            cy="11.5"
            r="6.25"
            stroke="#FFFFFF"
            strokeWidth="2.6"
          />
          <path
            d="M15.8 15.8L19.5 19.5"
            stroke="#FFFFFF"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <circle cx="11.5" cy="11.5" r="2" fill="#FFFFFF" />
        </svg>
      </div>
      <span
        className={`font-display text-[19px] font-bold tracking-tight ${textColor}`}
      >
        {APP_NAME}
      </span>
    </div>
  );
}
