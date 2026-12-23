"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowDown01Icon,
  ArrowLeft01Icon,
  Tick02Icon,
  SparklesIcon,
  Layers01Icon,
  Note01Icon,
  Loading03Icon,
} from "@hugeicons/core-free-icons";
import { useAuth } from "@/components/AuthProvider";
import { CourseWishlistComposer } from "@/components/CourseWishlistComposer";
import { FluidTypewriter } from "@/components/FluidTypewriter";
import { FutaIllustration } from "@/components/FutaIllustration";
import { SearchableSelectSheet } from "@/components/SearchableSelectSheet";
import { supabase } from "@/lib/supabase";
import { track as trackEvent } from "@/lib/telemetry";
import {
  ACCENT_SWATCHES,
  buildWhatsAppParentPayUrl,
  JAMB_SUBJECTS,
  LEVELS,
  NIGERIAN_STATES,
  SCHOLARSHIP_EXAMS,
  SCHOLARSHIP_FOCUS_AREAS,
  SCHOOLS,
  SECONDARY_EXAMS,
  SECONDARY_STREAMS,
  SECONDARY_SUBJECTS,
  STUDY_TRACKS,
  getCourseMeta,
  isCourseEligibleForProfile,
} from "@/lib/brand";
import { getDepartmentsForSchool } from "@/lib/universities";
import { BILLING_PLANS, formatNgn } from "@/lib/billing";
import { triggerHaptic } from "@/lib/haptics";
import type { StudyTrack, TrackProfiles } from "@/types/quiz";

interface EligibleCourseChip {
  code: string;
  title: string;
}

export default function OnboardingPage() {
  const router = useRouter();
  const {
    user,
    profile,
    loading,
    firstName,
    googleName,
    updateProfile,
    applyAccentPreview,
  } = useAuth();

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [draftPreferredName, setPreferredName] = useState<string | null>(null);
  const [draftTrack, setDraftTrack] = useState<StudyTrack | null>(null);

  // University track fields
  const [draftSchool, setSchool] = useState<string | null>(null);
  const [draftDepartment, setDepartment] = useState<string | null>(null);
  const [draftLevel, setLevel] = useState<string | null>(null);
  const [pickerModal, setPickerModal] = useState<
    "school" | "department" | "state" | null
  >(null);

  // Secondary track fields
  const [draftState, setDraftState] = useState<string | null>(null);
  const [selectedExams, setSelectedExams] = useState<string[]>([]);
  const [selectedStream, setSelectedStream] = useState<string | null>(null);
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>([]);

  // Scholarship track fields
  const [selectedScholarship, setSelectedScholarship] = useState<string | null>(
    null
  );
  const [selectedFocusAreas, setSelectedFocusAreas] = useState<string[]>([]);

  // Shared fields
  const [draftGender, setGender] = useState<
    "guy" | "girl" | "prefer_not_to_say" | null
  >(null);
  const [draftAccentColor, setAccentColor] = useState<string | null>(null);
  const [inviteCodeInput, setInviteCodeInput] = useState("");
  const [saving, setSaving] = useState(false);
  const [selectedOnboardingPlan, setSelectedOnboardingPlan] = useState<
    "quarterly" | "monthly"
  >("quarterly");

  // Step 3 Welcome Stage state
  const [checkingCourses, setCheckingCourses] = useState(false);
  const [eligibleCourses, setEligibleCourses] = useState<EligibleCourseChip[]>(
    []
  );
  const [coursesLoaded, setCoursesLoaded] = useState(false);
  const [beat1Done, setBeat1Done] = useState(false);
  const [beat2Done, setBeat2Done] = useState(false);
  const [wishlistSubmitted, setWishlistSubmitted] = useState(false);
  const welcomeCardContentRef = useRef<HTMLDivElement | null>(null);
  const [welcomeCardHeight, setWelcomeCardHeight] = useState<number | "auto">(
    "auto"
  );

  const preferredName =
    draftPreferredName ?? profile?.preferred_name ?? firstName ?? "";
  const displayFirstName =
    preferredName.trim().split(/\s+/)[0] || firstName || "Scholar";
  const studyTrack = draftTrack ?? profile?.study_track ?? null;

  const school = draftSchool ?? profile?.school ?? "FUTA, Akure";
  const department =
    draftDepartment ??
    profile?.department ??
    "Electrical and Electronics Engineering";
  const level = draftLevel ?? profile?.level ?? "100L";
  const gender = draftGender ?? profile?.gender ?? "guy";
  const accentColor =
    draftAccentColor ?? profile?.accent_color ?? ACCENT_SWATCHES[0].hex;

  const isFuta =
    studyTrack === "university" && school.toUpperCase().includes("FUTA");

  const departmentList = useMemo(
    () => getDepartmentsForSchool(school),
    [school]
  );

  const schoolOptions = useMemo(
    () =>
      SCHOOLS.map((s) => ({
        value: s.id,
        label: s.name,
      })),
    []
  );

  const departmentOptions = useMemo(
    () =>
      departmentList.map((d) => ({
        value: d,
        label: d,
      })),
    [departmentList]
  );

  const selectedState =
    draftState ??
    profile?.state ??
    profile?.track_profiles?.secondary?.state ??
    "";

  const stateOptions = useMemo(
    () =>
      NIGERIAN_STATES.map((st) => ({
        value: st,
        label: st,
      })),
    []
  );

  const isJambOnly =
    selectedExams.length > 0 &&
    selectedExams.every((ex) => ex === "JAMB UTME" || ex === "Post-UTME");

  const availableSecondarySubjects = useMemo(() => {
    if (!selectedStream) return [];
    return isJambOnly
      ? JAMB_SUBJECTS[selectedStream] || []
      : SECONDARY_SUBJECTS[selectedStream] || [];
  }, [selectedStream, isJambOnly]);

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/");
    }
  }, [loading, user, router]);

  useEffect(() => {
    if (!loading && user) {
      trackEvent("onboarding_step_viewed", { step });
    }
  }, [loading, user, step]);

  useEffect(() => {
    if (step !== 3) return;
    const node = welcomeCardContentRef.current;
    if (!node) return;
    const measure = () => {
      setWelcomeCardHeight(node.offsetHeight);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(node);
    return () => ro.disconnect();
  }, [step, beat1Done, coursesLoaded, checkingCourses]);

  // Check course availability for the selected profile before/during Step 3
  useEffect(() => {
    if (step !== 3 || !studyTrack) return;
    let active = true;

    async function checkAvailableCourses() {
      setCheckingCourses(true);
      setCoursesLoaded(false);
      setBeat1Done(false);
      setBeat2Done(false);

      const resolvedSchool =
        studyTrack === "university"
          ? school
          : studyTrack === "secondary"
            ? selectedExams.join(", ") || "JAMB / WAEC"
            : selectedScholarship || "Scholarship Prep";
      const resolvedDepartment =
        studyTrack === "university"
          ? department
          : studyTrack === "secondary"
            ? selectedStream || "Science"
            : selectedFocusAreas[0] || "Aptitude";
      const resolvedLevel =
        studyTrack === "university"
          ? level
          : studyTrack === "secondary"
            ? selectedSubjects.slice(0, 3).join(", ") || "UTME / SSCE"
            : "Scholarship";

      try {
        const { data } = await supabase
          .from("course_sections")
          .select("course_code, section_title")
          .order("id", { ascending: true });

        if (!active) return;

        const seen = new Map<string, EligibleCourseChip>();
        (
          data as { course_code: string; section_title: string }[] | null
        )?.forEach((row) => {
          if (seen.has(row.course_code)) return;
          const eligible = isCourseEligibleForProfile(row.course_code, {
            study_track: studyTrack || "university",
            school: resolvedSchool,
            department: resolvedDepartment,
            level: resolvedLevel,
          });
          if (eligible) {
            const meta = getCourseMeta(row.course_code, row.section_title);
            seen.set(row.course_code, {
              code: row.course_code,
              title: meta.title,
            });
          }
        });

        setEligibleCourses(Array.from(seen.values()));
      } catch {
        if (active) setEligibleCourses([]);
      } finally {
        if (active) {
          setCheckingCourses(false);
          setCoursesLoaded(true);
        }
      }
    }

    void checkAvailableCourses();
    return () => {
      active = false;
    };
  }, [
    step,
    studyTrack,
    school,
    department,
    level,
    selectedExams,
    selectedStream,
    selectedSubjects,
    selectedScholarship,
    selectedFocusAreas,
  ]);

  const canContinueStep1 = useMemo(() => {
    if (!studyTrack) return false;
    if (studyTrack === "secondary") {
      return selectedExams.length > 0 && Boolean(selectedState);
    }
    if (studyTrack === "scholarship") {
      return Boolean(selectedScholarship);
    }
    return Boolean(school && department && level);
  }, [
    studyTrack,
    selectedExams,
    selectedState,
    selectedScholarship,
    school,
    department,
    level,
  ]);

  if (loading || !user) {
    return (
      <main className="flex min-h-[100dvh] items-center justify-center bg-paper text-ink">
        <HugeiconsIcon
          icon={Loading03Icon}
          size={28}
          className="animate-spin text-accent"
        />
      </main>
    );
  }

  const toggleMulti = (
    item: string,
    list: string[],
    setter: (next: string[]) => void
  ) => {
    triggerHaptic("tap", true);
    setter(
      list.includes(item) ? list.filter((x) => x !== item) : [...list, item]
    );
  };

  const handleSelectColor = (hex: string) => {
    triggerHaptic("tap", true);
    setAccentColor(hex);
    applyAccentPreview(hex);
  };

  const saveOnboardingAndRedirect = async (targetPath: string) => {
    setSaving(true);
    const cleanedName =
      preferredName.trim().slice(0, 30) || firstName || "Scholar";
    const track: StudyTrack = studyTrack || "university";

    const finalSchool =
      track === "university"
        ? school
        : track === "secondary"
          ? selectedExams.join(", ") || "JAMB / WAEC"
          : selectedScholarship || "Scholarship Prep";

    const finalDepartment =
      track === "university"
        ? department.trim() || "Biochemistry"
        : track === "secondary"
          ? selectedStream || "Science"
          : selectedFocusAreas[0] || "Aptitude";

    const finalLevel =
      track === "university"
        ? level
        : track === "secondary"
          ? selectedSubjects.slice(0, 3).join(", ") || "UTME / SSCE"
          : "Scholarship";

    const finalExamTargets =
      track === "secondary"
        ? selectedExams
        : track === "scholarship" && selectedScholarship
          ? [selectedScholarship]
          : [];

    const cleanedInvite = inviteCodeInput.trim().toUpperCase() || null;

    const initialTrackProfiles: TrackProfiles = {
      ...(profile?.track_profiles ?? {}),
    };
    if (track === "university") {
      initialTrackProfiles.university = {
        school: finalSchool,
        department: finalDepartment,
        level: finalLevel,
      };
    } else if (track === "secondary") {
      initialTrackProfiles.secondary = {
        exams: finalExamTargets,
        stream: selectedStream || "Science",
        level: finalLevel,
        state: selectedState || undefined,
      };
    } else {
      initialTrackProfiles.scholarship = {
        target: selectedScholarship || finalSchool,
      };
    }

    await updateProfile({
      preferred_name: cleanedName,
      google_name: googleName || null,
      study_track: track,
      exam_targets: finalExamTargets,
      academic_stream: track === "secondary" ? selectedStream : null,
      track_profiles: initialTrackProfiles,
      state:
        track === "secondary"
          ? selectedState || null
          : (profile?.state ?? null),
      school: finalSchool,
      department: finalDepartment,
      level: finalLevel,
      gender,
      accent_color: accentColor,
      referred_by_code: cleanedInvite,
      onboarded: true,
    });
    trackEvent("onboarding_completed", {
      study_track: track,
      has_school: track === "university" && Boolean(finalSchool),
      has_referral: Boolean(cleanedInvite),
    });
    setSaving(false);
    router.replace(targetPath);
  };

  const handleNext = async () => {
    triggerHaptic("tap", true);
    if (step === 1) {
      if (!canContinueStep1) return;
      setStep(2);
      return;
    }
    if (step === 2) {
      setStep(3);
      return;
    }
    if (step === 3) {
      setStep(4);
      return;
    }
    await saveOnboardingAndRedirect(`/subscription?plan=${selectedOnboardingPlan}`);
  };

  const showSharedFinishFields =
    studyTrack === "university" ||
    (studyTrack === "secondary" && Boolean(selectedStream)) ||
    (studyTrack === "scholarship" && Boolean(selectedScholarship));

  const trackSummaryLabel =
    studyTrack === "secondary"
      ? `${selectedExams.slice(0, 2).join(" & ") || "JAMB / WAEC"} (${selectedStream || "Science"})`
      : studyTrack === "scholarship"
        ? selectedScholarship || "Scholarship Prep"
        : `${department} (${level})`;

  const welcomeBeat1Text = `Welcome, ${displayFirstName}, to Sability. Built to help you learn smarter, remember deeper, and walk into every exam ready.`;

  const welcomeBeat2Text =
    eligibleCourses.length > 0
      ? `Good news: ${eligibleCourses.length} ${
          eligibleCourses.length === 1 ? "course is" : "courses are"
        } unlocked for ${trackSummaryLabel}.`
      : `We don't have ${trackSummaryLabel} packs live yet. Tell us what you're prepping for below so our team can prioritize your exact courses first.`;

  const defaultWishlistSuggestions =
    studyTrack === "secondary"
      ? selectedSubjects
      : studyTrack === "scholarship"
        ? selectedFocusAreas
        : [];

  return (
    <div className="relative flex min-h-[100dvh] flex-col bg-paper text-ink">
      {/* Warm ambient accent glow behind bottom pinned bar */}
      <div
        className="pointer-events-none fixed bottom-0 left-1/2 h-[220px] w-[420px] -translate-x-1/2 rounded-full blur-[70px] opacity-55 transition-colors duration-300"
        style={{ background: "var(--accent-glow)" }}
        aria-hidden="true"
      />

      {/* Header with Top Progress Bar + Pill Back & Step Count */}
      <header className="relative z-10 mx-auto w-full max-w-md px-5 pt-4 pb-2">
        <div className="mb-3 grid grid-cols-4 gap-1.5">
          {[1, 2, 3, 4].map((idx) => (
            <div
              key={idx}
              className="h-1 overflow-hidden rounded-full bg-chip"
            >
              <motion.div
                initial={false}
                animate={{ scaleX: step >= idx ? 1 : 0 }}
                transition={{ type: "spring", stiffness: 300, damping: 28 }}
                style={{ originX: 0 }}
                className="h-full w-full rounded-full bg-[var(--brand)] accent-transition"
              />
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              if (step > 1) setStep((s) => (s - 1) as 1 | 2 | 3 | 4);
              else router.push("/");
            }}
            aria-label="Go back"
            className="inline-flex items-center gap-2 rounded-full border border-hairline bg-surface-raised px-5 py-2.5 text-sm font-bold text-ink shadow-xs transition-transform active:scale-[0.96]"
          >
            <HugeiconsIcon icon={ArrowLeft01Icon} size={18} strokeWidth={2.1} />
            <span>Back</span>
          </button>

          <span className="text-xs font-semibold text-muted-ink">
            Step {step} of 4
          </span>
        </div>
      </header>

      {/* Main Step Content */}
      <main className="relative z-10 mx-auto flex w-full max-w-md flex-1 flex-col px-5 pt-4 pb-28">
        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              transition={{ type: "spring", stiffness: 300, damping: 28 }}
              className="space-y-5"
            >
              <div>
                <h1 className="font-display text-[30px] font-extrabold leading-tight tracking-tight">
                  Tell us about you
                </h1>
                <p className="mt-1 text-sm text-muted-ink">
                  Each pick shapes your courses, exams, and study pace.
                </p>
              </div>

              {/* Preferred Name */}
              <div className="space-y-1.5">
                <label
                  htmlFor="preferred-name-input"
                  className="block text-xs font-bold text-ink"
                >
                  What should we call you?
                </label>
                <input
                  id="preferred-name-input"
                  type="text"
                  value={preferredName}
                  onChange={(e) => setPreferredName(e.target.value)}
                  maxLength={30}
                  placeholder="First name or nickname"
                  className="w-full rounded-[14px] border border-hairline bg-surface px-4 py-3 text-sm font-semibold text-ink placeholder:text-muted-ink focus:border-ink focus:outline-none"
                />
                <p className="text-[11px] text-muted-ink">
                  Used in greetings and feedback. Only you see it.
                </p>
              </div>

              {/* Study Track Selector */}
              <div className="space-y-2.5">
                <label className="block text-xs font-bold text-ink">
                  Your study track
                </label>
                <div className="space-y-2.5">
                  {STUDY_TRACKS.map((track) => {
                    const active = studyTrack === track.id;
                    return (
                      <button
                        key={track.id}
                        type="button"
                        onClick={() => {
                          triggerHaptic("tap", true);
                          setDraftTrack(track.id);
                        }}
                        data-squircle className={`flex w-full items-center justify-between gap-3 rounded-[20px] bg-surface-raised p-4 text-left shadow-xs transition-all active:scale-[0.99] ${
                          active
                            ? "border-2 border-ink"
                            : "border border-hairline hover:border-ink/30"
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-[15px] font-extrabold text-ink">
                            {track.title}
                          </p>
                          <p className="mt-0.5 text-xs leading-snug text-muted-ink">
                            {track.subtitle}
                          </p>
                        </div>
                        {active && (
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent-tint text-[var(--brand)]">
                            <HugeiconsIcon icon={Tick02Icon} size={14} />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Progressive Track-Tailored Inputs */}
              <AnimatePresence mode="wait">
                {studyTrack === "university" && (
                  <motion.div
                    key="track-university"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                    className="space-y-5"
                  >
                    <div className="space-y-2">
                      <label className="block text-xs font-bold text-ink">
                        University
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic("tap", true);
                          setPickerModal("school");
                        }}
                        data-squircle className="relative flex w-full items-center justify-between rounded-[16px] border border-hairline bg-surface-raised py-3.5 pr-4 pl-4 text-left text-sm font-semibold text-ink shadow-xs transition-colors hover:border-ink/30"
                      >
                        <span className="truncate pr-2">{school}</span>
                        <HugeiconsIcon
                          icon={ArrowDown01Icon}
                          size={17}
                          className="shrink-0 text-muted-ink"
                        />
                      </button>
                    </div>

                    <div className="space-y-2">
                      <label className="block text-xs font-bold text-ink">
                        Department
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic("tap", true);
                          setPickerModal("department");
                        }}
                        data-squircle className="relative flex w-full items-center justify-between rounded-[16px] border border-hairline bg-surface-raised py-3.5 pr-4 pl-4 text-left text-sm font-semibold text-ink shadow-xs transition-colors hover:border-ink/30"
                      >
                        <span className="truncate pr-2">{department}</span>
                        <HugeiconsIcon
                          icon={ArrowDown01Icon}
                          size={17}
                          className="shrink-0 text-muted-ink"
                        />
                      </button>
                    </div>

                    <div className="space-y-2">
                      <label className="block text-xs font-bold text-ink">
                        Level
                      </label>
                      <div className="grid grid-cols-5 gap-2">
                        {LEVELS.map((lvl) => {
                          const active = level === lvl;
                          return (
                            <button
                              key={lvl}
                              type="button"
                              onClick={() => {
                                triggerHaptic("tap", true);
                                setLevel(lvl);
                              }}
                              className={`rounded-full border py-2.5 text-xs font-bold transition-all active:scale-[0.97] ${
                                active
                                  ? "border-ink bg-ink text-paper shadow-xs"
                                  : "border-hairline bg-surface-raised text-ink"
                              }`}
                            >
                              {lvl}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </motion.div>
                )}

                {studyTrack === "secondary" && (
                  <motion.div
                    key="track-secondary"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                    className="space-y-5"
                  >
                    {/* State picker */}
                    <div className="space-y-2">
                      <label className="block text-xs font-bold text-ink">
                        State
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic("tap", true);
                          setPickerModal("state");
                        }}
                        data-squircle className="relative flex w-full items-center justify-between rounded-[16px] border border-hairline bg-surface-raised py-3.5 px-4 text-left text-sm font-semibold shadow-xs transition-colors hover:border-ink/30"
                      >
                        <span
                          className={`truncate pr-2 ${
                            selectedState ? "text-ink" : "text-muted-ink"
                          }`}
                        >
                          {selectedState || "Select your state"}
                        </span>
                        <HugeiconsIcon
                          icon={ArrowDown01Icon}
                          size={17}
                          className="shrink-0 text-muted-ink"
                        />
                      </button>
                    </div>

                    {/* Step 1B-1: Target Exams */}
                    <div className="space-y-2">
                      <label className="block text-xs font-bold text-ink">
                        Which exam are you preparing for?
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {SECONDARY_EXAMS.map((exam) => {
                          const active = selectedExams.includes(exam);
                          return (
                            <button
                              key={exam}
                              type="button"
                              onClick={() => {
                                triggerHaptic("tap", true);
                                const nextExams = [exam];
                                setSelectedExams(nextExams);
                                if (selectedStream) {
                                  const nextJambOnly =
                                    exam === "JAMB UTME" ||
                                    exam === "Post-UTME";
                                  const pool = nextJambOnly
                                    ? JAMB_SUBJECTS[selectedStream] || []
                                    : SECONDARY_SUBJECTS[selectedStream] || [];
                                  const filtered = selectedSubjects.filter((s) =>
                                    pool.includes(s)
                                  );
                                  const nextSubjects =
                                    filtered.length > 0
                                      ? filtered
                                      : pool.slice(0, 4);
                                  if (nextJambOnly) {
                                    const extras = nextSubjects
                                      .filter((s) => s !== "Use of English")
                                      .slice(0, 3);
                                    setSelectedSubjects([
                                      "Use of English",
                                      ...extras,
                                    ]);
                                  } else {
                                    setSelectedSubjects(nextSubjects);
                                  }
                                }
                              }}
                              className={`rounded-full border px-3.5 py-2 text-xs font-bold transition-all active:scale-[0.97] ${
                                active
                                  ? "border-ink bg-ink text-paper"
                                  : "border-hairline bg-surface text-ink"
                              }`}
                            >
                              {exam}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Step 1B-2: Stream revealed after picking at least 1 exam */}
                    {selectedExams.length > 0 && (
                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="space-y-2"
                      >
                        <label className="block text-xs font-bold text-ink">
                          Your stream
                        </label>
                        <div className="grid grid-cols-3 gap-2">
                          {SECONDARY_STREAMS.map((stream) => {
                            const active = selectedStream === stream;
                            return (
                              <button
                                key={stream}
                                type="button"
                                onClick={() => {
                                  triggerHaptic("tap", true);
                                  setSelectedStream(stream);
                                  const pool = isJambOnly
                                    ? JAMB_SUBJECTS[stream] || []
                                    : SECONDARY_SUBJECTS[stream] || [];
                                  setSelectedSubjects(pool.slice(0, 4));
                                }}
                                className={`rounded-[14px] border py-2.5 text-xs font-bold transition-all active:scale-[0.97] ${
                                  active
                                    ? "border-ink bg-ink text-paper"
                                    : "border-hairline bg-surface text-ink"
                                }`}
                              >
                                {stream}
                              </button>
                            );
                          })}
                        </div>
                      </motion.div>
                    )}

                    {/* Step 1B-3: Subjects revealed after picking stream */}
                    {selectedStream && (() => {
                      const extraPicked = selectedSubjects.filter(
                        (s) => s !== "Use of English"
                      );
                      const jambPool = isJambOnly
                        ? availableSecondarySubjects.filter(
                            (s) => s !== "Use of English"
                          )
                        : availableSecondarySubjects;
                      const jambMaxReached =
                        isJambOnly && extraPicked.length >= 3;

                      return (
                        <motion.div
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="space-y-2.5"
                        >
                          <div className="flex items-center justify-between">
                            <label className="block text-xs font-bold text-ink">
                              {isJambOnly
                                ? "Pick your 3 other JAMB subjects"
                                : "Subjects you're taking"}
                            </label>
                            <span
                              className={`text-[11px] font-bold ${
                                isJambOnly && jambMaxReached
                                  ? "text-[var(--brand)]"
                                  : "text-muted-ink"
                              }`}
                            >
                              {isJambOnly
                                ? `${extraPicked.length} of 3 picked`
                                : `${selectedSubjects.length} selected`}
                            </span>
                          </div>

                          {isJambOnly && (
                            <div data-squircle className="flex items-center justify-between rounded-[16px] border border-hairline bg-surface-raised px-4 py-3 shadow-xs">
                              <div className="flex items-center gap-2.5">
                                <svg
                                  width="14"
                                  height="14"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="2.2"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  className="text-muted-ink"
                                  aria-hidden="true"
                                >
                                  <rect x="4" y="11" width="16" height="10" rx="2" />
                                  <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                                </svg>
                                <span className="text-sm font-bold text-ink">
                                  Use of English
                                </span>
                              </div>
                              <span className="rounded-full bg-chip px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-muted-ink">
                                Compulsory
                              </span>
                            </div>
                          )}

                          <div className="flex flex-wrap gap-2">
                            {jambPool.map((subj) => {
                              const active = selectedSubjects.includes(subj);
                              const lockedOut = jambMaxReached && !active;
                              return (
                                <button
                                  key={subj}
                                  type="button"
                                  disabled={lockedOut}
                                  onClick={() => {
                                    if (isJambOnly) {
                                      triggerHaptic("tap", true);
                                      const nextExtras = active
                                        ? extraPicked.filter((x) => x !== subj)
                                        : extraPicked.length < 3
                                          ? [...extraPicked, subj]
                                          : extraPicked;
                                      setSelectedSubjects([
                                        "Use of English",
                                        ...nextExtras,
                                      ]);
                                      return;
                                    }
                                    toggleMulti(
                                      subj,
                                      selectedSubjects,
                                      setSelectedSubjects
                                    );
                                  }}
                                  className={`rounded-full border px-3.5 py-2 text-xs font-bold transition-all active:scale-[0.97] ${
                                    active
                                      ? "border-ink bg-ink text-paper shadow-xs"
                                      : lockedOut
                                        ? "border-hairline bg-surface text-muted-ink opacity-45 cursor-not-allowed"
                                        : "border-hairline bg-surface-raised text-ink"
                                  }`}
                                >
                                  {subj}
                                </button>
                              );
                            })}
                          </div>
                        </motion.div>
                      );
                    })()}
                  </motion.div>
                )}

                {studyTrack === "scholarship" && (
                  <motion.div
                    key="track-scholarship"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                    className="space-y-5"
                  >
                    <div className="space-y-2">
                      <label className="block text-xs font-bold text-ink">
                        Target scholarship or aptitude test
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {SCHOLARSHIP_EXAMS.map((item) => {
                          const active = selectedScholarship === item;
                          return (
                            <button
                              key={item}
                              type="button"
                              onClick={() => {
                                triggerHaptic("tap", true);
                                setSelectedScholarship(item);
                              }}
                              className={`rounded-full border px-3.5 py-2 text-xs font-bold transition-all active:scale-[0.97] ${
                                active
                                  ? "border-ink bg-ink text-paper"
                                  : "border-hairline bg-surface text-ink"
                              }`}
                            >
                              {item}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {selectedScholarship && (
                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="space-y-2"
                      >
                        <label className="block text-xs font-bold text-ink">
                          Focus areas
                        </label>
                        <div className="flex flex-wrap gap-2">
                          {SCHOLARSHIP_FOCUS_AREAS.map((area) => {
                            const active = selectedFocusAreas.includes(area);
                            return (
                              <button
                                key={area}
                                type="button"
                                onClick={() =>
                                  toggleMulti(
                                    area,
                                    selectedFocusAreas,
                                    setSelectedFocusAreas
                                  )
                                }
                                className={`rounded-full border px-3 py-1.5 text-xs font-bold transition-all active:scale-[0.97] ${
                                  active
                                    ? "border-ink bg-ink text-paper"
                                    : "border-hairline bg-surface text-ink"
                                }`}
                              >
                                {area}
                              </button>
                            );
                          })}
                        </div>
                      </motion.div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Optional Friend's Invite Code */}
              {studyTrack && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  className="space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="invite-code-input"
                      className="text-xs font-bold text-ink"
                    >
                      Friend&apos;s invite code{" "}
                      <span className="font-normal text-muted-ink">
                        (optional)
                      </span>
                    </label>
                    <span className="rounded-full bg-accent-tint px-2.5 py-0.5 text-[11px] font-bold text-[var(--brand)]">
                      Get 3 days of Pro
                    </span>
                  </div>
                  <input
                    id="invite-code-input"
                    type="text"
                    value={inviteCodeInput}
                    onChange={(e) =>
                      setInviteCodeInput(e.target.value.toUpperCase())
                    }
                    maxLength={24}
                    placeholder="e.g. FUTA-ADA24"
                    className="w-full rounded-[16px] border border-hairline bg-surface-raised px-4 py-3.5 text-sm font-semibold uppercase tracking-wide text-ink shadow-xs placeholder:font-normal placeholder:normal-case placeholder:tracking-normal placeholder:text-muted-ink/70 focus:border-ink focus:outline-none"
                  />
                </motion.div>
              )}

              {/* Gender + Favorite Color revealed once track details are filled */}
              {showSharedFinishFields && (
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  className="space-y-5"
                >
                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-ink">
                      I am{" "}
                      <span className="font-normal text-muted-ink">
                        (optional)
                      </span>
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {[
                        { id: "guy", label: "Guy" },
                        { id: "girl", label: "Girl" },
                        { id: "prefer_not_to_say", label: "Prefer not to say" },
                      ].map((item) => {
                        const active = gender === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              triggerHaptic("tap", true);
                              setGender(
                                item.id as "guy" | "girl" | "prefer_not_to_say"
                              );
                            }}
                            className={`rounded-full border px-4 py-2 text-xs font-bold transition-all active:scale-[0.97] ${
                              active
                                ? "border-ink bg-ink text-paper"
                                : "border-hairline bg-surface text-ink"
                            }`}
                          >
                            {item.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div>
                      <label className="block text-xs font-bold text-ink">
                        Favorite color
                      </label>
                      <p className="text-xs text-muted-ink">
                        Used in your tests and exams
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      {ACCENT_SWATCHES.map((swatch) => {
                        const active =
                          accentColor.toLowerCase() === swatch.hex.toLowerCase();
                        return (
                          <motion.button
                            key={swatch.id}
                            type="button"
                            whileTap={{ scale: 0.9 }}
                            onClick={() => handleSelectColor(swatch.hex)}
                            aria-label={`Select ${swatch.name}`}
                            className={`flex h-10 w-10 items-center justify-center rounded-full transition-all ${
                              active
                                ? "ring-2 ring-ink ring-offset-2 ring-offset-paper"
                                : ""
                            }`}
                            style={{ backgroundColor: swatch.hex }}
                          >
                            {active && (
                              <HugeiconsIcon
                                icon={Tick02Icon}
                                size={16}
                                style={{ color: swatch.onAccent }}
                              />
                            )}
                          </motion.button>
                        );
                      })}
                    </div>
                  </div>
                </motion.div>
              )}
            </motion.div>
          )}

          {step === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              transition={{ type: "spring", stiffness: 300, damping: 28 }}
              className="space-y-5 pt-2"
            >
              <div>
                <h1 className="font-display text-[30px] font-extrabold leading-tight tracking-tight">
                  How you learn here, {displayFirstName}
                </h1>
                <p className="mt-1 text-sm text-muted-ink">
                  Designed so you actually understand and remember every topic.
                </p>
              </div>

              <div className="space-y-3.5 pt-2">
                <div data-squircle className="rounded-[18px] border border-hairline bg-surface p-5">
                  <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-accent-tint text-ink accent-transition">
                    <HugeiconsIcon icon={SparklesIcon} size={20} />
                  </div>
                  <h2 className="font-display text-lg font-bold">
                    Personal Academic Companion
                  </h2>
                  <p className="mt-1 text-sm leading-relaxed text-muted-ink">
                    Feedback addresses you by name with warm, clear explanations
                    that feel like a friendly tutor sitting beside you.
                  </p>
                </div>

                <div data-squircle className="rounded-[18px] border border-hairline bg-surface p-5">
                  <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-accent-tint text-ink accent-transition">
                    <HugeiconsIcon icon={Layers01Icon} size={20} />
                  </div>
                  <h2 className="font-display text-lg font-bold">
                    Stacked Knowledge Order
                  </h2>
                  <p className="mt-1 text-sm leading-relaxed text-muted-ink">
                    Tutor Mode walks topics sequentially from simple basics to
                    exam-level reasoning so every concept clicks.
                  </p>
                </div>

                <div data-squircle className="rounded-[18px] border border-hairline bg-surface p-5">
                  <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-accent-tint text-ink accent-transition">
                    <HugeiconsIcon icon={Note01Icon} size={20} />
                  </div>
                  <h2 className="font-display text-lg font-bold">
                    Notes &amp; Source References
                  </h2>
                  <p className="mt-1 text-sm leading-relaxed text-muted-ink">
                    Each feedback card ends with a crisp Key Takeaway to jot
                    down, plus exact syllabus or past question citations.
                  </p>
                </div>
              </div>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div
              key="step3"
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              transition={{ type: "spring", stiffness: 300, damping: 28 }}
              className="flex flex-1 flex-col justify-between space-y-5 pt-2"
            >
              {isFuta && <FutaIllustration isFuta={true} />}

              <div className="space-y-4">
                <motion.div
                  animate={{ height: welcomeCardHeight }}
                  transition={{
                    type: "spring",
                    stiffness: 220,
                    damping: 28,
                    mass: 0.75,
                  }}
                  data-squircle className="overflow-hidden rounded-[26px] border border-hairline bg-surface shadow-xs"
                >
                  <div ref={welcomeCardContentRef} className="p-6">
                    <p className="font-display text-[22px] font-extrabold leading-snug tracking-tight text-ink">
                      <FluidTypewriter
                        text={welcomeBeat1Text}
                        hideCursorOnComplete={beat1Done && coursesLoaded}
                        onComplete={() => setBeat1Done(true)}
                      />
                    </p>

                    {beat1Done && coursesLoaded && !checkingCourses && (
                      <motion.p
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="mt-3 text-sm leading-relaxed text-muted-ink"
                      >
                        <FluidTypewriter
                          text={welcomeBeat2Text}
                          onComplete={() => setBeat2Done(true)}
                        />
                      </motion.p>
                    )}
                  </div>
                </motion.div>

                {/* Branch 2A: Courses Ready */}
                {beat2Done && eligibleCourses.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    data-squircle className="rounded-[22px] border border-hairline bg-surface p-4.5 shadow-xs"
                  >
                    <p className="text-xs font-bold uppercase tracking-wider text-muted-ink">
                      Ready for you
                    </p>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {eligibleCourses.map((course) => (
                        <span
                          key={course.code}
                          className="inline-flex items-center gap-1.5 rounded-full bg-accent-tint/70 px-3 py-1.5 text-xs font-bold text-ink"
                        >
                          <span className="font-extrabold">{course.code}</span>
                          <span className="text-muted-ink">{course.title}</span>
                        </span>
                      ))}
                    </div>
                  </motion.div>
                )}

                {/* Branch 2B: Conversational Course Wishlist */}
                {beat2Done && eligibleCourses.length === 0 && (
                  <CourseWishlistComposer
                    userId={user.id}
                    userEmail={user.email || null}
                    studentName={displayFirstName}
                    studyTrack={studyTrack || "university"}
                    school={
                      studyTrack === "university"
                        ? school
                        : studyTrack === "secondary"
                          ? selectedExams.join(", ") || "JAMB / WAEC"
                          : selectedScholarship || "Scholarship"
                    }
                    department={
                      studyTrack === "university"
                        ? department
                        : studyTrack === "secondary"
                          ? selectedStream || "Science"
                          : selectedFocusAreas[0] || "Aptitude"
                    }
                    level={
                      studyTrack === "university"
                        ? level
                        : studyTrack === "secondary"
                          ? selectedSubjects.join(", ") || "UTME / SSCE"
                          : "Scholarship"
                    }
                    examTargets={
                      studyTrack === "secondary"
                        ? selectedExams
                        : studyTrack === "scholarship" && selectedScholarship
                          ? [selectedScholarship]
                          : []
                    }
                    defaultSuggestedItems={defaultWishlistSuggestions}
                    hapticsEnabled={true}
                    onSubmitted={() => setWishlistSubmitted(true)}
                  />
                )}
              </div>
            </motion.div>
          )}

          {step === 4 && (
            <motion.div
              key="step4"
              initial={{ opacity: 0, x: 18 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -18 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="space-y-4 pt-2"
            >
              <span className="inline-block rounded-full bg-accent-tint px-3 py-1 text-[11px] font-extrabold text-ink">
                Recommended for {studyTrack === "secondary" ? "JAMB season" : "your semester"}
              </span>
              <h1 className="font-display text-[28px] font-extrabold leading-tight tracking-tight text-ink">
                {studyTrack === "secondary"
                  ? "Unlock your full JAMB 300+ prep pass"
                  : `Unlock all ${school.split(",")[0]} packs`}
              </h1>
              <p className="text-xs leading-relaxed text-muted-ink">
                Free gives you 15 practice questions a day and 1 baseline mock.
                Go Pro whenever you want unlimited drilling and ad-free focus.
              </p>

              <div data-squircle className="divide-y divide-hairline overflow-hidden rounded-[20px] border border-hairline bg-surface-raised">
                {[
                  studyTrack === "secondary"
                    ? "Unlimited 4-subject JAMB /400 CBT mocks"
                    : "Unlimited department past-question archives",
                  "Full AI step-by-step explanations, ad-free",
                  "Live Quiz Arena rooms with leaderboard XP",
                  "Offline packs & smart weak-topic drills",
                ].map((benefit) => (
                  <div key={benefit} className="flex items-center gap-3 px-4 py-3.5">
                    <span className="accent-transition flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent text-on-accent">
                      <HugeiconsIcon icon={Tick02Icon} size={13} strokeWidth={2.5} />
                    </span>
                    <span className="text-xs font-bold text-ink">{benefit}</span>
                  </div>
                ))}
              </div>

              {(() => {
                const quarterly = BILLING_PLANS.quarterly;
                const monthly = BILLING_PLANS.monthly;
                const isQuarter = selectedOnboardingPlan === "quarterly";
                return (
                  <>
                    <div className="space-y-2.5">
                      <button
                        type="button"
                        onClick={() => setSelectedOnboardingPlan("quarterly")}
                        data-squircle className={`w-full rounded-[20px] border p-4 text-left transition-colors ${
                          isQuarter
                            ? "border-ink bg-accent-tint/70"
                            : "border-hairline bg-surface-raised"
                        }`}
                      >
                        <div className="flex items-end justify-between gap-3">
                          <div>
                            <span className="inline-block rounded-full bg-accent px-2 py-0.5 text-[10px] font-extrabold text-on-accent">
                              3-Month Pass · Best Value
                            </span>
                            <p className="mt-1.5 font-display font-numeric text-2xl font-extrabold leading-none text-ink">
                              {formatNgn(quarterly.amountNgn)}
                            </p>
                          </div>
                          <div className="text-right tabular-nums">
                            <p className="font-display text-base font-extrabold text-ink">
                              {formatNgn(Math.round(quarterly.amountNgn / 3))}/mo
                            </p>
                            <p className="text-[11px] font-semibold text-muted-ink">
                              Save 16%
                            </p>
                          </div>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setSelectedOnboardingPlan("monthly")}
                        data-squircle className={`w-full rounded-[20px] border p-4 text-left transition-colors ${
                          !isQuarter
                            ? "border-ink bg-accent-tint/70"
                            : "border-hairline bg-surface-raised"
                        }`}
                      >
                        <div className="flex items-end justify-between gap-3">
                          <div>
                            <span className="inline-block rounded-full bg-chip px-2 py-0.5 text-[10px] font-extrabold text-ink">
                              1-Month Pass
                            </span>
                            <p className="mt-1.5 font-display font-numeric text-2xl font-extrabold leading-none text-ink">
                              {formatNgn(monthly.amountNgn)}
                            </p>
                          </div>
                          <div className="text-right tabular-nums">
                            <p className="font-display text-base font-extrabold text-ink">
                              30 days
                            </p>
                            <p className="text-[11px] font-semibold text-muted-ink">
                              One-time pass
                            </p>
                          </div>
                        </div>
                      </button>
                    </div>

                    <a
                      href={buildWhatsAppParentPayUrl({
                        name: displayFirstName,
                        trackLabel:
                          studyTrack === "secondary"
                            ? "JAMB / WAEC"
                            : studyTrack === "scholarship"
                              ? "aptitude test prep"
                              : `${school} exams`,
                        planLabel: isQuarter
                          ? "the 3-month Sability Pro pass"
                          : "the 1-month Sability Pro pass",
                        priceText: isQuarter
                          ? `${formatNgn(quarterly.amountNgn)} (90 days)`
                          : `${formatNgn(monthly.amountNgn)} (30 days)`,
                      })}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex w-full items-center justify-center rounded-full border border-hairline bg-surface-raised py-3 text-xs font-extrabold text-ink transition-colors hover:bg-chip"
                    >
                      Ask a Parent or Sponsor on WhatsApp
                    </a>
                  </>
                );
              })()}

              <button
                type="button"
                disabled={saving}
                onClick={() => void saveOnboardingAndRedirect("/")}
                className="w-full rounded-full py-2.5 text-xs font-bold text-muted-ink transition-colors hover:text-ink"
              >
                Continue free for now
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Pinned Bottom Glass Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-20 mx-auto w-full max-w-md px-5 pb-6 pt-3">
        <div className="glass-light rounded-full p-2">
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            transition={{ type: "spring", stiffness: 300, damping: 26 }}
            onClick={handleNext}
            disabled={saving || (step === 1 && !canContinueStep1)}
            className="accent-transition flex w-full items-center justify-center gap-2 rounded-full bg-accent py-3.5 text-[15px] font-bold text-on-accent shadow-sm disabled:opacity-45"
          >
            {saving && (
              <HugeiconsIcon
                icon={Loading03Icon}
                size={18}
                className="animate-spin"
              />
            )}
            <span>
              {step === 4
                ? "Unlock Sability Pro"
                : step === 3 && eligibleCourses.length === 0 && !wishlistSubmitted
                  ? "Skip & continue"
                  : "Continue"}
            </span>
          </motion.button>
        </div>
      </div>
      <SearchableSelectSheet
        open={pickerModal === "state"}
        title="Choose your state"
        searchPlaceholder="Search state (e.g. Ondo, Lagos)..."
        options={stateOptions}
        value={selectedState}
        onSelect={(nextState) => setDraftState(nextState)}
        onClose={() => setPickerModal(null)}
      />

      <SearchableSelectSheet
        open={pickerModal === "school"}
        title="Select your university"
        searchPlaceholder="Search university..."
        options={schoolOptions}
        value={school}
        allowCustom={true}
        onSelect={(nextSchool) => {
          setSchool(nextSchool);
          const nextDepts = getDepartmentsForSchool(nextSchool);
          if (!nextDepts.includes(department)) {
            setDepartment(nextDepts[0] || department);
          }
        }}
        onClose={() => setPickerModal(null)}
      />

      <SearchableSelectSheet
        open={pickerModal === "department"}
        title="Select your department"
        searchPlaceholder="Search department (e.g. IPE, Medicine)..."
        options={departmentOptions}
        value={department}
        allowCustom={true}
        onSelect={(nextDept) => setDepartment(nextDept)}
        onClose={() => setPickerModal(null)}
      />
    </div>
  );
}
