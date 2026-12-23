"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion } from "framer-motion";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  CameraAdd01Icon,
  Cancel01Icon,
  Flag02Icon,
  Loading03Icon,
  Tick02Icon,
} from "@hugeicons/core-free-icons";
import { supabase } from "@/lib/supabase";
import { triggerHaptic } from "@/lib/haptics";

interface ReportIssueSheetProps {
  userId: string;
  userEmail: string | null;
  pageContext: string;
  hapticsEnabled: boolean;
  onClose: () => void;
  onSubmitted: () => void;
}

interface AttachedImage {
  id: string;
  file: File;
  previewUrl: string;
}

interface RecentReportRow {
  id: string;
  category: string;
  message: string;
  status: string;
  created_at: string;
}

interface SubmittedReceipt {
  refCode: string;
  attachmentCount: number;
}

const CATEGORIES = [
  "Wrong answer / typo",
  "App bug",
  "Missing course",
  "Suggestion",
] as const;

const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);
const MAX_IMAGES = 3;
const MAX_FILE_BYTES = 5 * 1024 * 1024;

function formatReportStatus(rawStatus: string): {
  label: string;
  className: string;
} {
  const norm = rawStatus.toLowerCase();
  if (norm === "resolved" || norm === "closed" || norm === "fixed") {
    return {
      label: "Fixed",
      className: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
    };
  }
  if (norm === "in_progress" || norm === "reviewing") {
    return {
      label: "Reviewing",
      className: "bg-accent-tint text-ink",
    };
  }
  return {
    label: "Received",
    className: "bg-chip text-muted-ink",
  };
}

export function ReportIssueSheet({
  userId,
  userEmail,
  pageContext,
  hapticsEnabled,
  onClose,
  onSubmitted,
}: ReportIssueSheetProps) {
  const [category, setCategory] = useState<string>(CATEGORIES[0]);
  const [message, setMessage] = useState("");
  const [attachments, setAttachments] = useState<AttachedImage[]>([]);
  const [recentReports, setRecentReports] = useState<RecentReportRow[]>([]);
  const [submittedReceipt, setSubmittedReceipt] =
    useState<SubmittedReceipt | null>(null);
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const previewUrlsRef = useRef<string[]>([]);

  useEffect(() => {
    let active = true;
    async function loadRecent() {
      try {
        const { data } = await supabase
          .from("issue_reports")
          .select("id, category, message, status, created_at")
          .eq("user_id", userId)
          .order("created_at", { ascending: false })
          .limit(2);
        if (active && Array.isArray(data)) {
          setRecentReports(data as RecentReportRow[]);
        }
      } catch {
        // Non-critical recent reports lookup
      }
    }
    void loadRecent();
    return () => {
      active = false;
    };
  }, [userId]);

  useEffect(() => {
    const urls = previewUrlsRef.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  if (typeof document === "undefined") return null;

  const trimmed = message.trim();
  const canSubmit = trimmed.length >= 6 && !sending;

  const handleFilesSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files || []);
    e.target.value = "";
    if (picked.length === 0) return;

    setErrorMsg(null);
    const remainingSlots = MAX_IMAGES - attachments.length;
    if (remainingSlots <= 0) {
      setErrorMsg(`You can attach up to ${MAX_IMAGES} screenshots.`);
      return;
    }

    const added: AttachedImage[] = [];
    for (const file of picked.slice(0, remainingSlots)) {
      if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
        setErrorMsg("Please attach JPG, PNG, WebP, or GIF images only.");
        continue;
      }
      if (file.size > MAX_FILE_BYTES) {
        setErrorMsg("Each screenshot must be under 5 MB.");
        continue;
      }
      const previewUrl = URL.createObjectURL(file);
      previewUrlsRef.current.push(previewUrl);
      added.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        file,
        previewUrl,
      });
    }

    if (picked.length > remainingSlots) {
      setErrorMsg(`Only up to ${MAX_IMAGES} screenshots can be attached.`);
    }

    if (added.length > 0) {
      triggerHaptic("tap", hapticsEnabled);
      setAttachments((prev) => [...prev, ...added]);
    }
  };

  const removeAttachment = (id: string) => {
    triggerHaptic("tap", hapticsEnabled);
    setAttachments((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target) {
        URL.revokeObjectURL(target.previewUrl);
        previewUrlsRef.current = previewUrlsRef.current.filter(
          (u) => u !== target.previewUrl
        );
      }
      return prev.filter((item) => item.id !== id);
    });
  };

  const handleSubmit = async () => {
    if (!canSubmit) return;
    triggerHaptic("tap", hapticsEnabled);
    setSending(true);
    setErrorMsg(null);

    try {
      const uploadedUrls: string[] = [];
      for (let idx = 0; idx < attachments.length; idx++) {
        const item = attachments[idx];
        const ext =
          item.file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") ||
          "png";
        const path = `${userId}/${Date.now()}-${idx}.${ext}`;

        const { error: uploadError } = await supabase.storage
          .from("issue-attachments")
          .upload(path, item.file, {
            contentType: item.file.type,
            upsert: false,
          });

        if (uploadError) {
          setErrorMsg("Could not upload screenshot. Please try again.");
          setSending(false);
          return;
        }

        const { data: pub } = supabase.storage
          .from("issue-attachments")
          .getPublicUrl(path);
        if (pub?.publicUrl) {
          uploadedUrls.push(pub.publicUrl);
        }
      }

      const { data: inserted, error } = await supabase
        .from("issue_reports")
        .insert({
          user_id: userId,
          user_email: userEmail,
          category,
          message: trimmed.slice(0, 800),
          page_context: pageContext,
          attachment_urls: uploadedUrls,
        })
        .select("id")
        .single();

      if (error) {
        setErrorMsg("Could not send report right now. Please try again.");
        setSending(false);
        return;
      }

      triggerHaptic("correct", hapticsEnabled);
      setSending(false);
      setSubmittedReceipt({
        refCode:
          (inserted?.id as string | undefined)?.slice(0, 6).toUpperCase() ||
          "RECEIVED",
        attachmentCount: uploadedUrls.length,
      });
    } catch {
      setErrorMsg("Network error while sending report.");
      setSending(false);
    }
  };

  return createPortal(
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={
        sending
          ? undefined
          : submittedReceipt
            ? onSubmitted
            : onClose
      }
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
    >
      <motion.div
        initial={{ y: 20, opacity: 0, scale: 0.97 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        exit={{ y: 16, opacity: 0, scale: 0.97 }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="report-issue-title"
        data-squircle className="w-full max-w-sm overflow-hidden rounded-[26px] border border-hairline bg-surface-raised text-ink shadow-xl"
      >
        <div className="custom-scrollbar max-h-[88dvh] overflow-y-auto p-5">
        {submittedReceipt ? (
          <div className="py-2 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-accent text-on-accent shadow-xs">
              <HugeiconsIcon icon={Tick02Icon} size={22} />
            </div>

            <h2
              id="report-issue-title"
              className="mt-4 font-display text-xl font-extrabold text-ink"
            >
              We see you. Report received!
            </h2>

            {submittedReceipt.attachmentCount > 0 && (
              <div className="mt-2.5 inline-flex items-center justify-center rounded-full bg-accent-tint px-3 py-1 text-[11px] font-extrabold text-ink">
                {submittedReceipt.attachmentCount}{" "}
                {submittedReceipt.attachmentCount === 1
                  ? "screenshot attached"
                  : "screenshots attached"}
              </div>
            )}

            <p className="mt-3 text-xs leading-relaxed text-muted-ink">
              The Sability team reviews every report and uses your feedback to keep
              improving the app for every student.
            </p>

            <p className="mt-2.5 text-[10px] font-medium tracking-wide text-muted-ink/60">
              Ref {submittedReceipt.refCode}
            </p>

            <button
              type="button"
              onClick={() => {
                triggerHaptic("tap", hapticsEnabled);
                onSubmitted();
              }}
              className="accent-transition mt-5 w-full rounded-full bg-accent py-3.5 text-sm font-extrabold text-on-accent shadow-xs"
            >
              Done
            </button>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-accent-tint text-accent">
                  <HugeiconsIcon icon={Flag02Icon} size={17} />
                </span>
                <div>
                  <h2
                    id="report-issue-title"
                    className="font-display text-lg font-extrabold text-ink"
                  >
                    Report an issue
                  </h2>
                  <p className="text-[11px] text-muted-ink">
                    Flag bugs, wrong questions, or ideas
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={sending}
                onClick={onClose}
                aria-label="Close"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-chip text-ink"
              >
                <HugeiconsIcon icon={Cancel01Icon} size={16} />
              </button>
            </div>

            {/* Team review assurance banner */}
            <div className="mt-3.5 rounded-[14px] border border-accent/20 bg-accent-tint/50 px-3.5 py-2.5 text-[11px] font-semibold leading-snug text-ink">
              Every report is reviewed by the Sability team. Attach a screenshot
              if it helps explain the issue.
            </div>

            <div className="mt-3.5 flex flex-wrap gap-1.5">
              {CATEGORIES.map((cat) => {
                const active = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      triggerHaptic("tap", hapticsEnabled);
                      setCategory(cat);
                    }}
                    className={`rounded-full px-3 py-1.5 text-[11px] font-bold transition-colors ${
                      active
                        ? "bg-ink text-paper"
                        : "bg-chip text-ink hover:bg-ink/10"
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>

            <div className="mt-3.5">
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                maxLength={800}
                rows={4}
                placeholder="Tell us what happened (e.g. course code, question topic, or screen)..."
                className="w-full resize-none rounded-[14px] border border-hairline bg-paper px-3.5 py-3 text-xs font-medium leading-relaxed text-ink placeholder:text-muted-ink focus:border-ink focus:outline-none"
              />
              <p className="mt-1 text-right text-[10px] tabular-nums text-muted-ink">
                {trimmed.length}/800
              </p>
            </div>

            {/* Screenshot attachments */}
            <div className="mt-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                multiple
                onChange={handleFilesSelected}
                className="hidden"
              />
              <div className="flex flex-wrap items-center gap-2">
                {attachments.map((item) => (
                  <div
                    key={item.id}
                    className="relative h-16 w-16 shrink-0 overflow-hidden rounded-[12px] border border-hairline bg-paper"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.previewUrl}
                      alt={item.file.name}
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      disabled={sending}
                      onClick={() => removeAttachment(item.id)}
                      aria-label={`Remove ${item.file.name}`}
                      className="absolute top-1 right-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/75 text-white"
                    >
                      <HugeiconsIcon icon={Cancel01Icon} size={11} />
                    </button>
                  </div>
                ))}

                {attachments.length < MAX_IMAGES && (
                  <button
                    type="button"
                    disabled={sending}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex h-16 items-center gap-1.5 rounded-[12px] border border-dashed border-hairline bg-paper px-3 text-xs font-bold text-ink transition-colors hover:border-ink/35 active:scale-[0.98]"
                  >
                    <HugeiconsIcon
                      icon={CameraAdd01Icon}
                      size={16}
                      className="text-accent"
                    />
                    <span>
                      {attachments.length === 0
                        ? "Add screenshot"
                        : "Add more"}
                    </span>
                  </button>
                )}
              </div>
              <p className="mt-1 text-[10px] text-muted-ink">
                Optional · up to {MAX_IMAGES} images (max 5 MB each)
              </p>
            </div>

            {errorMsg && (
              <p className="mt-2.5 rounded-[12px] bg-danger-tint px-3 py-2 text-xs font-semibold text-danger">
                {errorMsg}
              </p>
            )}

            <button
              type="button"
              disabled={!canSubmit}
              onClick={handleSubmit}
              className="accent-transition mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-accent py-3.5 text-sm font-extrabold text-on-accent shadow-xs transition-opacity disabled:opacity-45"
            >
              {sending && (
                <HugeiconsIcon
                  icon={Loading03Icon}
                  size={16}
                  className="animate-spin"
                />
              )}
              <span>
                {sending
                  ? attachments.length > 0
                    ? "Uploading & sending..."
                    : "Sending report..."
                  : "Send report"}
              </span>
            </button>

            {recentReports.length > 0 && (
              <div className="mt-4 border-t border-hairline pt-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-muted-ink">
                  Your recent reports
                </p>
                <div className="mt-2 space-y-1.5">
                  {recentReports.map((rep) => {
                    const badge = formatReportStatus(rep.status);
                    return (
                      <div
                        key={rep.id}
                        className="flex items-center justify-between gap-2 rounded-[12px] bg-paper px-3 py-2"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[11px] font-bold text-ink">
                            {rep.category}
                          </p>
                          <p className="truncate text-[10px] text-muted-ink">
                            {rep.message}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}
        </div>
      </motion.div>
    </motion.div>,
    document.body
  );
}
