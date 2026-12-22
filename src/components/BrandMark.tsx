"use client";

import { APP_NAME } from "@/lib/brand";

export function BrandMark({
  tone = "dark",
  size = "md",
}: {
  tone?: "dark" | "light";
  size?: "sm" | "md";
}) {
  const textColor = tone === "light" ? "text-white" : "text-ink";
  const textSize = size === "sm" ? "text-[18px]" : "text-[20px]";

  return (
    <div className="inline-flex items-center">
      <span
        className={`font-display ${textSize} font-extrabold tracking-tight ${textColor}`}
      >
        {APP_NAME}
      </span>
    </div>
  );
}
