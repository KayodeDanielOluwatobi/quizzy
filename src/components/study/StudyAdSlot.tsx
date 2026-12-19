"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Cancel01Icon,
  CheckmarkBadge01Icon,
} from "@hugeicons/core-free-icons";
import { supabase } from "@/lib/supabase";
import { APP_NAME, buildWhatsAppAdvertiseUrl } from "@/lib/brand";
import { triggerHaptic } from "@/lib/haptics";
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

export function StudyAdSlot({
  plan,
  school,
  studyTrack,
  department,
  hapticsEnabled = true,
}: StudyAdSlotProps) {
  const [sponsors, setSponsors] = useState<StudySponsorRow[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [dismissed, setDismissed] = useState(false);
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

  if (plan === "premium" || !loaded || dismissed) {
    return null;
  }

  // Native Capacitor seam: when @capacitor-community/admob is added for the mobile app build,
  // a native AdMob banner adapter can mount here when isNative is true.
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
  const subline = activeSponsor
    ? activeSponsor.subtitle
    : school
      ? `Feature your brand to ${school} students`
      : "Reach Nigerian students where they study";
  const ctaText = activeSponsor
    ? activeSponsor.cta_label || "Open"
    : "Book spot";

  return (
    <aside
      aria-label={activeSponsor ? "Sponsored advertisement" : "Ad spot available"}
      data-ad-runtime={adRuntime}
      className="fixed bottom-0 left-0 right-0 z-30 border-t-2 border-amber-400/85 bg-[#121210]/96 text-[#F5F2EB] shadow-[0_-10px_28px_rgba(0,0,0,0.3)] backdrop-blur-md pb-[max(0.65rem,env(safe-area-inset-bottom))]"
    >
      <div className="mx-auto flex w-full max-w-md items-center gap-3 px-4 pt-2.5">
        {safeImageUrl ? (
          <div className="h-10 w-10 shrink-0 overflow-hidden rounded-[10px] border border-white/15 bg-white/10">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={safeImageUrl}
              alt={headline}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
              onError={() => activeSponsor && setFailedImageId(activeSponsor.id)}
            />
          </div>
        ) : (
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-amber-400/45 bg-amber-400/15 text-[11px] font-black tracking-wider text-amber-300">
            AD
          </div>
        )}

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <span className="rounded-[4px] bg-amber-400 px-1.5 py-[1px] text-[9px] font-black uppercase tracking-wider text-[#14130F]">
              AD
            </span>
            {activeSponsor?.verified ? (
              <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-amber-300">
                <HugeiconsIcon icon={CheckmarkBadge01Icon} size={11} />
                Verified
              </span>
            ) : (
              <span className="truncate text-[9px] font-bold uppercase tracking-wider text-white/60">
                {activeSponsor?.badge_text?.trim() || "SPONSOR SPOT"}
              </span>
            )}
          </div>
          <p className="mt-0.5 truncate text-[13px] font-extrabold leading-tight text-white">
            {headline}
          </p>
          <p className="truncate text-[11px] leading-tight text-white/75">
            {subline}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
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
              if (activeSponsor) {
                void supabase.rpc("increment_sponsor_click", {
                  p_sponsor_id: activeSponsor.id,
                });
              }
            }}
            className="whitespace-nowrap rounded-full bg-amber-400 px-3.5 py-2 text-[11px] font-black text-[#14130F] transition-transform active:scale-95"
          >
            {ctaText}
          </a>

          <button
            type="button"
            onClick={() => {
              triggerHaptic("tap", hapticsEnabled);
              setDismissed(true);
            }}
            aria-label="Hide ad banner"
            className="flex h-7 w-7 items-center justify-center rounded-full text-white/55 transition-colors hover:bg-white/10 hover:text-white"
          >
            <HugeiconsIcon icon={Cancel01Icon} size={14} />
          </button>
        </div>
      </div>
    </aside>
  );
}
