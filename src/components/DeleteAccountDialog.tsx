"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Alert02Icon,
  ArrowLeft01Icon,
  Loading03Icon,
  Tick02Icon,
} from "@hugeicons/core-free-icons";
import { useAuth } from "@/components/AuthProvider";

const DELETE_REASONS = [
  "My courses or department aren't available yet",
  "I finished my exams or graduated",
  "Sability Pro feels too expensive",
  "App bugs or slow loading",
  "Found another study app",
  "Other",
] as const;

interface DeleteAccountDialogProps {
  onClose: () => void;
  onDeleted: () => void;
  onJokeCancel?: () => void;
}

export function DeleteAccountDialog({
  onClose,
  onDeleted,
  onJokeCancel,
}: DeleteAccountDialogProps) {
  const { session, signOut } = useAuth();
  const [step, setStep] = useState<"reason" | "confirm">("reason");
  const [selectedReason, setSelectedReason] = useState<string>("");
  const [details, setDetails] = useState("");
  const [confirmText, setConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const canDelete = confirmText.trim() === "DELETE" && !deleting;

  const handleDelete = async () => {
    if (!canDelete) return;
    setDeleting(true);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/account/delete", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(session?.access_token
            ? { Authorization: `Bearer ${session.access_token}` }
            : {}),
        },
        body: JSON.stringify({
          reason: selectedReason || "Skipped",
          details: details.trim() || undefined,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
      };

      if (!res.ok || !data.ok) {
        setErrorMsg(
          data.error || "Could not delete your account. Please try again."
        );
        setDeleting(false);
        return;
      }

      if (typeof window !== "undefined") {
        localStorage.removeItem("quizzy_lastReview");
      }
      await signOut();
      onDeleted();
    } catch {
      setErrorMsg("Network error while deleting your account.");
      setDeleting(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={deleting ? undefined : onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-5 backdrop-blur-xs"
    >
      <motion.div
        initial={{ scale: 0.94, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.94, opacity: 0 }}
        transition={{ type: "spring", stiffness: 320, damping: 28 }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-account-title"
        data-squircle className="w-full max-w-sm overflow-hidden rounded-[26px] border border-hairline bg-surface-raised text-ink shadow-xl"
      >
        <div className="custom-scrollbar max-h-[90dvh] overflow-y-auto p-6">
        <AnimatePresence mode="wait" initial={false}>
          {step === "reason" ? (
            <motion.div
              key="step-reason"
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-danger-tint text-danger">
                <HugeiconsIcon icon={Alert02Icon} size={22} />
              </div>

              <h2
                id="delete-account-title"
                className="mt-4 font-display text-xl font-extrabold tracking-tight text-ink"
              >
                Before you go, why are you leaving?
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-ink">
                Your honest feedback helps us improve Sability for other
                students. Responses are saved without your name or email.
              </p>

              <div className="mt-4 space-y-2">
                {DELETE_REASONS.map((reason) => {
                  const active = selectedReason === reason;
                  return (
                    <button
                      key={reason}
                      type="button"
                      onClick={() => setSelectedReason(reason)}
                      className={`flex w-full items-center justify-between gap-2.5 rounded-[14px] border px-3.5 py-2.5 text-left text-xs font-semibold transition-colors ${
                        active
                          ? "border-danger/50 bg-danger-tint/45 font-bold text-ink"
                          : "border-hairline bg-paper text-ink hover:border-ink/25"
                      }`}
                    >
                      <span className="leading-snug">{reason}</span>
                      <span
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors ${
                          active
                            ? "border-danger bg-danger text-white"
                            : "border-ink/20"
                        }`}
                      >
                        {active && <HugeiconsIcon icon={Tick02Icon} size={10} />}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-3.5">
                <label
                  htmlFor="delete-feedback-details"
                  className="mb-1.5 block text-[11px] font-semibold text-muted-ink"
                >
                  Anything we could have done better? (optional)
                </label>
                <textarea
                  id="delete-feedback-details"
                  rows={2}
                  maxLength={600}
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  placeholder="Missing course code, bug details, or suggestion..."
                  className="w-full resize-none rounded-[14px] border border-hairline bg-paper px-3.5 py-2.5 text-base text-ink placeholder:text-muted-ink/70 focus:border-ink focus:outline-none sm:text-xs"
                />
              </div>

              <div className="mt-5 space-y-2">
                <button
                  type="button"
                  disabled={!selectedReason}
                  onClick={() => setStep("confirm")}
                  className="w-full rounded-full bg-danger py-3.5 text-sm font-bold text-white transition-opacity disabled:opacity-45"
                >
                  Continue
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedReason("");
                    setStep("confirm");
                  }}
                  className="w-full rounded-full py-2 text-xs font-semibold text-muted-ink transition-colors hover:text-ink"
                >
                  Skip &amp; continue
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (onJokeCancel) onJokeCancel();
                    else onClose();
                  }}
                  className="w-full rounded-full border border-ink/20 bg-surface-raised py-3 text-sm font-bold text-ink transition-colors hover:bg-chip"
                >
                  I was just joking 😔
                </button>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="step-confirm"
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 12 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-danger-tint text-danger">
                  <HugeiconsIcon icon={Alert02Icon} size={22} />
                </div>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => setStep("reason")}
                  className="inline-flex items-center gap-1.5 rounded-full bg-chip px-4 py-2 text-sm font-bold text-ink transition-colors hover:bg-ink/10 disabled:opacity-50"
                >
                  <HugeiconsIcon icon={ArrowLeft01Icon} size={16} />
                  <span>Back</span>
                </button>
              </div>

              <h2
                id="delete-account-title"
                className="mt-4 font-display text-2xl font-extrabold tracking-tight text-ink"
              >
                Delete your account?
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-muted-ink">
                This permanently deletes your profile, streak, XP and saved
                progress. This cannot be undone.
              </p>

              <div className="mt-4 space-y-2">
                <label
                  htmlFor="delete-confirm-input"
                  className="block text-xs font-bold text-ink"
                >
                  Type DELETE to confirm
                </label>
                <input
                  id="delete-confirm-input"
                  type="text"
                  value={confirmText}
                  onChange={(e) => setConfirmText(e.target.value)}
                  placeholder="DELETE"
                  autoCapitalize="characters"
                  autoComplete="off"
                  disabled={deleting}
                  className="w-full rounded-[14px] border border-danger/60 bg-surface-raised px-4 py-3 text-base font-semibold text-ink placeholder:text-muted-ink/70 focus:border-danger focus:outline-none sm:text-sm"
                />
              </div>

              {errorMsg && (
                <p className="mt-3 rounded-[12px] bg-danger-tint px-3 py-2 text-xs font-semibold text-danger">
                  {errorMsg}
                </p>
              )}

              <div className="mt-5 space-y-2.5">
                <button
                  type="button"
                  disabled={!canDelete}
                  onClick={handleDelete}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-danger py-3.5 text-sm font-bold text-white transition-opacity disabled:opacity-45"
                >
                  {deleting && (
                    <HugeiconsIcon
                      icon={Loading03Icon}
                      size={16}
                      className="animate-spin"
                    />
                  )}
                  <span>Delete my account</span>
                </button>

                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => {
                    if (onJokeCancel) onJokeCancel();
                    else onClose();
                  }}
                  className="w-full rounded-full border border-ink/20 bg-surface-raised py-3.5 text-sm font-bold text-ink transition-colors hover:bg-chip disabled:opacity-50"
                >
                  I was just joking 😔
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        </div>
      </motion.div>
    </motion.div>
  );
}
