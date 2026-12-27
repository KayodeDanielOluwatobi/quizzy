"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { motion } from "framer-motion";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowRight01Icon,
  Calendar03Icon,
  Cancel01Icon,
  Clock01Icon,
  Download04Icon,
  Tick02Icon,
} from "@hugeicons/core-free-icons";
import {
  EXAM_REMINDER_OPTIONS,
  STUDY_TIME_PRESETS,
  buildGoogleCalendarExamUrl,
  buildGoogleCalendarStudyUrl,
  downloadExamCalendarIcs,
  type ExamReminderKey,
} from "@/lib/calendar";
import { triggerHaptic } from "@/lib/haptics";

interface ExamCalendarSheetProps {
  examTitle: string;
  examDateISO: string;
  formattedDate: string;
  daysLeft: number;
  recommendedPace: number;
  userId?: string | null;
  hapticsEnabled: boolean;
  justSaved?: boolean;
  onClose: () => void;
}

const PREFS_STORAGE_KEY = "quizzy_exam_calendar_prefs";

interface StoredCalendarPrefs {
  reminders?: ExamReminderKey[];
  includeDailyStudy?: boolean;
  studyTime?: string;
}

function readStoredPrefs(): StoredCalendarPrefs | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredCalendarPrefs;
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

function saveStoredPrefs(prefs: StoredCalendarPrefs): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}

function getDefaultReminders(daysLeft: number): ExamReminderKey[] {
  const validKeys = EXAM_REMINDER_OPTIONS.filter(
    (opt) => opt.key === "morning" || opt.minDaysLeft <= Math.max(0, daysLeft)
  ).map((opt) => opt.key);
  return validKeys.length > 0 ? validKeys : ["morning"];
}

export function ExamCalendarSheet({
  examTitle,
  examDateISO,
  formattedDate,
  daysLeft,
  recommendedPace,
  userId,
  hapticsEnabled,
  justSaved = false,
  onClose,
}: ExamCalendarSheetProps) {
  const [reminders, setReminders] = useState<ExamReminderKey[]>(() => {
    const stored = readStoredPrefs();
    if (Array.isArray(stored?.reminders) && stored.reminders.length > 0) {
      return stored.reminders;
    }
    return getDefaultReminders(daysLeft);
  });

  const [includeDailyStudy, setIncludeDailyStudy] = useState<boolean>(() => {
    const stored = readStoredPrefs();
    if (typeof stored?.includeDailyStudy === "boolean") {
      return stored.includeDailyStudy;
    }
    return true;
  });

  const [studyTime, setStudyTime] = useState<string>(() => {
    const stored = readStoredPrefs();
    return typeof stored?.studyTime === "string" && stored.studyTime
      ? stored.studyTime
      : "20:00";
  });

  const [downloaded, setDownloaded] = useState(false);

  useEffect(() => {
    saveStoredPrefs({ reminders, includeDailyStudy, studyTime });
  }, [reminders, includeDailyStudy, studyTime]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const calendarOptions = useMemo(() => {
    const appUrl =
      typeof window !== "undefined" ? window.location.origin : undefined;
    return {
      examTitle,
      examDateISO,
      daysLeft,
      recommendedPace,
      reminders,
      includeDailyStudy: daysLeft >= 1 && includeDailyStudy,
      studyTime,
      userId,
      appUrl,
    };
  }, [
    examTitle,
    examDateISO,
    daysLeft,
    recommendedPace,
    reminders,
    includeDailyStudy,
    studyTime,
    userId,
  ]);

  const studyGoogleUrl = useMemo(
    () =>
      calendarOptions.includeDailyStudy
        ? buildGoogleCalendarStudyUrl(calendarOptions)
        : null,
    [calendarOptions]
  );

  const toggleReminder = (key: ExamReminderKey, disabled: boolean) => {
    if (disabled) return;
    triggerHaptic("tap", hapticsEnabled);
    setDownloaded(false);
    setReminders((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key]
    );
  };

  const handleDownloadIcs = () => {
    triggerHaptic("correct", hapticsEnabled);
    downloadExamCalendarIcs(calendarOptions);
    setDownloaded(true);
  };

  const handleOpenGoogleExam = () => {
    triggerHaptic("tap", hapticsEnabled);
    const url = buildGoogleCalendarExamUrl(calendarOptions);
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const handleOpenGoogleStudy = () => {
    if (!studyGoogleUrl) return;
    triggerHaptic("tap", hapticsEnabled);
    window.open(studyGoogleUrl, "_blank", "noopener,noreferrer");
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
        aria-label="Add exam to calendar"
        data-squircle className="w-full max-w-sm rounded-[28px] border border-hairline bg-paper p-5 text-ink shadow-xl"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            {justSaved && (
              <span className="mb-1.5 inline-flex items-center gap-1 rounded-full bg-accent-tint/70 px-2.5 py-0.5 text-[11px] font-bold text-ink">
                <HugeiconsIcon icon={Tick02Icon} size={12} />
                <span>Countdown saved</span>
              </span>
            )}
            <h3 className="font-display text-lg font-extrabold text-ink">
              Add to calendar
            </h3>
            <p className="mt-0.5 truncate text-xs text-muted-ink">
              {examTitle} · {formattedDate}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close calendar sheet"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-chip text-ink transition-colors hover:bg-ink/10"
          >
            <HugeiconsIcon icon={Cancel01Icon} size={17} />
          </button>
        </div>

        {/* Exam Alert Presets */}
        <div className="mt-4 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-ink">Exam alerts</span>
            <span className="text-[11px] text-muted-ink">
              {daysLeft === 0
                ? "Today"
                : daysLeft === 1
                  ? "1 day left"
                  : `${daysLeft} days left`}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {EXAM_REMINDER_OPTIONS.map((opt) => {
              const disabled = opt.minDaysLeft > Math.max(0, daysLeft);
              const active = !disabled && reminders.includes(opt.key);
              return (
                <button
                  key={opt.key}
                  type="button"
                  disabled={disabled}
                  onClick={() => toggleReminder(opt.key, disabled)}
                  aria-pressed={active}
                  className={`flex items-center justify-between gap-1.5 rounded-[14px] px-3 py-2 text-left text-xs transition-colors ${
                    disabled
                      ? "cursor-not-allowed bg-chip/60 text-muted-ink opacity-40"
                      : active
                        ? "accent-transition bg-accent font-extrabold text-on-accent shadow-xs"
                        : "bg-chip font-semibold text-ink hover:bg-ink/10"
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  {active && (
                    <HugeiconsIcon
                      icon={Tick02Icon}
                      size={13}
                      className="shrink-0"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Daily Study Reminder Toggle */}
        {daysLeft >= 1 && (
          <div data-squircle className="mt-4 rounded-[18px] border border-hairline bg-surface p-3.5">
            <button
              type="button"
              role="switch"
              aria-checked={includeDailyStudy}
              aria-label="Toggle daily study reminder"
              onClick={() => {
                triggerHaptic("tap", hapticsEnabled);
                setDownloaded(false);
                setIncludeDailyStudy((v) => !v);
              }}
              className="flex w-full cursor-pointer items-center justify-between gap-3 text-left"
            >
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-ink">
                  Daily study reminder
                </p>
                <p className="mt-0.5 text-[11px] text-muted-ink">
                  {recommendedPace} Qs/day until exam day
                </p>
              </div>
              <span
                aria-hidden="true"
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                  includeDailyStudy ? "bg-accent" : "bg-chip"
                }`}
              >
                <span
                  className={`inline-block h-4.5 w-4.5 rounded-full bg-paper shadow-xs transition-transform ${
                    includeDailyStudy ? "translate-x-5.5" : "translate-x-1"
                  }`}
                />
              </span>
            </button>

            {includeDailyStudy && (
              <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-hairline pt-2.5">
                {STUDY_TIME_PRESETS.map((preset) => {
                  const active = studyTime === preset.value;
                  return (
                    <button
                      key={preset.value}
                      type="button"
                      onClick={() => {
                        triggerHaptic("tap", hapticsEnabled);
                        setDownloaded(false);
                        setStudyTime(preset.value);
                      }}
                      className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition-colors ${
                        active
                          ? "bg-ink text-paper"
                          : "bg-chip text-ink hover:bg-ink/10"
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}

                <label className="ml-auto inline-flex items-center gap-1 rounded-full border border-hairline bg-paper px-2.5 py-1 text-[11px] font-bold text-ink">
                  <HugeiconsIcon
                    icon={Clock01Icon}
                    size={12}
                    className="text-muted-ink"
                  />
                  <input
                    type="time"
                    value={studyTime}
                    onChange={(e) => {
                      if (!e.target.value) return;
                      setDownloaded(false);
                      setStudyTime(e.target.value);
                    }}
                    aria-label="Custom study reminder time"
                    className="bg-transparent text-[11px] font-bold text-ink focus:outline-none"
                  />
                </label>
              </div>
            )}
          </div>
        )}

        {/* Calendar Export CTAs */}
        <div className="mt-4 space-y-2">
          <button
            type="button"
            onClick={handleDownloadIcs}
            className="accent-transition flex w-full items-center justify-center gap-2 rounded-full bg-accent py-2.5 text-[13px] font-extrabold text-on-accent shadow-xs transition-transform active:scale-[0.98]"
          >
            <HugeiconsIcon
              icon={downloaded ? Tick02Icon : Download04Icon}
              size={15}
            />
            <span>
              {downloaded ? "Calendar file ready" : "Add to phone calendar"}
            </span>
          </button>

          {downloaded && (
            <p className="text-center text-[11px] text-muted-ink">
              Open the downloaded file to save in Apple, Google, or Samsung
              Calendar.
            </p>
          )}

          <button
            type="button"
            onClick={handleOpenGoogleExam}
            className="flex w-full items-center justify-center gap-2 rounded-full border border-hairline bg-surface py-2.5 text-[13px] font-bold text-ink transition-colors hover:bg-chip"
          >
            <HugeiconsIcon icon={Calendar03Icon} size={14} />
            <span>Open in Google Calendar</span>
            <HugeiconsIcon
              icon={ArrowRight01Icon}
              size={13}
              className="text-muted-ink"
            />
          </button>

          {includeDailyStudy && studyGoogleUrl && (
            <button
              type="button"
              onClick={handleOpenGoogleStudy}
              className="block w-full pt-0.5 text-center text-[11px] font-semibold text-muted-ink underline-offset-2 hover:text-ink hover:underline"
            >
              Also add daily study block in Google Calendar
            </button>
          )}
        </div>
      </motion.div>
    </motion.div>,
    document.body
  );
}
