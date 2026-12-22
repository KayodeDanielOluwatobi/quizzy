"use client";

import { useRouter } from "next/navigation";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowLeft01Icon } from "@hugeicons/core-free-icons";

interface LegalBackButtonProps {
  fallbackHref?: string;
  label?: string;
}

export function LegalBackButton({
  fallbackHref = "/",
  label = "Back",
}: LegalBackButtonProps) {
  const router = useRouter();

  const handleBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.replace(fallbackHref);
    }
  };

  return (
    <button
      type="button"
      onClick={handleBack}
      className="inline-flex min-h-11 items-center gap-2 rounded-full border border-hairline bg-surface-raised px-5 py-2.5 text-sm font-bold text-ink shadow-xs transition-colors hover:bg-chip active:scale-95"
    >
      <HugeiconsIcon icon={ArrowLeft01Icon} size={18} strokeWidth={2.1} />
      <span>{label}</span>
    </button>
  );
}
