"use client";

import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { motion } from "framer-motion";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowLeft01Icon,
  ArrowRight01Icon,
  Cancel01Icon,
} from "@hugeicons/core-free-icons";
import { triggerHaptic } from "@/lib/haptics";

interface DatePickerSheetProps {
  value: string;
  minDate: string;
  hapticsEnabled: boolean;
  onSelect: (dateISO: string) => void;
  onClose: () => void;
}

const WEEKDAYS = ["S", "M", "T", "W", "T", "F", "S"] as const;

function toLocalISO(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function addDays(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return toLocalISO(d);
}

function parseInitialMonth(value: string, minDate: string): { year: number; month: number } {
  const source = value || minDate;
  const parts = source.split("-").map(Number);
  if (parts.length === 3 && !parts.some(Number.isNaN)) {
    return { year: parts[0], month: parts[1] - 1 };
  }
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() };
}

export function DatePickerSheet({
  value,
  minDate,
  hapticsEnabled,
  onSelect,
  onClose,
}: DatePickerSheetProps) {
  const initial = parseInitialMonth(value, minDate);
  const [viewYear, setViewYear] = useState(initial.year);
  const [viewMonth, setViewMonth] = useState(initial.month);

  const todayISO = toLocalISO(new Date());
  const minParts = minDate.split("-").map(Number);
  const minYear = !Number.isNaN(minParts[0]) ? minParts[0] : new Date().getFullYear();
  const minMonth = !Number.isNaN(minParts[1]) ? minParts[1] - 1 : new Date().getMonth();

  const canGoPrev =
    viewYear > minYear || (viewYear === minYear && viewMonth > minMonth);

  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleDateString(
    "en-US",
    {
      month: "long",
      year: "numeric",
    }
  );

  const calendarCells = useMemo(() => {
    const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();
    const totalDays = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: ({ day: number; iso: string } | null)[] = [];

    for (let i = 0; i < firstWeekday; i++) {
      cells.push(null);
    }
    for (let day = 1; day <= totalDays; day++) {
      const m = String(viewMonth + 1).padStart(2, "0");
      const d = String(day).padStart(2, "0");
      cells.push({ day, iso: `${viewYear}-${m}-${d}` });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const goPrevMonth = () => {
    if (!canGoPrev) return;
    triggerHaptic("tap", hapticsEnabled);
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    triggerHaptic("tap", hapticsEnabled);
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handlePick = (iso: string) => {
    if (iso < minDate) return;
    triggerHaptic("tap", hapticsEnabled);
    onSelect(iso);
  };

  if (typeof document === "undefined") return null;

  return createPortal(
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <motion.div
        initial={{ y: 20, opacity: 0, scale: 0.97 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        exit={{ y: 16, opacity: 0, scale: 0.97 }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Pick exam date"
        data-squircle className="w-full max-w-sm rounded-[28px] border border-hairline bg-paper p-5 text-ink shadow-xl"
      >

        {/* Header */}
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-extrabold text-ink">
              Pick exam date
            </h3>
            <p className="text-xs text-muted-ink">
              Tap a date to update your countdown
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close date picker"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-chip text-ink transition-colors hover:bg-ink/10"
          >
            <HugeiconsIcon icon={Cancel01Icon} size={17} />
          </button>
        </div>

        {/* Month Switcher */}
        <div data-squircle className="mt-4 flex items-center justify-between rounded-[16px] border border-hairline bg-surface px-2.5 py-2">
          <button
            type="button"
            disabled={!canGoPrev}
            onClick={goPrevMonth}
            aria-label="Previous month"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-chip text-ink transition-opacity disabled:opacity-30"
          >
            <HugeiconsIcon icon={ArrowLeft01Icon} size={16} />
          </button>

          <span className="font-display text-sm font-extrabold text-ink">
            {monthLabel}
          </span>

          <button
            type="button"
            onClick={goNextMonth}
            aria-label="Next month"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-chip text-ink transition-colors hover:bg-ink/10"
          >
            <HugeiconsIcon icon={ArrowRight01Icon} size={16} />
          </button>
        </div>

        {/* Weekday Headers */}
        <div className="mt-4 grid grid-cols-7 gap-1 text-center">
          {WEEKDAYS.map((day, idx) => (
            <span
              key={`${day}-${idx}`}
              className="py-1 text-[11px] font-bold text-muted-ink"
            >
              {day}
            </span>
          ))}
        </div>

        {/* Day Grid */}
        <div className="mt-1 grid grid-cols-7 gap-1">
          {calendarCells.map((cell, idx) => {
            if (!cell) {
              return <div key={`empty-${idx}`} className="h-10" />;
            }
            const isPast = cell.iso < minDate;
            const isSelected = cell.iso === value;
            const isToday = cell.iso === todayISO;

            return (
              <button
                key={cell.iso}
                type="button"
                disabled={isPast}
                onClick={() => handlePick(cell.iso)}
                className={`flex h-10 w-full items-center justify-center rounded-full text-xs tabular-nums transition-colors ${
                  isSelected
                    ? "accent-transition bg-accent font-extrabold text-on-accent shadow-xs"
                    : isToday
                      ? "border border-accent bg-accent-tint/55 font-bold text-ink"
                      : isPast
                        ? "cursor-not-allowed text-muted-ink/35"
                        : "font-semibold text-ink hover:bg-chip"
                }`}
              >
                {cell.day}
              </button>
            );
          })}
        </div>

        {/* Quick Presets */}
        <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-hairline pt-3.5">
          {[
            { label: "In 3 days", days: 3 },
            { label: "1 week", days: 7 },
            { label: "2 weeks", days: 14 },
            { label: "1 month", days: 30 },
          ].map((preset) => {
            const iso = addDays(preset.days);
            const active = value === iso;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => handlePick(iso)}
                className={`rounded-full px-3 py-1.5 text-[11px] font-bold transition-colors ${
                  active
                    ? "bg-ink text-paper"
                    : "bg-chip text-ink hover:bg-ink/10"
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </motion.div>
    </motion.div>,
    document.body
  );
}
