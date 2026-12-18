"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowRight01Icon,
  CheckmarkBadge01Icon,
  SparklesIcon,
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
      return Boolean(target) && (userSchool === target || userSchool.includes(target));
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
        // Fall back silently to the house invite card on network errors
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
  // a native AdMob banner/native ad adapter can mount here when isNative is true.
  const adRuntime = isNative ? "capacitor" : "web";

  if (activeSponsor) {
    const safeCtaUrl = toSafeHttpUrl(activeSponsor.cta_url);
    if (!safeCtaUrl) return null;

    const safeImageUrl =
      failedImageId === activeSponsor.id
        ? null
        : toSafeHttpUrl(activeSponsor.image_url);
    const badgeLabel = activeSponsor.badge_text?.trim();

    return (
      <section aria-label="Sponsored partner" data-ad-runtime={adRuntime}>
        <div className="rounded-[22px] border border-hairline bg-surface-raised p-4.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-full bg-chip px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-muted-ink">
              SPONSORED
            </span>
            {badgeLabel && badgeLabel.toLowerCase() !== "sponsored" && (
              <span className="rounded-full bg-accent-tint px-2.5 py-0.5 text-[10px] font-bold text-ink">
                {badgeLabel}
              </span>
            )}
            {activeSponsor.verified && (
              <span className="inline-flex items-center gap-1 rounded-full bg-chip px-2 py-0.5 text-[10px] font-bold text-ink">
                <HugeiconsIcon
                  icon={CheckmarkBadge01Icon}
                  size={12}
                  className="text-accent"
                />
                Verified
              </span>
            )}
          </div>

          <div className="mt-3 flex items-start gap-3">
            {safeImageUrl && (
              <div className="h-12 w-12 shrink-0 overflow-hidden rounded-[14px] border border-hairline bg-paper">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={safeImageUrl}
                  alt={activeSponsor.title}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                  onError={() => setFailedImageId(activeSponsor.id)}
                />
              </div>
            )}

            <div className="min-w-0 flex-1">
              <h3 className="font-display text-[15px] font-extrabold leading-snug text-ink">
                {activeSponsor.title}
              </h3>
              <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-ink">
                {activeSponsor.subtitle}
              </p>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between gap-3">
            <a
              href={safeCtaUrl}
              target="_blank"
              rel="noopener noreferrer sponsored"
              onClick={() => {
                triggerHaptic("tap", hapticsEnabled);
                void supabase.rpc("increment_sponsor_click", {
                  p_sponsor_id: activeSponsor.id,
                });
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-xs font-extrabold text-paper transition-transform active:scale-95"
            >
              <span>{activeSponsor.cta_label || "Learn more"}</span>
              <HugeiconsIcon icon={ArrowRight01Icon} size={14} />
            </a>

            <a
              href={advertiseUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => triggerHaptic("tap", hapticsEnabled)}
              className="text-[11px] font-semibold text-muted-ink underline-offset-2 hover:text-ink hover:underline"
            >
              Advertise here
            </a>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section aria-label="Campus partners" data-ad-runtime={adRuntime}>
      <div className="rounded-[22px] border border-hairline bg-surface-raised p-4.5">
        <div className="flex items-center gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-full bg-accent-tint px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-ink">
            <HugeiconsIcon icon={SparklesIcon} size={11} className="text-accent" />
            CAMPUS PARTNERS
          </span>
        </div>

        <h3 className="mt-2.5 font-display text-[15px] font-extrabold leading-snug text-ink">
          Reach students right where they study
        </h3>
        <p className="mt-1 text-xs leading-relaxed text-muted-ink">
          {school
            ? `Run a campus business, tutorial, or brand for ${school} students? Feature your offer on ${APP_NAME}.`
            : `Run a campus business, tutorial, or brand? Feature your verified offer to students studying on ${APP_NAME}.`}
        </p>

        <div className="mt-4">
          <a
            href={advertiseUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => triggerHaptic("tap", hapticsEnabled)}
            className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-xs font-extrabold text-paper transition-transform active:scale-95"
          >
            <span>Advertise on {APP_NAME}</span>
            <HugeiconsIcon icon={ArrowRight01Icon} size={14} />
          </a>
        </div>
      </div>
    </section>
  );
}
