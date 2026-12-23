"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import { triggerHaptic } from "@/lib/haptics";

export interface SearchableOption {
  value: string;
  label: string;
  subtitle?: string;
  keywords?: string;
  leading?: ReactNode;
}

interface SearchableSelectSheetProps {
  open: boolean;
  title: string;
  searchPlaceholder?: string;
  options: readonly SearchableOption[];
  value: string;
  hapticsEnabled?: boolean;
  allowCustom?: boolean;
  showSearch?: boolean;
  onSelect: (value: string) => void;
  onClose: () => void;
}

export function SearchableSelectSheet({
  open,
  title,
  searchPlaceholder = "Search...",
  options,
  value,
  hapticsEnabled = true,
  allowCustom = false,
  showSearch = true,
  onSelect,
  onClose,
}: SearchableSelectSheetProps) {
  const [query, setQuery] = useState("");
  const [viewportBox, setViewportBox] = useState<{
    top: number;
    height: number;
  } | null>(null);

  useEffect(() => {
    if (!open || typeof window === "undefined") return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const vv = window.visualViewport;
    let rafId = 0;

    const syncViewport = () => {
      if (!vv) return;
      const top = Math.max(0, Math.round(vv.offsetTop));
      const height = Math.round(vv.height);
      setViewportBox((prev) =>
        prev && prev.top === top && prev.height === height
          ? prev
          : { top, height }
      );
    };

    if (vv) {
      rafId = window.requestAnimationFrame(syncViewport);
      vv.addEventListener("resize", syncViewport);
      vv.addEventListener("scroll", syncViewport);
      window.addEventListener("resize", syncViewport);
    }

    return () => {
      document.body.style.overflow = prevOverflow;
      if (rafId) window.cancelAnimationFrame(rafId);
      if (vv) {
        vv.removeEventListener("resize", syncViewport);
        vv.removeEventListener("scroll", syncViewport);
        window.removeEventListener("resize", syncViewport);
      }
    };
  }, [open]);

  useEffect(() => {
    if (!open || typeof window === "undefined") return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setQuery("");
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const trimmedQuery = query.trim();

  const filtered = useMemo(() => {
    if (!trimmedQuery) return options;
    const q = trimmedQuery.toLowerCase();
    return options.filter((opt) => {
      const hay = `${opt.label} ${opt.subtitle || ""} ${opt.keywords || ""}`.toLowerCase();
      return hay.includes(q);
    });
  }, [options, trimmedQuery]);

  const hasExactMatch = useMemo(() => {
    if (!trimmedQuery) return true;
    const q = trimmedQuery.toLowerCase();
    return options.some(
      (opt) =>
        opt.label.toLowerCase() === q || opt.value.toLowerCase() === q
    );
  }, [options, trimmedQuery]);

  const handleClose = () => {
    setQuery("");
    onClose();
  };

  const handlePick = (nextValue: string) => {
    triggerHaptic("tap", hapticsEnabled);
    setQuery("");
    onSelect(nextValue);
    onClose();
  };

  if (typeof document === "undefined") return null;

  const activeViewport = open ? viewportBox : null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={handleClose}
          style={
            activeViewport
              ? { top: activeViewport.top, height: activeViewport.height }
              : { top: 0, bottom: 0 }
          }
          className="fixed right-0 left-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-[2px] sm:items-center sm:p-4"
        >
          <motion.div
            initial={{ y: "100%", opacity: 0.6 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: "100%", opacity: 0 }}
            transition={{ type: "spring", stiffness: 320, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className={`flex ${
              showSearch
                ? "h-[min(560px,92%)] sm:h-[min(560px,82%)]"
                : "max-h-[85%]"
            } max-h-[94%] w-full max-w-md flex-col overflow-hidden rounded-t-[28px] border border-hairline bg-paper text-ink shadow-2xl sm:rounded-[28px]`}
          >
            {/* Drag handle on mobile + Header */}
            <div className="shrink-0 border-b border-hairline px-5 pt-3 pb-3.5">
              <div className="mx-auto mb-3 h-1.5 w-11 rounded-full bg-ink/15 sm:hidden" />
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display text-lg font-extrabold text-ink">
                  {title}
                </h2>
                <button
                  type="button"
                  onClick={handleClose}
                  aria-label="Close picker"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-chip text-ink transition-colors hover:bg-ink/10"
                >
                  <HugeiconsIcon icon={Cancel01Icon} size={17} />
                </button>
              </div>

              {showSearch && (
                <div className="relative mt-3">
                  <svg
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill="none"
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted-ink"
                  >
                    <circle
                      cx="11"
                      cy="11"
                      r="7"
                      stroke="currentColor"
                      strokeWidth="2.2"
                    />
                    <path
                      d="m16.5 16.5 4 4"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                    />
                  </svg>
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={searchPlaceholder}
                    aria-label={searchPlaceholder}
                    className="w-full rounded-full border border-hairline bg-surface py-2.5 pr-9 pl-9.5 text-base font-semibold text-ink placeholder:text-muted-ink focus:border-ink focus:outline-none sm:text-sm"
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => setQuery("")}
                      aria-label="Clear search"
                      className="absolute top-1/2 right-2.5 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full bg-chip text-ink"
                    >
                      <HugeiconsIcon icon={Cancel01Icon} size={12} />
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Option List */}
            <div className="custom-scrollbar min-h-0 flex-1 space-y-1.5 overflow-y-auto px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
              {filtered.map((opt) => {
                const active = opt.value === value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => handlePick(opt.value)}
                    data-squircle className={`flex w-full items-center justify-between gap-3 rounded-[16px] border px-4 py-3 text-left transition-colors ${
                      active
                        ? "border-ink/15 bg-accent-tint/70 font-extrabold text-ink"
                        : "border-transparent bg-surface font-semibold text-ink hover:border-hairline hover:bg-chip/40"
                    }`}
                  >
                    {opt.leading && (
                      <span className="flex shrink-0 items-center">
                        {opt.leading}
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm">{opt.label}</p>
                      {opt.subtitle && (
                        <p className="mt-0.5 truncate text-[11px] font-medium text-muted-ink">
                          {opt.subtitle}
                        </p>
                      )}
                    </div>
                    {active && (
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent text-on-accent">
                        <HugeiconsIcon icon={Tick02Icon} size={13} />
                      </span>
                    )}
                  </button>
                );
              })}

              {filtered.length === 0 && (
                <p className="py-6 text-center text-xs text-muted-ink">
                  No matches found for &ldquo;{trimmedQuery}&rdquo;.
                </p>
              )}

              {allowCustom && trimmedQuery && !hasExactMatch && (
                <button
                  type="button"
                  onClick={() => handlePick(trimmedQuery)}
                  data-squircle className="accent-transition mt-1 flex w-full items-center justify-between gap-3 rounded-[16px] border border-dashed border-ink/25 bg-accent-tint/45 px-4 py-3 text-left text-sm font-bold text-ink"
                >
                  <span className="truncate">
                    Use &ldquo;{trimmedQuery}&rdquo;
                  </span>
                  <span className="shrink-0 rounded-full bg-ink px-2.5 py-0.5 text-[10px] font-extrabold text-paper">
                    Custom
                  </span>
                </button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
