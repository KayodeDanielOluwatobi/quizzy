"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { triggerHaptic } from "@/lib/haptics";

interface StudyHeatmapCardProps {
  dailyCounts: Record<string, number>;
  todayKey: string;
  hapticsEnabled?: boolean;
  weeks?: number;
}

interface DayCell {
  dateKey: string;
  date: Date;
  count: number;
  isToday: boolean;
  isFuture: boolean;
}

interface WeekColumn {
  days: DayCell[];
  monthLabel: string | null;
}

const MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

function toKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function parseLocalDate(key: string): Date {
  const parts = key.split("-").map(Number);
  if (parts.length === 3 && !parts.some((n) => Number.isNaN(n))) {
    return new Date(parts[0], parts[1] - 1, parts[2]);
  }
  return new Date();
}

function formatDayLabel(date: Date): string {
  return date.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

function getHeatLevel(count: number): 0 | 1 | 2 | 3 | 4 {
  if (count <= 0) return 0;
  if (count <= 4) return 1;
  if (count <= 14) return 2;
  if (count <= 29) return 3;
  return 4;
}

function getTileBackground(level: 0 | 1 | 2 | 3 | 4): string | undefined {
  switch (level) {
    case 1:
      return "color-mix(in srgb, var(--accent) 26%, var(--chip))";
    case 2:
      return "color-mix(in srgb, var(--accent) 52%, var(--chip))";
    case 3:
      return "color-mix(in srgb, var(--accent) 76%, var(--chip))";
    case 4:
      return "var(--accent)";
    default:
      return undefined;
  }
}

export function StudyHeatmapCard({
  dailyCounts,
  todayKey,
  hapticsEnabled = true,
  weeks = 18,
}: StudyHeatmapCardProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [selectedKey, setSelectedKey] = useState<string>(todayKey);

  const { columns, activeDays, totalQuestions } = useMemo(() => {
    const today = parseLocalDate(todayKey);
    const todayTime = today.getTime();
    // Monday-first weekday index: Mon=0 .. Sun=6
    const weekdayMonFirst = (today.getDay() + 6) % 7;
    const endSunday = new Date(today);
    endSunday.setDate(today.getDate() + (6 - weekdayMonFirst));

    const startMonday = new Date(endSunday);
    startMonday.setDate(endSunday.getDate() - (weeks * 7 - 1));

    const cols: WeekColumn[] = [];
    let lastMonth = -1;
    let active = 0;
    let total = 0;

    for (let w = 0; w < weeks; w++) {
      const days: DayCell[] = [];
      let monthLabel: string | null = null;

      for (let d = 0; d < 7; d++) {
        const cellDate = new Date(startMonday);
        cellDate.setDate(startMonday.getDate() + w * 7 + d);
        const dateKey = toKey(cellDate);
        const isFuture = cellDate.getTime() > todayTime && dateKey !== todayKey;
        const count = isFuture ? 0 : dailyCounts[dateKey] || 0;

        if (!isFuture) {
          if (count > 0) active += 1;
          total += count;
        }

        if (d === 0) {
          const month = cellDate.getMonth();
          if (month !== lastMonth) {
            monthLabel = MONTH_NAMES[month];
            lastMonth = month;
          }
        }

        days.push({
          dateKey,
          date: cellDate,
          count,
          isToday: dateKey === todayKey,
          isFuture,
        });
      }

      cols.push({ days, monthLabel });
    }

    return { columns: cols, activeDays: active, totalQuestions: total };
  }, [dailyCounts, todayKey, weeks]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const raf = window.requestAnimationFrame(() => {
      el.scrollLeft = el.scrollWidth;
    });
    return () => window.cancelAnimationFrame(raf);
  }, [columns.length]);

  const selectedDate = parseLocalDate(selectedKey);
  const selectedCount = dailyCounts[selectedKey] || 0;

  return (
    <section data-squircle className="space-y-3.5 rounded-[18px] border border-hairline bg-surface p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-xs font-bold uppercase tracking-wider text-muted-ink">
            Study activity
          </h3>
          <p className="mt-1 truncate text-xs font-bold text-ink">
            {formatDayLabel(selectedDate)} ·{" "}
            <span className="font-semibold text-muted-ink">
              {selectedCount > 0
                ? `${selectedCount} ${selectedCount === 1 ? "question" : "questions"}`
                : "No questions yet"}
            </span>
          </p>
        </div>
        <span className="shrink-0 rounded-full bg-chip px-2.5 py-1 text-[11px] font-bold tabular-nums text-ink">
          {activeDays} active {activeDays === 1 ? "day" : "days"}
        </span>
      </div>

      {/* Heatmap Grid */}
      <div className="flex items-start gap-2">
        {/* Weekday axis */}
        <div
          aria-hidden="true"
          className="grid shrink-0 grid-rows-7 gap-1 pt-5 text-[9px] font-semibold text-muted-ink"
        >
          <span className="flex h-[13px] items-center">Mon</span>
          <span className="h-[13px]" />
          <span className="flex h-[13px] items-center">Wed</span>
          <span className="h-[13px]" />
          <span className="flex h-[13px] items-center">Fri</span>
          <span className="h-[13px]" />
          <span className="h-[13px]" />
        </div>

        <div
          ref={scrollRef}
          className="no-scrollbar min-w-0 flex-1 overflow-x-auto pb-1"
        >
          <div className="inline-flex flex-col gap-1">
            {/* Month labels */}
            <div className="flex gap-1">
              {columns.map((col, idx) => (
                <div
                  key={`m-${idx}`}
                  className="h-4 w-[13px] overflow-visible whitespace-nowrap text-[9px] font-semibold text-muted-ink"
                >
                  {col.monthLabel || ""}
                </div>
              ))}
            </div>

            {/* Week columns */}
            <div className="flex gap-1">
              {columns.map((col, wIdx) => (
                <div key={`w-${wIdx}`} className="grid grid-rows-7 gap-1">
                  {col.days.map((cell) => {
                    const level = getHeatLevel(cell.count);
                    const bg = getTileBackground(level);
                    const isSelected = cell.dateKey === selectedKey;

                    if (cell.isFuture) {
                      return (
                        <span
                          key={cell.dateKey}
                          aria-hidden="true"
                          className="h-[13px] w-[13px] rounded-[3px] opacity-0"
                        />
                      );
                    }

                    return (
                      <button
                        key={cell.dateKey}
                        type="button"
                        onClick={() => {
                          triggerHaptic("tap", hapticsEnabled);
                          setSelectedKey(cell.dateKey);
                        }}
                        aria-label={`${formatDayLabel(cell.date)}: ${cell.count} ${
                          cell.count === 1 ? "question" : "questions"
                        }`}
                        style={bg ? { backgroundColor: bg } : undefined}
                        className={`h-[13px] w-[13px] rounded-[3px] transition-transform active:scale-90 ${
                          level === 0
                            ? "border border-hairline/40 bg-chip/65"
                            : ""
                        } ${
                          isSelected
                            ? "ring-2 ring-ink ring-offset-1 ring-offset-surface"
                            : cell.isToday
                              ? "ring-1 ring-ink/35"
                              : ""
                        }`}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Footer summary + legend */}
      <div className="flex items-center justify-between gap-2 pt-0.5 text-[10px] font-semibold text-muted-ink">
        <span className="tabular-nums">
          {totalQuestions} {totalQuestions === 1 ? "question" : "questions"} in{" "}
          {weeks} weeks
        </span>
        <div className="flex items-center gap-1" aria-hidden="true">
          <span>Less</span>
          {([0, 1, 2, 3, 4] as const).map((lvl) => {
            const bg = getTileBackground(lvl);
            return (
              <span
                key={lvl}
                style={bg ? { backgroundColor: bg } : undefined}
                className={`h-2.5 w-2.5 rounded-[2px] ${
                  lvl === 0 ? "border border-hairline/40 bg-chip/65" : ""
                }`}
              />
            );
          })}
          <span>More</span>
        </div>
      </div>
    </section>
  );
}
