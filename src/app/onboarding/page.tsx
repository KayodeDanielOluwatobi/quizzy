"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowLeft01Icon,
  Tick02Icon,
  SparklesIcon,
  Layers01Icon,
  Note01Icon,
  Loading03Icon,
} from "@hugeicons/core-free-icons";
import { useAuth } from "@/components/AuthProvider";
import { FutaIllustration } from "@/components/FutaIllustration";
import {
  ACCENT_SWATCHES,
  FUTA_DEPARTMENTS,
  LEVELS,
  SCHOOLS,
} from "@/lib/brand";
import { triggerHaptic } from "@/lib/haptics";

export default function OnboardingPage() {
  const router = useRouter();
  const {
    user,
    profile,
    loading,
    firstName,
    updateProfile,
    applyAccentPreview,
  } = useAuth();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [draftSchool, setSchool] = useState<string | null>(null);
  const [draftDepartment, setDepartment] = useState<string | null>(null);
  const [draftLevel, setLevel] = useState<string | null>(null);
  const [draftGender, setGender] = useState<"guy" | "girl" | "prefer_not_to_say" | null>(null);
  const [draftAccentColor, setAccentColor] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const school = draftSchool ?? profile?.school ?? "FUTA, Akure";
  const department =
    draftDepartment ??
    profile?.department ??
    "Electrical and Electronics Engineering";
  const level = draftLevel ?? profile?.level ?? "300L";
  const gender = draftGender ?? profile?.gender ?? "prefer_not_to_say";
  const accentColor =
    draftAccentColor ?? profile?.accent_color ?? ACCENT_SWATCHES[0].hex;

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/");
    }
  }, [loading, user, router]);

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

  const handleSelectColor = (hex: string) => {
    triggerHaptic("tap", true);
    setAccentColor(hex);
    applyAccentPreview(hex);
  };

  const handleNext = async () => {
    triggerHaptic("tap", true);
    if (step === 1) {
      setStep(2);
      return;
    }
    if (step === 2) {
      setStep(3);
      return;
    }

    setSaving(true);
    await updateProfile({
      school,
      department: department.trim() || "Biochemistry",
      level,
      gender,
      accent_color: accentColor,
      onboarded: true,
    });
    setSaving(false);
    router.replace("/");
  };

  const isFuta = school.toUpperCase().includes("FUTA");

  return (
    <div className="relative flex min-h-[100dvh] flex-col bg-paper text-ink">
      {/* Warm ambient accent glow behind bottom pinned bar */}
      <div
        className="pointer-events-none fixed bottom-0 left-1/2 h-[220px] w-[420px] -translate-x-1/2 rounded-full blur-[70px] opacity-55 transition-colors duration-300"
        style={{ background: "var(--accent-glow)" }}
        aria-hidden="true"
      />

      {/* Header with Back + 3-Step Segmented Progress */}
      <header className="relative z-10 mx-auto flex w-full max-w-md items-center gap-3 px-5 pt-6 pb-2">
        <button
          type="button"
          onClick={() => {
            if (step > 1) setStep((s) => (s - 1) as 1 | 2 | 3);
            else router.push("/");
          }}
          aria-label="Go back"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-hairline bg-surface text-ink transition-transform active:scale-[0.95]"
        >
          <HugeiconsIcon icon={ArrowLeft01Icon} size={18} />
        </button>

        <div className="grid flex-1 grid-cols-3 gap-2">
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="h-1.5 overflow-hidden rounded-full bg-chip"
            >
              <motion.div
                initial={false}
                animate={{ scaleX: step >= idx ? 1 : 0 }}
                transition={{ type: "spring", stiffness: 300, damping: 28 }}
                style={{ originX: 0 }}
                className="h-full w-full rounded-full bg-accent accent-transition"
              />
            </div>
          ))}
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
                  We tailor your courses and questions to your school.
                </p>
              </div>

              {/* School */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-ink">
                  School
                </label>
                <div className="space-y-2">
                  {SCHOOLS.slice(0, 2).map((s) => {
                    const active = school === s.id;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setSchool(s.id)}
                        className={`accent-transition flex w-full items-center justify-between rounded-[16px] border px-4 py-3 text-left ${
                          active
                            ? "border-ink bg-accent-tint"
                            : "border-hairline bg-surface"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-ink text-xs font-bold text-white">
                            {s.short}
                          </span>
                          <span className="text-sm font-semibold">{s.name}</span>
                        </div>
                        {active && (
                          <HugeiconsIcon icon={Tick02Icon} size={18} />
                        )}
                      </button>
                    );
                  })}
                  <select
                    value={school}
                    onChange={(e) => setSchool(e.target.value)}
                    aria-label="Choose another school"
                    className="w-full rounded-[16px] border border-hairline bg-surface px-4 py-3 text-sm font-medium text-ink focus:outline-none focus:ring-2 focus:ring-accent"
                  >
                    {SCHOOLS.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Department */}
              <div className="space-y-2">
                <label
                  htmlFor="dept-select"
                  className="block text-xs font-bold text-ink"
                >
                  Department
                </label>
                <select
                  id="dept-select"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full rounded-[16px] border border-hairline bg-surface px-4 py-3.5 text-sm font-semibold text-ink focus:outline-none focus:ring-2 focus:ring-accent"
                >
                  {FUTA_DEPARTMENTS.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>
              </div>

              {/* Level */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-ink">Level</label>
                <div className="flex flex-wrap gap-2">
                  {LEVELS.map((lvl) => {
                    const active = level === lvl;
                    return (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setLevel(lvl)}
                        className={`rounded-full border px-4 py-2 text-xs font-bold transition-all active:scale-[0.97] ${
                          active
                            ? "border-ink bg-ink text-white"
                            : "border-hairline bg-surface text-ink"
                        }`}
                      >
                        {lvl}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Optional Gender */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-ink">
                  I am <span className="font-normal text-muted-ink">(optional)</span>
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
                        onClick={() =>
                          setGender(
                            item.id as "guy" | "girl" | "prefer_not_to_say"
                          )
                        }
                        className={`rounded-full border px-4 py-2 text-xs font-bold transition-all active:scale-[0.97] ${
                          active
                            ? "border-ink bg-ink text-white"
                            : "border-hairline bg-surface text-ink"
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Favorite Color Swatches */}
              <div className="space-y-2">
                <div>
                  <label className="block text-xs font-bold text-ink">
                    Favorite color
                  </label>
                  <p className="text-xs text-muted-ink">
                    Used in your tests and exams
                  </p>
                </div>
                <div className="flex items-center gap-3 pt-1">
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
                          active ? "ring-2 ring-ink ring-offset-2 ring-offset-paper" : ""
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
                  How you learn here, {firstName}
                </h1>
                <p className="mt-1 text-sm text-muted-ink">
                  Designed so you actually understand and remember every topic.
                </p>
              </div>

              <div className="space-y-3.5 pt-2">
                <div className="rounded-[18px] border border-hairline bg-surface p-5">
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

                <div className="rounded-[18px] border border-hairline bg-surface p-5">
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

                <div className="rounded-[18px] border border-hairline bg-surface p-5">
                  <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-accent-tint text-ink accent-transition">
                    <HugeiconsIcon icon={Note01Icon} size={20} />
                  </div>
                  <h2 className="font-display text-lg font-bold">
                    Notes &amp; Source References
                  </h2>
                  <p className="mt-1 text-sm leading-relaxed text-muted-ink">
                    Each feedback card ends with a crisp Key Takeaway to jot
                    down, plus exact lecture note or past question citations.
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
              className="flex flex-1 flex-col justify-between pt-4"
            >
              <FutaIllustration isFuta={isFuta} />

              <div className="mt-6 rounded-[26px] border border-hairline bg-surface p-6 shadow-sm">
                <h1 className="font-display text-[28px] font-extrabold tracking-tight text-ink">
                  {isFuta ? "Welcome to FUTA" : `Welcome, ${firstName}`}
                </h1>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-ink">
                  Your {department} ({level}) courses and practice sessions are
                  ready.
                </p>
              </div>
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
            disabled={saving}
            className="accent-transition flex w-full items-center justify-center gap-2 rounded-full bg-accent py-3.5 text-[15px] font-bold text-on-accent shadow-sm disabled:opacity-60"
          >
            {saving && (
              <HugeiconsIcon
                icon={Loading03Icon}
                size={18}
                className="animate-spin"
              />
            )}
            <span>{step === 3 ? "Enter" : "Continue"}</span>
          </motion.button>
        </div>
      </div>
    </div>
  );
}
