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
import { LEVELS, SCHOOLS } from "@/lib/brand";
import { getDepartmentsForSchool } from "@/lib/universities";
import { triggerHaptic } from "@/lib/haptics";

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
  const [draftSchool, setDraftSchool] = useState<string | null>(null);
  const [draftDepartment, setDraftDepartment] = useState<string | null>(null);
  const [draftLevel, setDraftLevel] = useState<string | null>(null);
  const [draftGender, setDraftGender] = useState<
    "guy" | "girl" | "prefer_not_to_say" | null
  >(null);
  const [pickerModal, setPickerModal] = useState<
    "school" | "department" | "level" | null
  >(null);
  const [saving, setSaving] = useState(false);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/");
    }
  }, [loading, user, router]);

  const school = draftSchool ?? profile?.school ?? "FUTA, Akure";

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
  const department = draftDepartment ?? profile.department;
  const level = draftLevel ?? profile.level;
  const gender = draftGender ?? profile.gender;

  const trimmedName = preferredName.trim();
  const isNameValid = trimmedName.length >= 1 && trimmedName.length <= 30;
  const studiesChanged =
    school !== profile.school ||
    department !== profile.department ||
    level !== profile.level;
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
    await updateProfile({
      preferred_name: trimmedName.slice(0, 30),
      google_name: googleName || profile.google_name || null,
      school,
      department,
      level,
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
              className="flex h-10 w-10 items-center justify-center rounded-full border border-hairline bg-surface-raised text-ink transition-transform active:scale-95"
            >
              <HugeiconsIcon icon={ArrowLeft01Icon} size={18} />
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

            <div className="rounded-[16px] bg-chip px-4 py-3.5 space-y-1">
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

          {/* Your studies */}
          <section className="space-y-2">
            <p className="text-xs font-semibold text-muted-ink">Your studies</p>
            <div className="divide-y divide-hairline overflow-hidden rounded-[18px] border border-hairline bg-surface-raised">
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

            {studiesChanged && (
              <p className="rounded-[12px] bg-accent-tint px-3.5 py-2 text-[11px] font-semibold text-ink">
                Updating school, department, or level will refresh the courses
                shown on your dashboard.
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
