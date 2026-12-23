"use client";

import { useState } from "react";
import { motion, type PanInfo } from "framer-motion";
import { ChemText } from "@/components/ChemText";
import type { QuestionSource } from "@/types/quiz";

interface SourceDetailSheetProps {
  sources: QuestionSource[];
  sectionTitle: string;
  onClose: () => void;
  onStudyTopic: () => void;
}

const TYPE_LABELS: Record<QuestionSource["type"], string> = {
  lecture_note: "Lecture note",
  past_question: "Past question",
  textbook: "Textbook",
};

export function SourceDetailSheet({
  sources,
  sectionTitle,
  onClose,
  onStudyTopic,
}: SourceDetailSheetProps) {
  const [reported, setReported] = useState(false);

  const handleDragEnd = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    if (info.offset.y > 90 || info.velocity.y > 420) {
      onClose();
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 backdrop-blur-[2px]"
    >
      <motion.div
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
        drag="y"
        dragConstraints={{ top: 0, bottom: 420 }}
        dragElastic={{ top: 0.12, bottom: 0.6 }}
        onDragEnd={handleDragEnd}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-t-[26px] bg-paper px-5 pt-3 pb-7 text-ink shadow-2xl"
      >
        {/* Drag Handle */}
        <div className="mx-auto mb-4 h-1.5 w-11 rounded-full bg-ink/20" />

        <h2 className="font-display text-[22px] font-extrabold text-ink">
          Where this came from
        </h2>

        <div className="mt-4 max-h-[55dvh] space-y-3 overflow-y-auto pr-1 custom-scrollbar">
          {sources.map((src, idx) => (
            <div key={idx} className="space-y-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="accent-transition rounded-full bg-accent px-3 py-1 text-xs font-bold text-on-accent">
                  {TYPE_LABELS[src.type]}
                </span>
                <p className="text-[15px] font-bold text-ink">
                  {src.title}
                  {src.page ? `, p. ${src.page}` : ""}
                </p>
              </div>

              {(src.session || src.question_number) && (
                <div>
                  <p className="mb-1.5 text-xs font-semibold text-muted-ink">
                    Also appeared in
                  </p>
                  <div className="rounded-[14px] border border-hairline bg-surface px-4 py-3 text-sm font-semibold text-ink">
                    {[src.session, src.question_number]
                      .filter(Boolean)
                      .join(", ")}
                  </div>
                </div>
              )}

              {src.excerpt && (
                <div>
                  <p className="mb-1.5 text-xs font-semibold text-muted-ink">
                    From the note
                  </p>
                  <div className="rounded-[14px] bg-chip/75 px-4 py-3 text-xs leading-relaxed text-ink/90 line-clamp-3">
                    <ChemText text={src.excerpt} />
                  </div>
                </div>
              )}

              {src.url && (
                <div>
                  <a
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-surface px-3.5 py-2 text-xs font-bold text-ink transition-transform hover:border-ink/35 active:scale-95"
                  >
                    <span>Open reference note</span>
                    <span aria-hidden="true">↗</span>
                  </a>
                </div>
              )}
            </div>
          ))}
        </div>

        {reported && (
          <p className="mt-3 text-center text-xs font-semibold text-accent">
            Thanks, we logged your note about {sectionTitle}.
          </p>
        )}

        <div className="mt-5 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onStudyTopic}
            className="accent-transition rounded-full bg-accent py-3.5 text-sm font-bold text-on-accent"
          >
            Study this topic
          </button>
          <button
            type="button"
            onClick={() => setReported(true)}
            className="rounded-full border border-ink/25 bg-surface py-3.5 text-sm font-bold text-ink"
          >
            {reported ? "Reported" : "Report"}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
