"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { HugeiconsIcon } from "@hugeicons/react";
import { Loading03Icon } from "@hugeicons/core-free-icons";
import {
  HANDLE_MAX,
  handleLength,
  sanitizeHandle,
  validateHandle,
} from "@/lib/arenaHandle";
import { useVisualViewport } from "./useVisualViewport";

const QUICK_EMOJIS = ["🔥", "⚡", "🧠", "🚀", "👑", "🎯", "🧪", "📚"];

interface HandleSheetProps {
  open: boolean;
  initial: string;
  token: string | undefined;
  submitLabel: string;
  onClose: () => void;
  onSaved: () => Promise<void> | void;
}

export function HandleSheet({ open, ...props }: HandleSheetProps) {
  if (typeof document === "undefined") return null;
  // The form mounts on open, so every opening starts fresh.
  return createPortal(
    <AnimatePresence>{open && <SheetBody key="handle-sheet" {...props} />}</AnimatePresence>,
    document.body
  );
}

function SheetBody({ initial, token, submitLabel, onClose, onSaved }: Omit<HandleSheetProps, "open">) {
  const [value, setValue] = useState(() => sanitizeHandle(initial));
  const [serverError, setServerError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLFormElement>(null);
  const viewport = useVisualViewport();
  const reduceMotion = useReducedMotion();

  const problem = validateHandle(value);
  const length = handleLength(value);
  const hint = serverError ?? (value ? (problem ?? "Looks good. Save to check it is free.") : "3 to 24 characters. Emojis welcome.");
  const isError = Boolean(serverError) || (value.length > 0 && Boolean(problem));

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    inputRef.current?.focus();
    return () => {
      document.body.style.overflow = overflow;
      previous?.focus?.();
    };
  }, []);

  const update = (next: string) => {
    setValue(sanitizeHandle(next));
    setServerError(null);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape" && !saving) onClose();
    if (e.key !== "Tab") return;
    const items = dialogRef.current?.querySelectorAll<HTMLElement>("input, button:not(:disabled)");
    if (!items?.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || saving || problem) return;
    setSaving(true);
    setServerError(null);
    try {
      const res = await fetch("/api/arena/room", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ username: value }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setServerError(data.error || "Could not save handle.");
        setSaving(false);
        return;
      }
      await onSaved();
    } catch {
      setServerError("Network error. Check your data and try again.");
      setSaving(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={() => !saving && onClose()}
      // Sized to the visible area so the keyboard never covers the sheet.
      style={viewport ? { top: viewport.offsetTop, height: viewport.height } : { top: 0, height: "100dvh" }}
      className="fixed inset-x-0 z-[60] flex items-end justify-center bg-black/50 backdrop-blur-[2px] sm:items-center sm:p-4"
    >
      <motion.form
        ref={dialogRef}
        onSubmit={save}
        onKeyDown={onKeyDown}
        onClick={(e) => e.stopPropagation()}
        initial={reduceMotion ? false : { y: 48 }}
        animate={{ y: 0 }}
        exit={reduceMotion ? undefined : { y: 48 }}
        transition={{ type: "spring", stiffness: 420, damping: 34 }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="handle-title"
        className="max-h-full w-full max-w-md overflow-y-auto overscroll-contain rounded-t-[28px] border border-hairline bg-surface-raised px-5 pt-5 text-ink shadow-2xl sm:rounded-[28px]"
      >
        <h2 id="handle-title" className="font-display text-xl font-extrabold">
          Pick your arena name
        </h2>
        <p className="mt-0.5 text-xs text-muted-ink">This is what rivals see when you win.</p>

        <div className={`mt-3 flex items-center rounded-2xl border-2 bg-paper px-3.5 ${isError ? "border-danger" : "border-hairline focus-within:border-accent"}`}>
          <span className="arena-accent-ink font-display text-xl font-extrabold">@</span>
          <input
            ref={inputRef}
            value={value}
            onChange={(e) => update(e.target.value)}
            placeholder="tobi_phy🔥"
            aria-label="Handle"
            aria-describedby="handle-hint"
            aria-invalid={isError}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="done"
            className="min-w-0 flex-1 bg-transparent px-1.5 py-3 text-base font-bold text-ink placeholder:text-muted-ink/60 focus:outline-none"
          />
          <span className="text-[11px] font-bold tabular-nums text-muted-ink">{length}/{HANDLE_MAX}</span>
        </div>
        <p id="handle-hint" aria-live="polite" className={`mt-1.5 min-h-4 text-xs font-semibold ${isError ? "text-danger" : "text-muted-ink"}`}>
          {hint}
        </p>

        <div className="no-scrollbar -mx-5 mt-2 flex gap-2 overflow-x-auto px-5">
          {QUICK_EMOJIS.map((emoji) => (
            <button
              key={emoji}
              type="button"
              aria-label={`Add ${emoji}`}
              disabled={length >= HANDLE_MAX}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => update(value + emoji)}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-chip text-lg active:scale-90 disabled:opacity-40"
            >
              {emoji}
            </button>
          ))}
        </div>

        <div className="mt-3 rounded-2xl bg-paper p-3" aria-hidden="true">
          <p className="text-[11px] font-bold text-muted-ink">How you will look in chat</p>
          <div className="mt-1.5 ml-auto w-fit max-w-[85%] rounded-[18px] rounded-br-md bg-accent px-3.5 py-2 text-on-accent">
            <p className="text-[11px] font-extrabold break-all">@{value || "your_name"}</p>
            <p className="text-sm font-semibold">mitochondria!</p>
          </div>
        </div>

        <div className="sticky bottom-0 mt-3 grid grid-cols-[1fr_2fr] gap-2.5 bg-surface-raised pt-1 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <button type="button" disabled={saving} onClick={onClose} className="min-h-12 rounded-full bg-chip text-sm font-bold">
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving || Boolean(problem)}
            className="accent-transition flex min-h-12 items-center justify-center gap-2 rounded-full bg-accent text-sm font-extrabold text-on-accent disabled:opacity-45"
          >
            {saving && <HugeiconsIcon icon={Loading03Icon} size={16} className="animate-spin" />}
            {submitLabel}
          </button>
        </div>
      </motion.form>
    </motion.div>
  );
}
