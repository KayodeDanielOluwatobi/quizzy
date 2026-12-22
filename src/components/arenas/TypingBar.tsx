"use client";

export function TypingBar({ handles }: { handles: string[] }) {
  const count = handles.length;
  const aggressive = count >= 3;
  const label =
    count === 0 ? "" :
    count === 1 ? `${handles[0]} is typing` :
    count === 2 ? `${handles[0]} and ${handles[1]} are typing` :
    `${count} people are typing aggressively`;

  // The live region stays mounted so screen readers catch the first update.
  return (
    <div role="status" aria-live="polite" className={count ? "mb-2 flex items-center gap-2 px-1" : "sr-only"}>
      {count > 0 && (
        <>
          <span aria-hidden="true" className={`inline-flex h-7 items-center gap-1 rounded-full px-2.5 ${aggressive ? "bg-accent" : "bg-chip"}`}>
            {(aggressive ? [0, 90, 180] : [0, 140, 280]).map((delay) => (
              <span
                key={delay}
                style={{ animationDelay: `${delay}ms` }}
                className={`h-1.5 w-1.5 rounded-full ${aggressive ? "sability-typing-dot-aggressive bg-on-accent" : "sability-typing-dot bg-muted-ink"}`}
              />
            ))}
          </span>
          <span className={`truncate text-xs ${aggressive ? "arena-accent-ink font-extrabold" : "font-semibold text-muted-ink"}`}>{label}</span>
        </>
      )}
    </div>
  );
}
