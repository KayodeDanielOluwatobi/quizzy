"use client";

/**
 * Branded skeleton screen matching the Home dashboard layout while
 * authentication, profile, or initial course data is loading.
 */
export function HomeLoadingSkeleton() {
  return (
    <main
      role="status"
      aria-label="Loading Sability"
      aria-busy="true"
      className="min-h-[100dvh] bg-paper text-ink"
    >
      <div className="mx-auto w-full max-w-md px-5 pt-6 pb-28">
        {/* Top header row */}
        <div className="mb-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 shrink-0 rounded-full skeleton-shimmer" />
            <div className="space-y-2">
              <div className="h-3 w-20 rounded-full skeleton-shimmer" />
              <div className="h-4 w-30 rounded-full skeleton-shimmer" />
            </div>
          </div>

          <div className="h-10 w-16 shrink-0 rounded-full skeleton-shimmer" />
        </div>

        {/* Hero carousel card placeholder */}
        <div className="h-[196px] w-full rounded-[24px] skeleton-shimmer" />

        {/* Continue card placeholder */}
        <div className="mt-4 h-[92px] w-full rounded-[22px] skeleton-shimmer" />

        {/* Courses section header + 3 rows */}
        <div className="mt-6">
          <div className="h-3.5 w-28 rounded-full skeleton-shimmer" />
          <div className="mt-3 space-y-3">
            <div className="h-[62px] w-full rounded-[18px] skeleton-shimmer" />
            <div className="h-[62px] w-full rounded-[18px] skeleton-shimmer" />
            <div className="h-[62px] w-full rounded-[18px] skeleton-shimmer" />
          </div>
        </div>
      </div>

      {/* Floating bottom navigation pill placeholder */}
      <div
        aria-hidden="true"
        className="fixed bottom-5 left-1/2 z-30 w-[calc(100%-2.5rem)] max-w-[336px] -translate-x-1/2 rounded-full border border-[var(--glass-border)] bg-surface/75 px-4 py-2.5 backdrop-blur-md"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="h-12 w-12 rounded-full skeleton-shimmer" />
          <div className="h-12 w-12 rounded-full skeleton-shimmer" />
          <div className="h-12 w-12 rounded-full skeleton-shimmer" />
          <div className="h-12 w-12 rounded-full skeleton-shimmer" />
        </div>
      </div>
    </main>
  );
}
