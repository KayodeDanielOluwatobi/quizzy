"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Add01Icon,
  Cancel01Icon,
  Loading03Icon,
  SparklesIcon,
  Tick02Icon,
} from "@hugeicons/core-free-icons";
import { supabase } from "@/lib/supabase";
import { triggerHaptic } from "@/lib/haptics";
import type { StudyTrack } from "@/types/quiz";

interface CourseWishlistComposerProps {
  userId: string;
  userEmail: string | null;
  studentName: string;
  studyTrack: StudyTrack;
  school: string;
  department: string;
  level: string;
  examTargets: string[];
  defaultSuggestedItems: string[];
  hapticsEnabled: boolean;
  onSubmitted: () => void;
}

const URGENCY_OPTIONS = [
  { id: "this_month", label: "This month" },
  { id: "next_month", label: "Next month" },
  { id: "just_prepping", label: "Just prepping" },
] as const;

export function CourseWishlistComposer({
  userId,
  userEmail,
  studentName,
  studyTrack,
  school,
  department,
  level,
  examTargets,
  defaultSuggestedItems,
  hapticsEnabled,
  onSubmitted,
}: CourseWishlistComposerProps) {
  const formatOptions =
    studyTrack === "scholarship"
      ? ["Aptitude CBT", "Quantitative", "Verbal", "Past Questions"]
      : studyTrack === "secondary"
        ? ["CBT Objective", "Theory", "Past Questions", "Practicals"]
        : ["CBT", "Theory", "Past Questions", "Practicals"];

  const [selectedCourses, setSelectedCourses] = useState<string[]>(() =>
    defaultSuggestedItems.slice(0, 3)
  );
  const [draftInput, setDraftInput] = useState("");
  const [selectedFormats, setSelectedFormats] = useState<string[]>([
    formatOptions[0],
  ]);
  const [urgency, setUrgency] = useState<string>("this_month");
  const [showNotes, setShowNotes] = useState(false);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const placeholder =
    studyTrack === "secondary"
      ? "Add subject (e.g. Physics)"
      : studyTrack === "scholarship"
        ? "Add test (e.g. PTDF)"
        : "Add course (e.g. CSC 301)";

  const addCoursePill = (raw: string) => {
    const cleaned = raw.trim().slice(0, 40);
    if (!cleaned) return;
    if (
      selectedCourses.some((c) => c.toLowerCase() === cleaned.toLowerCase()) ||
      selectedCourses.length >= 6
    ) {
      setDraftInput("");
      return;
    }
    triggerHaptic("tap", hapticsEnabled);
    setSelectedCourses((prev) => [...prev, cleaned]);
    setDraftInput("");
  };

  const removeCoursePill = (item: string) => {
    triggerHaptic("tap", hapticsEnabled);
    setSelectedCourses((prev) => prev.filter((c) => c !== item));
  };

  const toggleFormat = (fmt: string) => {
    triggerHaptic("tap", hapticsEnabled);
    setSelectedFormats((prev) => {
      if (prev.includes(fmt)) {
        return prev.length > 1 ? prev.filter((f) => f !== fmt) : prev;
      }
      return [...prev, fmt];
    });
  };

  const handleSubmit = async () => {
    const finalCourses =
      draftInput.trim().length > 0 &&
      !selectedCourses.some(
        (c) => c.toLowerCase() === draftInput.trim().toLowerCase()
      )
        ? [...selectedCourses, draftInput.trim().slice(0, 40)]
        : selectedCourses;

    if (finalCourses.length === 0 || submitting) return;

    triggerHaptic("tap", hapticsEnabled);
    setSubmitting(true);

    const payload = {
      user_id: userId,
      user_email: userEmail,
      student_name: studentName,
      study_track: studyTrack,
      school,
      department,
      level,
      exam_targets: examTargets,
      requested_courses: finalCourses,
      preferred_formats: selectedFormats,
      urgency,
      notes: notes.trim() ? notes.trim().slice(0, 300) : null,
    };

    try {
      const { error } = await supabase.from("course_requests").insert(payload);
      if (error && typeof window !== "undefined") {
        // Store locally as backup if table migration is not yet applied
        try {
          localStorage.setItem(
            `quizzy_course_request_${userId}`,
            JSON.stringify({ ...payload, createdAt: new Date().toISOString() })
          );
        } catch {
          // Ignore storage quota errors
        }
      }
    } catch {
      // Non-blocking fallback
    }

    triggerHaptic("correct", hapticsEnabled);
    setSubmitting(false);
    setSubmitted(true);
    onSubmitted();
  };

  if (submitted) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        className="rounded-[22px] border border-hairline bg-surface p-5 text-center shadow-xs"
      >
        <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-accent text-on-accent">
          <HugeiconsIcon icon={Tick02Icon} size={18} />
        </div>
        <h3 className="mt-3 font-display text-base font-extrabold text-ink">
          Locked in, {studentName}
        </h3>
        <p className="mt-1 text-xs leading-relaxed text-muted-ink">
          We&apos;ve queued{" "}
          <span className="font-bold text-ink">
            {selectedCourses.join(", ")}
          </span>{" "}
          for the Quizzy content team. Tap Enter below to explore the app.
        </p>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-4 rounded-[22px] border border-hairline bg-surface p-4.5 shadow-xs"
    >
      <div className="flex items-center gap-2">
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-accent-tint text-ink">
          <HugeiconsIcon icon={SparklesIcon} size={14} />
        </span>
        <div>
          <p className="font-display text-sm font-extrabold text-ink">
            Build your wish-pack
          </p>
          <p className="text-[11px] text-muted-ink">
            Tap or type what you want us to add first
          </p>
        </div>
      </div>

      {/* Interactive Sentence + Snap Pills */}
      <div className="space-y-2.5">
        <p className="text-xs font-semibold text-muted-ink">
          I&apos;m prepping for:
        </p>

        {selectedCourses.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {selectedCourses.map((item) => (
              <span
                key={item}
                className="accent-transition inline-flex items-center gap-1 rounded-full bg-accent px-3 py-1 text-xs font-extrabold text-on-accent"
              >
                <span>{item}</span>
                <button
                  type="button"
                  onClick={() => removeCoursePill(item)}
                  aria-label={`Remove ${item}`}
                  className="rounded-full p-0.5 hover:bg-black/10"
                >
                  <HugeiconsIcon icon={Cancel01Icon} size={11} />
                </button>
              </span>
            ))}
          </div>
        )}

        <div className="flex items-center gap-2">
          <input
            type="text"
            value={draftInput}
            onChange={(e) => setDraftInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === ",") {
                e.preventDefault();
                addCoursePill(draftInput);
              }
            }}
            maxLength={40}
            placeholder={placeholder}
            aria-label={placeholder}
            className="min-w-0 flex-1 rounded-full border border-hairline bg-paper px-3.5 py-2 text-xs font-semibold text-ink placeholder:text-muted-ink focus:border-ink focus:outline-none"
          />
          <button
            type="button"
            onClick={() => addCoursePill(draftInput)}
            disabled={!draftInput.trim()}
            aria-label="Add item"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ink text-paper transition-opacity disabled:opacity-35"
          >
            <HugeiconsIcon icon={Add01Icon} size={14} />
          </button>
        </div>
      </div>

      {/* Format Chips */}
      <div className="space-y-1.5">
        <p className="text-xs font-semibold text-muted-ink">
          Mainly tested via:
        </p>
        <div className="flex flex-wrap gap-1.5">
          {formatOptions.map((fmt) => {
            const active = selectedFormats.includes(fmt);
            return (
              <button
                key={fmt}
                type="button"
                onClick={() => toggleFormat(fmt)}
                className={`rounded-full px-3 py-1 text-[11px] font-bold transition-colors ${
                  active
                    ? "bg-ink text-paper"
                    : "bg-chip text-ink hover:bg-ink/10"
                }`}
              >
                {fmt}
              </button>
            );
          })}
        </div>
      </div>

      {/* Urgency Chips */}
      <div className="space-y-1.5">
        <p className="text-xs font-semibold text-muted-ink">Exams are:</p>
        <div className="flex flex-wrap gap-1.5">
          {URGENCY_OPTIONS.map((opt) => {
            const active = urgency === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  triggerHaptic("tap", hapticsEnabled);
                  setUrgency(opt.id);
                }}
                className={`rounded-full px-3 py-1 text-[11px] font-bold transition-colors ${
                  active
                    ? "bg-ink text-paper"
                    : "bg-chip text-ink hover:bg-ink/10"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Optional Topic Note */}
      {!showNotes ? (
        <button
          type="button"
          onClick={() => setShowNotes(true)}
          className="text-[11px] font-bold text-muted-ink underline-offset-2 hover:text-ink hover:underline"
        >
          + Add specific topics or lecturer focus
        </button>
      ) : (
        <input
          type="text"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          maxLength={240}
          placeholder="e.g. Organic Chemistry, past 5 years JAMB..."
          className="w-full rounded-[14px] border border-hairline bg-paper px-3.5 py-2 text-xs text-ink placeholder:text-muted-ink focus:border-ink focus:outline-none"
        />
      )}

      <button
        type="button"
        onClick={handleSubmit}
        disabled={
          submitting || (selectedCourses.length === 0 && !draftInput.trim())
        }
        className="accent-transition flex w-full items-center justify-center gap-2 rounded-full bg-accent py-2.5 text-xs font-extrabold text-on-accent shadow-xs transition-transform active:scale-[0.98] disabled:opacity-50"
      >
        {submitting && (
          <HugeiconsIcon
            icon={Loading03Icon}
            size={14}
            className="animate-spin"
          />
        )}
        <span>{submitting ? "Sending..." : "Queue my courses"}</span>
      </button>
    </motion.div>
  );
}
