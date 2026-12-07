"use client";

import React from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowDown01Icon } from "@hugeicons/core-free-icons";

interface SelectFieldProps
  extends React.SelectHTMLAttributes<HTMLSelectElement> {
  surface?: "surface" | "paper";
}

export function SelectField({
  surface = "surface",
  className = "",
  children,
  ...rest
}: SelectFieldProps) {
  const bgClass = surface === "paper" ? "bg-paper" : "bg-surface";

  return (
    <div className="relative w-full">
      <select
        {...rest}
        className={`w-full appearance-none rounded-[16px] border border-hairline ${bgClass} py-3.5 pl-4 pr-11 text-sm font-semibold text-ink focus:outline-none focus:ring-2 focus:ring-accent ${className}`}
      >
        {children}
      </select>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-muted-ink"
      >
        <HugeiconsIcon icon={ArrowDown01Icon} size={17} />
      </span>
    </div>
  );
}
