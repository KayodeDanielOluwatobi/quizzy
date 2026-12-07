"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { HugeiconsIcon } from "@hugeicons/react";
import { Alert02Icon, Loading03Icon } from "@hugeicons/core-free-icons";
import { useAuth } from "@/components/AuthProvider";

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
        className="w-full max-w-sm rounded-[26px] border border-hairline bg-surface-raised p-6 text-ink shadow-xl"
      >
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-danger-tint text-danger">
          <HugeiconsIcon icon={Alert02Icon} size={22} />
        </div>

        <h2
          id="delete-account-title"
          className="mt-4 font-display text-2xl font-extrabold tracking-tight text-ink"
        >
          Delete your account?
        </h2>
        <p className="mt-2 text-xs leading-relaxed text-muted-ink">
          This permanently deletes your profile, streak, XP and saved progress.
          This cannot be undone.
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
            className="w-full rounded-[14px] border border-danger/60 bg-surface-raised px-4 py-3 text-sm font-semibold text-ink placeholder:text-muted-ink/70 focus:border-danger focus:outline-none"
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
    </motion.div>
  );
}
