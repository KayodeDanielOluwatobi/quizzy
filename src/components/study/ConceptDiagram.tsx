"use client";

import { ChemText } from "@/components/ChemText";
import type { StudyDiagramStep } from "@/types/quiz";

interface ConceptDiagramProps {
  title: string;
  steps: StudyDiagramStep[];
}

export function ConceptDiagram({ title, steps }: ConceptDiagramProps) {
  if (!steps || steps.length === 0) return null;

  return (
    <div data-squircle className="rounded-[18px] border border-hairline bg-paper p-4 space-y-3">
      <p className="text-[11px] font-bold uppercase tracking-wider text-muted-ink">
        {title}
      </p>

      <div className="space-y-2">
        {steps.map((step, idx) => (
          <div key={`${step.label}-${idx}`} className="flex items-stretch gap-3">
            <div className="flex flex-col items-center">
              <span className="accent-transition flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent text-[11px] font-extrabold text-on-accent tabular-nums">
                {idx + 1}
              </span>
              {idx < steps.length - 1 && (
                <div className="my-1 w-0.5 flex-1 rounded-full bg-hairline" />
              )}
            </div>

            <div className="min-w-0 flex-1 pb-2">
              <p className="font-display text-xs font-extrabold text-ink">
                <ChemText text={step.label} />
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-ink">
                <ChemText text={step.detail} />
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
