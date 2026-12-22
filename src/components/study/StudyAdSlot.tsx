"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowRight01Icon,
  Cancel01Icon,
  CheckmarkBadge01Icon,
} from "@hugeicons/core-free-icons";
import { supabase } from "@/lib/supabase";
import { APP_NAME, buildWhatsAppAdvertiseUrl } from "@/lib/brand";
import { triggerHaptic } from "@/lib/haptics";
import { track } from "@/lib/telemetry";
import { abbreviateSchoolName } from "@/lib/universities";
import type { UserProfile } from "@/types/quiz";

interface StudySponsorRow {
  id: string;
  title: string;
  subtitle: string;
  cta_label: string;
  cta_url: string;
  badge_text: string;
  image_url: string | null;
  target_schools: string[];
  target_tracks: string[];
  target_departments: string[];
  verified: boolean;
  priority: number;
}

interface StudyAdSlotProps {
  plan?: UserProfile["plan"] | null;
  school?: string | null;
  studyTrack?: UserProfile["study_track"] | null;
  department?: string | null;
  hapticsEnabled?: boolean;
  resolvedTheme?: "light" | "dark";
}

const emptySubscribe = () => () => {};

function getIsNativeCapacitor(): boolean {
  if (typeof window === "undefined") return false;
  return (
    (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } })
      .Capacitor?.isNativePlatform?.() === true
  );
}

function toSafeHttpUrl(rawUrl?: string | null): string | null {
  if (!rawUrl) return null;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

function matchesSponsorTargeting(
  sponsor: StudySponsorRow,
  school?: string | null,
  studyTrack?: UserProfile["study_track"] | null,
  department?: string | null
): boolean {
  const userSchool = (school || "").trim().toLowerCase();
  const userTrack = (studyTrack || "university").trim().toLowerCase();
  const userDept = (department || "").trim().toLowerCase();

  if (sponsor.target_schools.length > 0) {
    if (!userSchool) return false;
    const matchedSchool = sponsor.target_schools.some((entry) => {
      const target = entry.trim().toLowerCase();
      return (
        Boolean(target) && (userSchool === target || userSchool.includes(target))
      );
    });
    if (!matchedSchool) return false;
  }

  if (sponsor.target_tracks.length > 0) {
    const matchedTrack = sponsor.target_tracks.some(
      (entry) => entry.trim().toLowerCase() === userTrack
    );
    if (!matchedTrack) return false;
  }

  if (sponsor.target_departments.length > 0) {
    if (!userDept) return false;
    const matchedDept = sponsor.target_departments.some(
      (entry) => entry.trim().toLowerCase() === userDept
    );
    if (!matchedDept) return false;
  }

  return true;
}

function MarqueeLine({
  text,
  className,
}: {
  text: string;
  className: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLSpanElement>(null);
  const [overflowing, setOverflowing] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    const measure = measureRef.current;
    if (!container || !measure) return;

    let rafId = 0;
    const checkOverflow = () => {
      const next = measure.scrollWidth > container.clientWidth + 2;
      setOverflowing((prev) => (prev === next ? prev : next));
    };

    const scheduleCheck = () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(checkOverflow);
    };

    scheduleCheck();
    const ro = new ResizeObserver(scheduleCheck);
    ro.observe(container);
    ro.observe(measure);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [text]);

  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden ${
        overflowing
          ? "[mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]"
          : ""
      }`}
    >
      <span
        ref={measureRef}
        aria-hidden="true"
        className={`pointer-events-none invisible absolute whitespace-nowrap ${className}`}
      >
        {text}
      </span>
      {overflowing ? (
        <div className="animate-sability-marquee flex w-max items-center whitespace-nowrap">
          <span className={`pr-8 ${className}`}>{text}</span>
          <span aria-hidden="true" className={`pr-8 ${className}`}>
            {text}
          </span>
        </div>
      ) : (
        <p className={`truncate ${className}`}>{text}</p>
      )}
    </div>
  );
}

export function StudyAdSlot({
  plan,
  school,
  studyTrack,
  department,
  hapticsEnabled = true,
}: StudyAdSlotProps) {
  const [sponsors, setSponsors] = useState<StudySponsorRow[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [failedImageId, setFailedImageId] = useState<string | null>(null);

  const isNative = useSyncExternalStore(
    emptySubscribe,
    getIsNativeCapacitor,
    () => false
  );

  useEffect(() => {
    if (plan === "premium") return;
    let active = true;

    async function loadSponsors() {
      try {
        const { data, error } = await supabase
          .from("study_sponsors")
          .select(
            "id, title, subtitle, cta_label, cta_url, badge_text, image_url, target_schools, target_tracks, target_departments, verified, priority"
          )
          .order("priority", { ascending: false })
          .order("created_at", { ascending: false })
          .limit(20);

        if (!active) return;
        if (!error && Array.isArray(data)) {
          setSponsors(data as StudySponsorRow[]);
        }
      } catch {
        // Fall back silently to the house sponsor spot on network errors
      } finally {
        if (active) setLoaded(true);
      }
    }

    void loadSponsors();
    return () => {
      active = false;
    };
  }, [plan]);

  const activeSponsor = useMemo(() => {
    for (const row of sponsors) {
      if (!toSafeHttpUrl(row.cta_url)) continue;
      if (matchesSponsorTargeting(row, school, studyTrack, department)) {
        return row;
      }
    }
    return null;
  }, [sponsors, school, studyTrack, department]);

  const advertiseUrl = useMemo(
    () => buildWhatsAppAdvertiseUrl({ school, studyTrack }),
    [school, studyTrack]
  );

  if (plan === "premium" || !loaded) {
    return null;
  }

  // Native Capacitor seam: when @capacitor-community/admob is added for the mobile app build,
  // a native AdMob anchor banner adapter can mount here when isNative is true.
  const adRuntime = isNative ? "capacitor" : "web";

  const safeCtaUrl = activeSponsor
    ? toSafeHttpUrl(activeSponsor.cta_url)
    : advertiseUrl;
  if (!safeCtaUrl) return null;

  const safeImageUrl =
    activeSponsor && failedImageId !== activeSponsor.id
      ? toSafeHttpUrl(activeSponsor.image_url)
      : null;

  const headline = activeSponsor
    ? activeSponsor.title
    : `Advertise on ${APP_NAME}`;
  const schoolLabel = abbreviateSchoolName(school);
  const subline = activeSponsor
    ? activeSponsor.subtitle
    : school
      ? `Feature your brand to ${schoolLabel} students`
      : "Reach Nigerian students where they study";
  const ctaText = activeSponsor
    ? activeSponsor.cta_label || "Open"
    : "Book spot";

  // Theme-inverted ad surface colors are driven purely by CSS variables under html[data-theme]
  const barSurfaceClass =
    "border-t border-[var(--ad-border)] bg-[var(--ad-bg)] text-[var(--ad-ink)] shadow-[var(--ad-shadow)]";
  const tabClass =
    "border-[var(--ad-border)] bg-[var(--ad-bg)] text-[var(--ad-muted)] hover:text-[var(--ad-ink)]";
  const titleClass = "text-[var(--ad-ink)]";
  const sublineClass = "text-[var(--ad-subline)]";
  const labelMutedClass = "text-[var(--ad-muted)]";
  const verifiedClass = "text-[var(--ad-verified)]";
  const stubClass =
    "border-t border-[var(--ad-border)] bg-[var(--ad-stub-bg)] text-[var(--ad-ink)] backdrop-blur-md";
  const stubTextClass = "text-[var(--ad-subline)]";
  const thumbFrameClass =
    "border-[var(--ad-thumb-border)] bg-[var(--ad-thumb-bg)]";
  const adBoxClass =
    "border-[var(--ad-badge-border)] bg-[var(--ad-badge-bg)] text-[var(--ad-badge-ink)]";

  return (
    <AnimatePresence mode="wait" initial={false}>
      {minimized ? (
        <motion.aside
          key="ad-minimized"
          aria-label="Minimized advertisement"
          data-ad-runtime={adRuntime}
          initial={{ y: 56, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 56, opacity: 0 }}
          transition={{ type: "spring", stiffness: 360, damping: 30 }}
          className={`fixed bottom-0 left-0 right-0 z-30 pb-[env(safe-area-inset-bottom)] ${stubClass}`}
        >
          <button
            type="button"
            onClick={() => {
              triggerHaptic("tap", hapticsEnabled);
              setMinimized(false);
            }}
            className="mx-auto flex h-7 w-full max-w-md items-center justify-between px-4 text-left"
          >
            <span className="flex items-center gap-2">
              <span className="rounded-[3px] bg-[#FBBC04] px-1.5 py-[1px] text-[9px] font-black uppercase tracking-wider text-[#111111]">
                Ad
              </span>
              <span className={`truncate text-[10px] font-semibold ${stubTextClass}`}>
                Sponsored · Tap to expand
              </span>
            </span>
            <HugeiconsIcon
              icon={ArrowRight01Icon}
              size={12}
              className={`-rotate-90 ${stubTextClass}`}
            />
          </button>
        </motion.aside>
      ) : (
        <motion.aside
          key="ad-expanded"
          aria-label={
            activeSponsor ? "Sponsored advertisement" : "Ad spot available"
          }
          data-ad-runtime={adRuntime}
          initial={{ y: 56, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 56, opacity: 0 }}
          transition={{ type: "spring", stiffness: 360, damping: 30 }}
          className={`fixed bottom-0 left-0 right-0 z-30 pb-[max(0.6rem,env(safe-area-inset-bottom))] ${barSurfaceClass}`}
        >
          <div className="relative mx-auto w-full max-w-md px-3.5 pt-2.5">
            <button
              type="button"
              onClick={() => {
                triggerHaptic("tap", hapticsEnabled);
                setMinimized(true);
              }}
              aria-label="Minimize ad"
              className={`absolute -top-5 right-3 flex h-5 items-center gap-1 rounded-t-[6px] border border-b-0 px-1.5 text-[9px] font-bold transition-colors ${tabClass}`}
            >
              <HugeiconsIcon icon={Cancel01Icon} size={10} />
            </button>

            <div className="flex items-center gap-3">
              {safeImageUrl ? (
                <div
                  className={`h-11 w-11 shrink-0 overflow-hidden rounded-[8px] border ${thumbFrameClass}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={safeImageUrl}
                    alt={headline}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                    onError={() =>
                      activeSponsor && setFailedImageId(activeSponsor.id)
                    }
                  />
                </div>
              ) : (
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[8px] border text-[11px] font-black tracking-wider ${adBoxClass}`}
                >
                  Ad
                </div>
              )}

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="rounded-[3px] bg-[#FBBC04] px-1.5 py-[1px] text-[9px] font-black uppercase tracking-wider text-[#111111]">
                    Ad
                  </span>
                  {activeSponsor?.verified ? (
                    <span
                      className={`inline-flex items-center gap-0.5 text-[10px] font-bold ${verifiedClass}`}
                    >
                      <HugeiconsIcon icon={CheckmarkBadge01Icon} size={11} />
                      Verified
                    </span>
                  ) : (
                    <span
                      className={`truncate text-[9px] font-semibold uppercase tracking-wider ${labelMutedClass}`}
                    >
                      {activeSponsor?.badge_text?.trim() || "Sponsored"}
                    </span>
                  )}
                </div>
                <p
                  className={`mt-0.5 truncate text-[13px] font-extrabold leading-tight ${titleClass}`}
                >
                  {headline}
                </p>
                <MarqueeLine
                  text={subline}
                  className={`text-[11px] leading-tight ${sublineClass}`}
                />
              </div>

              <a
                href={safeCtaUrl}
                target="_blank"
                rel={
                  activeSponsor
                    ? "noopener noreferrer sponsored"
                    : "noopener noreferrer"
                }
                onClick={() => {
                  triggerHaptic("tap", hapticsEnabled);
                  track("ad_clicked", {
                    sponsor_type: activeSponsor ? "direct" : "house",
                    sponsor_id: activeSponsor?.id ?? null,
                  });
                  if (activeSponsor) {
                    void supabase.rpc("increment_sponsor_click", {
                      p_sponsor_id: activeSponsor.id,
                    });
                  }
                }}
                className="shrink-0 whitespace-nowrap rounded-[8px] bg-[#1A73E8] px-3 py-2 text-[11px] font-extrabold text-white transition-transform active:scale-95"
              >
                {ctaText}
              </a>
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
