"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowLeft01Icon,
  ArrowRight01Icon,
  Loading03Icon,
} from "@hugeicons/core-free-icons";
import { useAuth } from "@/components/AuthProvider";
import { SearchableSelectSheet } from "@/components/SearchableSelectSheet";
import { LEVELS, NIGERIAN_STATES, SCHOOLS } from "@/lib/brand";
import { getDepartmentsForSchool } from "@/lib/universities";
import { triggerHaptic } from "@/lib/haptics";
import type { StudyTrack, TrackProfiles } from "@/types/quiz";

const TRACK_OPTIONS: { id: StudyTrack; label: string; desc: string }[] = [
  {
    id: "university",
    label: "University / Polytechnic",
    desc: "Campus courses, CBT & past questions",
  },
  {
    id: "secondary",
    label: "Secondary / Exam Prep",
    desc: "JAMB UTME, WAEC, NECO & Post-UTME",
  },
  {
    id: "scholarship",
    label: "Scholarship & Aptitude",
    desc: "MTN, PTDF, NNPC/Total & aptitude drills",
  },
];

const SECONDARY_EXAMS = ["JAMB UTME", "WAEC (WASSCE)", "NECO", "Post-UTME"];
const STREAMS = ["Science", "Commercial", "Art"];
const SCHOLARSHIPS = [
  "MTN Foundation",
  "PTDF",
  "NNPC / TotalEnergies",
  "Chevening / Commonwealth",
  "General Aptitude",
];

function getTrackStorageKey(userId: string): string {
  return `quizzy_track_profiles_${userId}`;
}

function readLocalTrackProfiles(userId: string): TrackProfiles {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(getTrackStorageKey(userId));
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as TrackProfiles)
      : {};
  } catch {
    return {};
  }
}

function writeLocalTrackProfiles(userId: string, data: TrackProfiles): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(getTrackStorageKey(userId), JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

function getTimeGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export default function EditProfilePage() {
  const router = useRouter();
  const {
    user,
    profile,
    loading,
    firstName,
    googleName,
    updateProfile,
  } = useAuth();

  const [draftName, setDraftName] = useState<string | null>(null);
  const [draftTrack, setDraftTrack] = useState<StudyTrack | null>(null);
  const [draftSchool, setDraftSchool] = useState<string | null>(null);
  const [draftDepartment, setDraftDepartment] = useState<string | null>(null);
  const [draftLevel, setDraftLevel] = useState<string | null>(null);
  const [draftExams, setDraftExams] = useState<string[] | null>(null);
  const [draftStream, setDraftStream] = useState<string | null>(null);
  const [draftState, setDraftState] = useState<string | null>(null);
  const [draftScholarship, setDraftScholarship] = useState<string | null>(null);
  const [draftGender, setDraftGender] = useState<
    "guy" | "girl" | "prefer_not_to_say" | null
  >(null);
  const [pickerModal, setPickerModal] = useState<
    "school" | "department" | "level" | "state" | null
  >(null);
  const [saving, setSaving] = useState(false);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/");
    }
  }, [loading, user, router]);

  const profileTrack: StudyTrack = profile?.study_track ?? "university";
  const studyTrack: StudyTrack = draftTrack ?? profileTrack;
  const userId = user?.id ?? null;

  const localTrackProfiles = useMemo<TrackProfiles>(
    () => (userId ? readLocalTrackProfiles(userId) : {}),
    [userId]
  );

  const savedTrackProfiles = useMemo<TrackProfiles>(
    () => ({
      university:
        profile?.track_profiles?.university ?? localTrackProfiles.university,
      secondary:
        profile?.track_profiles?.secondary ?? localTrackProfiles.secondary,
      scholarship:
        profile?.track_profiles?.scholarship ?? localTrackProfiles.scholarship,
    }),
    [profile?.track_profiles, localTrackProfiles]
  );

  const savedUni = savedTrackProfiles.university;
  const baseSchool =
    profile?.study_track === "university" && profile.school?.trim()
      ? profile.school.trim()
      : savedUni?.school?.trim() || "FUTA, Akure";
  const school = draftSchool ?? baseSchool;

  const schoolOptions = useMemo(
    () => SCHOOLS.map((s) => ({ value: s.id, label: s.name })),
    []
  );
  const departmentOptions = useMemo(
    () => getDepartmentsForSchool(school).map((d) => ({ value: d, label: d })),
    [school]
  );
  const levelOptions = useMemo(
    () => LEVELS.map((lvl) => ({ value: lvl, label: lvl })),
    []
  );
  const stateOptions = useMemo(
    () => NIGERIAN_STATES.map((st) => ({ value: st, label: st })),
    []
  );

  if (loading || !user || !profile) {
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

  const baseName = (profile.preferred_name ?? firstName ?? "").trim();
  const preferredName = draftName ?? baseName;
  const baseDepartment =
    profile.study_track === "university" && profile.department?.trim()
      ? profile.department.trim()
      : savedUni?.department?.trim() || "Biochemistry";
  const department = draftDepartment ?? baseDepartment;
  const baseLevel =
    profile.study_track === "university" &&
    (LEVELS as readonly string[]).includes(profile.level)
      ? profile.level
      : savedUni?.level && (LEVELS as readonly string[]).includes(savedUni.level)
        ? savedUni.level
        : "100L";
  const level = draftLevel ?? baseLevel;
  const baseExams =
    profile.study_track === "secondary" && profile.exam_targets?.length
      ? profile.exam_targets
      : savedTrackProfiles.secondary?.exams?.length
        ? savedTrackProfiles.secondary.exams
        : ["JAMB UTME"];
  const selectedExams = draftExams ?? baseExams;
  const baseStream =
    profile.study_track === "secondary" && profile.academic_stream
      ? profile.academic_stream
      : savedTrackProfiles.secondary?.stream || "Science";
  const selectedStream = draftStream ?? baseStream;
  const baseState =
    profile.study_track === "secondary" && profile.state?.trim()
      ? profile.state.trim()
      : savedTrackProfiles.secondary?.state?.trim() ||
        profile.state?.trim() ||
        "";
  const selectedState = draftState ?? baseState;
  const baseScholarship =
    profile.study_track === "scholarship" && profile.exam_targets?.[0]
      ? profile.exam_targets[0]
      : savedTrackProfiles.scholarship?.target || "MTN Foundation";
  const selectedScholarship = draftScholarship ?? baseScholarship;
  const gender = draftGender ?? profile.gender;

  const trimmedName = preferredName.trim();
  const isNameValid = trimmedName.length >= 1 && trimmedName.length <= 30;
  const trackChanged = studyTrack !== profileTrack;
  const uniChanged =
    studyTrack === "university" &&
    profileTrack === "university" &&
    (school !== baseSchool ||
      department !== baseDepartment ||
      level !== baseLevel);
  const secondaryChanged =
    studyTrack === "secondary" &&
    (selectedStream !== baseStream ||
      selectedState !== baseState ||
      selectedExams.slice().sort().join("|") !==
        baseExams.slice().sort().join("|"));
  const scholarshipChanged =
    studyTrack === "scholarship" && selectedScholarship !== baseScholarship;
  const studiesChanged =
    trackChanged || uniChanged || secondaryChanged || scholarshipChanged;
  const isDirty =
    trimmedName !== baseName || studiesChanged || gender !== profile.gender;

  const canSave = isDirty && isNameValid && !saving;
  const previewName = trimmedName || "Scholar";

  const goBack = () => {
    if (leaving) return;
    setLeaving(true);
    if (typeof window !== "undefined") {
      try {
        sessionStorage.setItem("quizzy_route_back", "1");
      } catch {
        // Ignore storage errors
      }
    }
    setTimeout(() => {
      if (typeof window !== "undefined" && window.history.length > 1) {
        router.back();
      } else {
        router.replace("/?tab=profile");
      }
    }, 130);
  };

  const handleSave = async () => {
    if (!canSave) return;
    triggerHaptic("tap", profile.haptics_enabled);
    setSaving(true);

    const finalSchool =
      studyTrack === "university"
        ? school
        : studyTrack === "secondary"
          ? selectedExams.join(", ") || "JAMB / WAEC"
          : selectedScholarship || "Scholarship Prep";

    const finalDepartment =
      studyTrack === "university"
        ? department.trim() || "Biochemistry"
        : studyTrack === "secondary"
          ? selectedStream || "Science"
          : "Aptitude";

    const finalLevel =
      studyTrack === "university"
        ? level
        : studyTrack === "secondary"
          ? profile.study_track === "secondary" && profile.level
            ? profile.level
            : savedTrackProfiles.secondary?.level || "UTME / SSCE"
          : "Scholarship";

    const finalExamTargets =
      studyTrack === "secondary"
        ? selectedExams
        : studyTrack === "scholarship"
          ? [selectedScholarship]
          : [];

    const nextTrackProfiles: TrackProfiles = {
      ...savedTrackProfiles,
    };

    // Preserve outgoing track details before writing the new active track
    if (profileTrack === "university" && profile.school?.trim()) {
      nextTrackProfiles.university = {
        school: profile.school.trim(),
        department: profile.department?.trim() || "Biochemistry",
        level: (LEVELS as readonly string[]).includes(profile.level)
          ? profile.level
          : "100L",
      };
    } else if (profileTrack === "secondary") {
      nextTrackProfiles.secondary = {
        exams: profile.exam_targets?.length
          ? profile.exam_targets
          : ["JAMB UTME"],
        stream: profile.academic_stream || "Science",
        level: profile.level || "UTME / SSCE",
        state:
          profile.state?.trim() ||
          savedTrackProfiles.secondary?.state?.trim() ||
          undefined,
      };
    } else if (profileTrack === "scholarship") {
      nextTrackProfiles.scholarship = {
        target:
          profile.exam_targets?.[0] || profile.school || "MTN Foundation",
      };
    }

    if (studyTrack === "university") {
      nextTrackProfiles.university = {
        school: finalSchool,
        department: finalDepartment,
        level: finalLevel,
      };
    } else if (studyTrack === "secondary") {
      nextTrackProfiles.secondary = {
        exams: selectedExams,
        stream: selectedStream,
        level: finalLevel,
        state: selectedState || undefined,
      };
    } else {
      nextTrackProfiles.scholarship = {
        target: selectedScholarship,
      };
    }

    writeLocalTrackProfiles(user.id, nextTrackProfiles);

    await updateProfile({
      preferred_name: trimmedName.slice(0, 30),
      google_name: googleName || profile.google_name || null,
      study_track: studyTrack,
      exam_targets: finalExamTargets,
      academic_stream: studyTrack === "secondary" ? selectedStream : null,
      track_profiles: nextTrackProfiles,
      state:
        studyTrack === "secondary"
          ? selectedState || null
          : (profile.state ?? null),
      school: finalSchool,
      department: finalDepartment,
      level: finalLevel,
      gender,
    });
    setSaving(false);
    goBack();
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 24 }}
      animate={leaving ? { opacity: 0, x: 22 } : { opacity: 1, x: 0 }}
      transition={{
        duration: leaving ? 0.14 : 0.24,
        ease: [0.22, 1, 0.36, 1],
      }}
      className="min-h-[100dvh] bg-paper text-ink"
    >
      <div className="mx-auto w-full max-w-md px-5 pt-6 pb-14">
        {/* Header */}
        <header className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                triggerHaptic("tap", profile.haptics_enabled);
                goBack();
              }}
              aria-label="Back"
              className="flex h-12 w-12 items-center justify-center rounded-full border border-hairline bg-surface-raised text-ink transition-transform active:scale-95"
            >
              <HugeiconsIcon icon={ArrowLeft01Icon} size={22} />
            </button>
            <h1 className="font-display text-xl font-extrabold text-ink">
              Edit profile
            </h1>
          </div>

          <button
            type="button"
            disabled={!canSave}
            onClick={handleSave}
            className="accent-transition rounded-full bg-accent px-5 py-2 text-xs font-extrabold text-on-accent shadow-xs transition-opacity disabled:opacity-40"
          >
            {saving ? "Saving..." : "Save"}
          </button>
        </header>

        <div className="mt-6 space-y-5">
          {/* Preferred Name + Live Preview */}
          <section className="space-y-2.5">
            <label
              htmlFor="edit-preferred-name"
              className="block text-xs font-semibold text-muted-ink"
            >
              What should we call you?
            </label>
            <input
              id="edit-preferred-name"
              type="text"
              value={preferredName}
              onChange={(e) => setDraftName(e.target.value)}
              maxLength={30}
              placeholder="First name or nickname"
              className="w-full rounded-[14px] border border-ink/25 bg-accent-tint/65 px-4 py-3 text-[15px] font-semibold text-ink placeholder:text-muted-ink focus:border-ink focus:outline-none"
            />
            {!isNameValid ? (
              <p className="text-[11px] font-semibold text-danger">
                Enter between 1 and 30 characters.
              </p>
            ) : (
              <p className="text-[11px] text-muted-ink">
                Used in greetings and feedback. Only you see it.
              </p>
            )}

            <div data-squircle className="rounded-[16px] bg-chip px-4 py-3.5 space-y-1">
              <p className="text-[11px] font-semibold text-muted-ink">
                Preview
              </p>
              <p className="font-display text-base font-extrabold text-ink">
                {getTimeGreeting()}, {previewName}
              </p>
              <p className="text-xs text-muted-ink">
                {previewName}, you sure say you don read today like this
              </p>
            </div>
          </section>

          {/* Read-only Google Name */}
          <section className="space-y-1.5">
            <p className="text-xs font-semibold text-muted-ink">
              Name from your Google account
            </p>
            <div className="flex items-center justify-between gap-3 rounded-[14px] bg-chip px-4 py-3">
              <span className="truncate text-sm font-medium text-ink">
                {googleName || "Google account"}
              </span>
              <span className="shrink-0 rounded-full bg-surface-raised px-2.5 py-0.5 text-[11px] font-bold text-ink">
                Google
              </span>
            </div>
          </section>

          {/* Study Track Switcher */}
          <section className="space-y-2">
            <p className="text-xs font-semibold text-muted-ink">Study track</p>
            <div className="space-y-2">
              {TRACK_OPTIONS.map((option) => {
                const active = studyTrack === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      triggerHaptic("tap", profile.haptics_enabled);
                      setDraftTrack(option.id);
                    }}
                    data-squircle className={`flex w-full items-center justify-between gap-3 rounded-[16px] border px-4 py-3 text-left transition-colors active:scale-[0.99] ${
                      active
                        ? "border-accent bg-accent-tint/70 text-ink"
                        : "border-hairline bg-surface-raised text-ink hover:border-ink/25"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-ink">
                        {option.label}
                      </p>
                      <p className="mt-0.5 text-[11px] text-muted-ink">
                        {option.desc}
                      </p>
                    </div>
                    <span
                      aria-hidden="true"
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
                        active ? "border-accent" : "border-hairline"
                      }`}
                    >
                      {active && (
                        <span className="h-2.5 w-2.5 rounded-full bg-accent" />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Your studies */}
          <section className="space-y-2.5">
            <p className="text-xs font-semibold text-muted-ink">Your studies</p>

            {studyTrack === "university" && (
              <div data-squircle className="divide-y divide-hairline overflow-hidden rounded-[18px] border border-hairline bg-surface-raised">
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic("tap", profile.haptics_enabled);
                    setPickerModal("school");
                  }}
                  className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-chip/40"
                >
                  <span className="shrink-0 text-xs font-medium text-muted-ink">
                    School
                  </span>
                  <div className="flex min-w-0 items-center gap-1.5">
                    <span className="truncate text-right text-xs font-bold text-ink">
                      {school}
                    </span>
                    <HugeiconsIcon
                      icon={ArrowRight01Icon}
                      size={14}
                      className="shrink-0 text-muted-ink"
                    />
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic("tap", profile.haptics_enabled);
                    setPickerModal("department");
                  }}
                  className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-chip/40"
                >
                  <span className="shrink-0 text-xs font-medium text-muted-ink">
                    Department
                  </span>
                  <div className="flex min-w-0 items-center gap-1.5">
                    <span className="truncate text-right text-xs font-bold text-ink">
                      {department}
                    </span>
                    <HugeiconsIcon
                      icon={ArrowRight01Icon}
                      size={14}
                      className="shrink-0 text-muted-ink"
                    />
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic("tap", profile.haptics_enabled);
                    setPickerModal("level");
                  }}
                  className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-chip/40"
                >
                  <span className="shrink-0 text-xs font-medium text-muted-ink">
                    Level
                  </span>
                  <div className="flex min-w-0 items-center gap-1.5">
                    <span className="truncate text-right text-xs font-bold text-ink">
                      {level}
                    </span>
                    <HugeiconsIcon
                      icon={ArrowRight01Icon}
                      size={14}
                      className="shrink-0 text-muted-ink"
                    />
                  </div>
                </button>
              </div>
            )}

            {studyTrack === "secondary" && (
              <div data-squircle className="space-y-3 rounded-[18px] border border-hairline bg-surface-raised p-4">
                <div className="space-y-2">
                  <p className="text-[11px] font-semibold text-muted-ink">
                    Target exams
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {SECONDARY_EXAMS.map((exam) => {
                      const active = selectedExams.includes(exam);
                      return (
                        <button
                          key={exam}
                          type="button"
                          onClick={() => {
                            triggerHaptic("tap", profile.haptics_enabled);
                            if (active && selectedExams.length === 1) return;
                            setDraftExams(
                              active
                                ? selectedExams.filter((e) => e !== exam)
                                : [...selectedExams, exam]
                            );
                          }}
                          className={`rounded-full border px-3.5 py-2 text-xs font-bold transition-colors ${
                            active
                              ? "border-ink bg-ink text-paper"
                              : "border-hairline bg-paper text-ink"
                          }`}
                        >
                          {exam}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-[11px] font-semibold text-muted-ink">
                    Academic stream
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {STREAMS.map((stream) => {
                      const active = selectedStream === stream;
                      return (
                        <button
                          key={stream}
                          type="button"
                          onClick={() => {
                            triggerHaptic("tap", profile.haptics_enabled);
                            setDraftStream(stream);
                          }}
                          className={`rounded-full border px-3.5 py-2 text-xs font-bold transition-colors ${
                            active
                              ? "border-ink bg-ink text-paper"
                              : "border-hairline bg-paper text-ink"
                          }`}
                        >
                          {stream}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-[11px] font-semibold text-muted-ink">
                    State
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic("tap", profile.haptics_enabled);
                      setPickerModal("state");
                    }}
                    className="flex w-full items-center justify-between gap-3 rounded-[14px] border border-hairline bg-paper px-3.5 py-3 text-left transition-colors hover:border-ink/30"
                  >
                    <span
                      className={`truncate text-xs font-bold ${
                        selectedState ? "text-ink" : "text-muted-ink"
                      }`}
                    >
                      {selectedState || "Select your state"}
                    </span>
                    <HugeiconsIcon
                      icon={ArrowRight01Icon}
                      size={14}
                      className="shrink-0 text-muted-ink"
                    />
                  </button>
                </div>
              </div>
            )}

            {studyTrack === "scholarship" && (
              <div data-squircle className="space-y-2 rounded-[18px] border border-hairline bg-surface-raised p-4">
                <p className="text-[11px] font-semibold text-muted-ink">
                  Target test / scholarship
                </p>
                <div className="flex flex-wrap gap-2">
                  {SCHOLARSHIPS.map((item) => {
                    const active = selectedScholarship === item;
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => {
                          triggerHaptic("tap", profile.haptics_enabled);
                          setDraftScholarship(item);
                        }}
                        className={`rounded-full border px-3.5 py-2 text-xs font-bold transition-colors ${
                          active
                            ? "border-ink bg-ink text-paper"
                            : "border-hairline bg-paper text-ink"
                        }`}
                      >
                        {item}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {studiesChanged && (
              <p className="rounded-[12px] bg-accent-tint px-3.5 py-2 text-[11px] font-semibold text-ink">
                {trackChanged
                  ? "Switching your study track will update the courses, Quiz Arenas, and Home cards shown to you."
                  : "Updating your study details will refresh the courses shown on your dashboard."}
              </p>
            )}
          </section>

          {/* Optional Gender */}
          <section className="space-y-2">
            <p className="text-xs font-semibold text-muted-ink">
              I am (optional)
            </p>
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
                      triggerHaptic("tap", profile.haptics_enabled);
                      setDraftGender(
                        item.id as "guy" | "girl" | "prefer_not_to_say"
                      );
                    }}
                    className={`rounded-full border px-4 py-2 text-xs font-bold transition-colors ${
                      active
                        ? "border-ink bg-ink text-paper"
                        : "border-hairline bg-surface-raised text-ink"
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      </div>

      <SearchableSelectSheet
        open={pickerModal === "state"}
        title="Choose your state"
        searchPlaceholder="Search state (e.g. Ondo, Lagos)..."
        options={stateOptions}
        value={selectedState}
        hapticsEnabled={profile.haptics_enabled}
        onSelect={(nextState) => setDraftState(nextState)}
        onClose={() => setPickerModal(null)}
      />

      <SearchableSelectSheet
        open={pickerModal === "school"}
        title="Select your university"
        searchPlaceholder="Search university..."
        options={schoolOptions}
        value={school}
        hapticsEnabled={profile.haptics_enabled}
        allowCustom={true}
        onSelect={(nextSchool) => {
          setDraftSchool(nextSchool);
          const nextDepts = getDepartmentsForSchool(nextSchool);
          if (!nextDepts.includes(department)) {
            setDraftDepartment(nextDepts[0] || department);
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
        hapticsEnabled={profile.haptics_enabled}
        allowCustom={true}
        onSelect={(nextDept) => setDraftDepartment(nextDept)}
        onClose={() => setPickerModal(null)}
      />

      <SearchableSelectSheet
        open={pickerModal === "level"}
        title="Select your level"
        options={levelOptions}
        value={level}
        hapticsEnabled={profile.haptics_enabled}
        showSearch={false}
        onSelect={(nextLevel) => setDraftLevel(nextLevel)}
        onClose={() => setPickerModal(null)}
      />
    </motion.div>
  );
}
