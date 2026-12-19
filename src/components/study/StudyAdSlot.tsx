"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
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

export function StudyAdSlot({
  plan,
  school,
  studyTrack,
  department,
  hapticsEnabled = true,
  resolvedTheme = "light",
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
  const subline = activeSponsor
    ? activeSponsor.subtitle
    : school
      ? `Feature your brand to ${school} students`
      : "Reach Nigerian students where they study";
  const ctaText = activeSponsor
    ? activeSponsor.cta_label || "Open"
    : "Book spot";

  // Invert contrast relative to the app theme so the ad slot stands out clearly
  const isLightAd = resolvedTheme === "dark";

  const barSurfaceClass = isLightAd
    ? "border-t border-black/12 bg-[#FFFFFF] text-[#111318] shadow-[0_-10px_28px_rgba(0,0,0,0.45)]"
    : "border-t border-white/15 bg-[#101318] text-white shadow-[0_-8px_24px_rgba(0,0,0,0.35)]";
  const tabClass = isLightAd
    ? "border-black/12 bg-[#FFFFFF] text-black/60 hover:text-black"
    : "border-white/15 bg-[#101318] text-white/65 hover:text-white";
  const titleClass = isLightAd ? "text-[#111318]" : "text-white";
  const sublineClass = isLightAd ? "text-black/65" : "text-white/70";
  const labelMutedClass = isLightAd ? "text-black/60" : "text-white/60";
  const verifiedClass = isLightAd ? "text-[#1A73E8]" : "text-[#8AB4F8]";
  const stubClass = isLightAd
    ? "border-t border-black/12 bg-[#FFFFFF]/96 text-[#111318] backdrop-blur-md"
    : "border-t border-white/15 bg-[#101318]/94 text-white backdrop-blur-md";
  const stubTextClass = isLightAd ? "text-black/70" : "text-white/75";
  const thumbFrameClass = isLightAd
    ? "border-black/10 bg-black/5"
    : "border-white/15 bg-white/10";
  const adBoxClass = isLightAd
    ? "border-[#FBBC04]/60 bg-[#FBBC04]/20 text-[#7A5200]"
    : "border-[#FBBC04]/45 bg-[#FBBC04]/15 text-[#FBBC04]";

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
                <p className={`truncate text-[11px] leading-tight ${sublineClass}`}>
                  {subline}
                </p>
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
