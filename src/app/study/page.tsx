"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowLeft01Icon,
  ArrowRight01Icon,
  BookOpen01Icon,
  Cancel01Icon,
  Idea01Icon,
  Loading03Icon,
  Moon02Icon,
  SparklesIcon,
  Sun03Icon,
} from "@hugeicons/core-free-icons";
import { useAuth } from "@/components/AuthProvider";
import { ChemText } from "@/components/ChemText";
import { RichLinkPreview } from "@/components/study/RichLinkPreview";
import { YouTubeMarquee } from "@/components/study/YouTubeMarquee";
import { ConceptDiagram } from "@/components/study/ConceptDiagram";
import { StudyAdSlot } from "@/components/study/StudyAdSlot";
import { triggerHaptic } from "@/lib/haptics";
import type {
  QuestionSource,
  StudyOverviewResponse,
} from "@/types/quiz";

interface StoredStudyContext {
  courseCode: string;
  courseTitle: string;
  sectionTitle: string;
  question: string;
  correctAnswer: string | string[];
  options: string[];
  baseExplanation?: string;
  sources?: QuestionSource[];
}

function renderFormattedText(
  raw: string,
  strongClassName = "font-bold text-ink"
) {
  const parts = raw.split(/(\*\*[^*]+\*\*|\*[^*\s][^*]*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className={strongClassName}>
          <ChemText text={part.slice(2, -2)} />
        </strong>
      );
    }
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return (
        <em key={idx} className="italic">
          <ChemText text={part.slice(1, -1)} />
        </em>
      );
    }
    return <ChemText key={idx} text={part} />;
  });
}

function readStoredStudyContext(
  courseParam: string,
  sectionParam: string
): StoredStudyContext | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem("quizzy_study_ctx");
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredStudyContext>;
    if (!parsed.question) return null;
    if (
      courseParam &&
      parsed.courseCode &&
      parsed.courseCode !== courseParam
    ) {
      return null;
    }
    if (
      sectionParam &&
      parsed.sectionTitle &&
      parsed.sectionTitle !== sectionParam
    ) {
      return null;
    }
    return parsed as StoredStudyContext;
  } catch {
    return null;
  }
}

function StudyTopicContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    user,
    session,
    profile,
    loading: authLoading,
    resolvedTheme,
    applyThemePreview,
    updateProfile,
  } = useAuth();

  const courseParam = searchParams.get("course") || "BCH 301";
  const sectionParam = searchParams.get("section") || "";

  const [studyCtx] = useState<StoredStudyContext | null>(() =>
    readStoredStudyContext(courseParam, sectionParam)
  );
  const [data, setData] = useState<StudyOverviewResponse | null>(null);
  const [loadingOverview, setLoadingOverview] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const [zoomed, setZoomed] = useState(false);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const overview = data?.overview || null;
  const studyImages =
    overview?.wikimediaImages && overview.wikimediaImages.length > 0
      ? overview.wikimediaImages
      : overview?.wikimediaImage
        ? [overview.wikimediaImage]
        : [];
  const viewerImage =
    viewerIndex !== null ? studyImages[viewerIndex] ?? null : null;
  const safeViewerSourceUrl = (() => {
    const raw = viewerImage?.pageUrl;
    if (!raw) return null;
    try {
      const parsed = new URL(raw);
      return parsed.protocol === "http:" || parsed.protocol === "https:"
        ? parsed.toString()
        : null;
    } catch {
      return null;
    }
  })();

  useEffect(() => {
    if (viewerIndex === null || studyImages.length === 0) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setViewerIndex(null);
        setZoomed(false);
      } else if (e.key === "ArrowLeft" && studyImages.length > 1) {
        setZoomed(false);
        setViewerIndex((prev) =>
          prev === null
            ? 0
            : (prev - 1 + studyImages.length) % studyImages.length
        );
      } else if (e.key === "ArrowRight" && studyImages.length > 1) {
        setZoomed(false);
        setViewerIndex((prev) =>
          prev === null ? 0 : (prev + 1) % studyImages.length
        );
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [viewerIndex, studyImages.length]);

  const courseCode = studyCtx?.courseCode || courseParam;
  const courseTitle = studyCtx?.courseTitle || courseCode;
  const sectionTitle = studyCtx?.sectionTitle || sectionParam || "Core Topic";
  const questionText =
    studyCtx?.question || `Core concepts in ${courseCode}: ${sectionTitle}`;
  const sources = studyCtx?.sources || [];

  const hapticsOn = profile?.haptics_enabled ?? true;
  const accessToken = session?.access_token ?? null;
  const userId = user?.id ?? null;

  useEffect(() => {
    if (!authLoading && !userId) {
      router.replace("/");
    }
  }, [authLoading, userId, router]);

  useEffect(() => {
    if (!accessToken || !userId) return;
    let active = true;

    async function loadStudyData() {
      setLoadingOverview(true);
      setErrorMsg(null);
      try {
        const res = await fetch("/api/study/overview", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({
            courseCode,
            courseTitle,
            sectionTitle,
            question: questionText,
            correctAnswer: studyCtx?.correctAnswer || "",
            options: studyCtx?.options || [],
            baseExplanation: studyCtx?.baseExplanation || "",
          }),
        });

        if (!active) return;

        if (!res.ok) {
          setErrorMsg("Could not load the study overview right now.");
          setLoadingOverview(false);
          return;
        }

        const payload = (await res.json()) as StudyOverviewResponse;
        if (!active) return;
        setData(payload);
      } catch {
        if (active) setErrorMsg("Network error loading study guide.");
      } finally {
        if (active) setLoadingOverview(false);
      }
    }

    void loadStudyData();
    return () => {
      active = false;
    };
  }, [
    accessToken,
    userId,
    courseCode,
    courseTitle,
    sectionTitle,
    questionText,
    studyCtx?.correctAnswer,
    studyCtx?.options,
    studyCtx?.baseExplanation,
  ]);

  if (authLoading || !user) {
    return (
      <main className="flex min-h-[100dvh] items-center justify-center bg-paper text-ink">
        <HugeiconsIcon
          icon={Loading03Icon}
          size={28}
          className="animate-spin text-accent"
        />
      </main>
    );
  }

  const handleBack = () => {
    triggerHaptic("tap", hapticsOn);
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.replace("/");
    }
  };

  const handleQuickThemeToggle = (e: React.MouseEvent<HTMLButtonElement>) => {
    const nextTheme = resolvedTheme === "dark" ? "light" : "dark";
    triggerHaptic("tap", hapticsOn);
    applyThemePreview(nextTheme, e.currentTarget);
    void updateProfile({ theme: nextTheme });
  };

  const materials = data?.materials || [];
  const sourceUrls = sources.filter((s) => Boolean(s.url));
  const citedSources = sources.filter((s) => !s.url);
  const videos = data?.youtubeVideos || [];

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
      className="min-h-[100dvh] bg-paper text-ink"
    >
      <div className="mx-auto w-full max-w-md px-5 pt-6 pb-32">
        {/* Header */}
        <header className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={handleBack}
              aria-label="Back to quiz"
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-hairline bg-surface-raised text-ink transition-transform active:scale-95"
            >
              <HugeiconsIcon icon={ArrowLeft01Icon} size={22} />
            </button>
            <div className="min-w-0">
              <h1 className="truncate font-display text-lg font-extrabold text-ink">
                Study this topic
              </h1>
              <p className="truncate text-[11px] font-semibold text-muted-ink">
                {courseCode} · {sectionTitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleQuickThemeToggle}
            aria-label={
              resolvedTheme === "dark"
                ? "Switch to light theme"
                : "Switch to dark theme"
            }
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-hairline bg-surface-raised text-ink transition-transform active:scale-95"
          >
            <HugeiconsIcon
              icon={resolvedTheme === "dark" ? Sun03Icon : Moon02Icon}
              size={18}
            />
          </button>
        </header>

        <div className="mt-5 space-y-6">
          {/* Question Context Pill Card */}
          <div data-squircle className="rounded-[18px] border border-hairline bg-surface-raised p-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-ink">
              Focused question
            </p>
            <p className="mt-1.5 font-display text-[15px] font-bold leading-snug text-ink">
              <ChemText text={questionText} />
            </p>
          </div>

          {/* 1. Rich Source Material Link Previews */}
          {(materials.length > 0 || sourceUrls.length > 0 || citedSources.length > 0) && (
            <section className="space-y-2.5">
              <div className="flex items-center gap-2">
                <HugeiconsIcon
                  icon={BookOpen01Icon}
                  size={16}
                  className="text-accent"
                />
                <h2 className="text-xs font-bold uppercase tracking-wider text-muted-ink">
                  Source material
                </h2>
              </div>

              <div className="space-y-2.5">
                {materials.map((mat) => (
                  <RichLinkPreview
                    key={mat.id}
                    title={mat.title}
                    url={mat.url}
                    subtitle={mat.description}
                  />
                ))}

                {sourceUrls.map((src, idx) => (
                  <RichLinkPreview
                    key={`src-url-${idx}`}
                    title={`${src.title}${src.page ? `, p. ${src.page}` : ""}`}
                    url={src.url!}
                    subtitle={src.excerpt}
                    badge={
                      src.type === "past_question"
                        ? "Past question"
                        : src.type === "textbook"
                          ? "Textbook"
                          : "Lecture note"
                    }
                  />
                ))}

                {citedSources.map((src, idx) => (
                  <div
                    key={`src-cite-${idx}`}
                    data-squircle className="rounded-[16px] border border-hairline bg-surface-raised p-3.5"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="accent-transition rounded-full bg-accent-tint px-2.5 py-0.5 text-[10px] font-bold text-ink">
                        {src.type === "past_question"
                          ? "Past question"
                          : src.type === "textbook"
                            ? "Textbook"
                            : "Lecture note"}
                      </span>
                      <p className="text-xs font-bold text-ink">
                        {src.title}
                        {src.page ? `, p. ${src.page}` : ""}
                      </p>
                    </div>
                    {src.excerpt && (
                      <p className="mt-1.5 text-xs leading-relaxed text-muted-ink">
                        <ChemText text={src.excerpt} />
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* 2. Relevant YouTube Videos (5-item Marquee) */}
          {loadingOverview ? (
            <section className="space-y-2.5">
              <div className="h-4 w-40 animate-pulse rounded-full bg-chip" />
              <div className="flex gap-3 overflow-hidden">
                {[1, 2].map((i) => (
                  <div
                    key={i}
                    className="h-44 w-[224px] shrink-0 animate-pulse rounded-[18px] border border-hairline bg-surface-raised"
                  />
                ))}
              </div>
            </section>
          ) : (
            <YouTubeMarquee videos={videos} />
          )}

          {/* 3. Comprehensive AI Teacher Overview */}
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <HugeiconsIcon
                  icon={SparklesIcon}
                  size={17}
                  className="text-accent"
                />
                <h2 className="text-xs font-bold uppercase tracking-wider text-muted-ink">
                  Comprehensive overview
                </h2>
              </div>
              {data?.cached && (
                <span className="rounded-full bg-accent-tint px-2.5 py-0.5 text-[10px] font-bold text-ink">
                  Instant guide
                </span>
              )}
            </div>

            {loadingOverview ? (
              <div data-squircle className="space-y-3 rounded-[20px] border border-hairline bg-surface-raised p-5">
                <div className="flex items-center gap-2 text-xs font-semibold text-muted-ink">
                  <HugeiconsIcon
                    icon={Loading03Icon}
                    size={15}
                    className="animate-spin text-accent"
                  />
                  <span>Preparing your teacher guide and diagrams...</span>
                </div>
                <div className="h-5 w-3/4 animate-pulse rounded-full bg-chip" />
                <div className="h-3.5 w-full animate-pulse rounded-full bg-chip/70" />
                <div className="h-3.5 w-11/12 animate-pulse rounded-full bg-chip/70" />
                <div className="h-24 w-full animate-pulse rounded-[14px] bg-chip/50" />
              </div>
            ) : errorMsg || !overview ? (
              <div className="rounded-[18px] border border-danger/30 bg-danger-tint p-4 text-xs font-semibold text-danger">
                {errorMsg || "Unable to load guide."}
              </div>
            ) : (
              <motion.div
                key={overview.title}
                initial={{
                  opacity: 0,
                  y: -8,
                  clipPath: "inset(0 0 100% 0 round 22px)",
                }}
                animate={{
                  opacity: 1,
                  y: 0,
                  clipPath: "inset(0 0 0% 0 round 22px)",
                }}
                transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                className="space-y-4"
              >
                <div data-squircle className="rounded-[22px] border border-hairline bg-surface-raised p-5 space-y-5">
                  <h3 className="font-display text-xl font-extrabold leading-snug text-ink">
                    <ChemText text={overview.title} />
                  </h3>

                  {/* Prerequisites: What you need to know first */}
                  {overview.prerequisites.length > 0 && (
                    <div data-squircle className="space-y-2.5 rounded-[16px] bg-accent-tint/45 p-4">
                      <p className="text-[11px] font-extrabold uppercase tracking-wider text-ink">
                        Before you dive in
                      </p>
                      <div className="space-y-2.5">
                        {overview.prerequisites.map((pre, idx) => (
                          <div key={idx}>
                            <p className="text-xs font-extrabold text-ink">
                              <ChemText text={pre.concept} />
                            </p>
                            <p className="mt-0.5 text-xs leading-relaxed text-ink/85">
                              {renderFormattedText(pre.explanation)}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Formatted Deep-Dive Teaching Sections */}
                  {overview.sections.map((sec, idx) => (
                    <div key={idx} className="space-y-2">
                      <h4 className="font-display text-base font-extrabold text-ink">
                        <ChemText text={sec.heading} />
                      </h4>
                      <p className="text-[14px] leading-relaxed text-ink/90">
                        {renderFormattedText(sec.body)}
                      </p>
                      {sec.bullets && sec.bullets.length > 0 && (
                        <ul className="space-y-1.5 pl-1 pt-1">
                          {sec.bullets.map((bullet, bIdx) => (
                            <li
                              key={bIdx}
                              className="flex items-start gap-2 text-[13px] leading-relaxed text-ink/85"
                            >
                              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                              <span>{renderFormattedText(bullet)}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                      {sec.callout && (
                        <div className="mt-2 rounded-[14px] border border-hairline bg-chip/60 px-3.5 py-2.5 text-xs font-semibold leading-relaxed text-ink">
                          {renderFormattedText(sec.callout)}
                        </div>
                      )}
                    </div>
                  ))}

                  {/* Conceptual Step Flow Diagram */}
                  {overview.diagram && (
                    <ConceptDiagram
                      title={overview.diagram.title}
                      steps={overview.diagram.steps}
                    />
                  )}

                  {/* Wikimedia Commons Educational Visuals */}
                  {studyImages.length === 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic("tap", hapticsOn);
                        setZoomed(false);
                        setViewerIndex(0);
                      }}
                      data-squircle className="block w-full overflow-hidden rounded-[18px] border border-hairline bg-white text-left transition-transform active:scale-[0.99]"
                    >
                      <div className="flex max-h-60 items-center justify-center bg-white p-3">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={studyImages[0].imageUrl}
                          alt={studyImages[0].title}
                          loading="lazy"
                          className="max-h-52 w-auto object-contain"
                        />
                      </div>
                      <div className="flex items-center justify-between gap-2 border-t border-black/10 bg-surface-raised px-3.5 py-2.5">
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-bold text-ink">
                            {studyImages[0].title}
                          </p>
                          <p className="mt-0.5 truncate text-[10px] text-muted-ink">
                            {studyImages[0].attribution || "Wikimedia Commons"}
                          </p>
                        </div>
                        <span className="shrink-0 rounded-full bg-chip px-2.5 py-1 text-[10px] font-bold text-ink">
                          Tap to view
                        </span>
                      </div>
                    </button>
                  )}

                  {studyImages.length > 1 && (
                    <div className="space-y-2">
                      <p className="text-[11px] font-extrabold uppercase tracking-wider text-muted-ink">
                        Visual diagrams ({studyImages.length}) · Swipe
                      </p>
                      <div className="custom-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1.5">
                        {studyImages.map((img, idx) => (
                          <button
                            key={`${img.imageUrl}-${idx}`}
                            type="button"
                            onClick={() => {
                              triggerHaptic("tap", hapticsOn);
                              setZoomed(false);
                              setViewerIndex(idx);
                            }}
                            data-squircle className="w-[250px] shrink-0 snap-start overflow-hidden rounded-[18px] border border-hairline bg-white text-left transition-transform active:scale-[0.99]"
                          >
                            <div className="flex h-44 items-center justify-center bg-white p-2.5">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={img.imageUrl}
                                alt={img.title}
                                loading="lazy"
                                className="max-h-full w-auto object-contain"
                              />
                            </div>
                            <div className="flex items-center justify-between gap-2 border-t border-black/10 bg-surface-raised px-3 py-2">
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-xs font-bold text-ink">
                                  {img.title}
                                </p>
                                <p className="mt-0.5 truncate text-[10px] text-muted-ink">
                                  {img.attribution || "Wikimedia Commons"}
                                </p>
                              </div>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Analogy */}
                  {overview.analogy && (
                    <div data-squircle className="rounded-[16px] border border-hairline bg-paper p-4">
                      <div className="flex items-center gap-1.5 text-xs font-extrabold text-ink">
                        <HugeiconsIcon
                          icon={Idea01Icon}
                          size={15}
                          className="text-accent"
                        />
                        <span>Easy way to picture it</span>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-ink/90">
                        {renderFormattedText(overview.analogy)}
                      </p>
                    </div>
                  )}

                  {/* Unforgettable Memory Anchor */}
                  {overview.memoryAnchor && (
                    <div className="rounded-[16px] border border-white/12 bg-[#171612] p-4 text-[#F4F1EC]">
                      <p
                        className="text-[10px] font-extrabold uppercase tracking-wider"
                        style={{ color: "var(--accent-on-dark)" }}
                      >
                        Lock this in for exam day
                      </p>
                      <p className="mt-1 font-display text-sm font-bold leading-snug">
                        {renderFormattedText(
                          overview.memoryAnchor,
                          "font-extrabold text-white"
                        )}
                      </p>
                    </div>
                  )}
                </div>

                {/* Reference Links */}
                {overview.referenceLinks.length > 0 && (
                  <div className="space-y-2.5">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-muted-ink">
                      Further reading
                    </h3>
                    <div className="space-y-2">
                      {overview.referenceLinks.map((refLink, idx) => (
                        <RichLinkPreview
                          key={`ref-${idx}`}
                          title={refLink.title}
                          url={refLink.url}
                          subtitle={refLink.snippet}
                          badge={refLink.source}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            )}
          </section>
        </div>
      </div>

      {profile?.plan !== "premium" && (
        <StudyAdSlot
          plan={profile?.plan}
          school={profile?.school}
          studyTrack={profile?.study_track}
          department={profile?.department}
          hapticsEnabled={hapticsOn}
          resolvedTheme={resolvedTheme}
        />
      )}

      <AnimatePresence>
        {viewerImage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-[90] flex flex-col bg-black/92 backdrop-blur-md"
            role="dialog"
            aria-modal="true"
            aria-label={viewerImage.title}
          >
            <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3 text-white">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-white/85 tabular-nums">
                  {studyImages.length > 1 && viewerIndex !== null
                    ? `${viewerIndex + 1} / ${studyImages.length}`
                    : "Diagram"}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic("tap", hapticsOn);
                    setZoomed((z) => !z);
                  }}
                  className="rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-bold text-white transition-colors hover:bg-white/20"
                >
                  {zoomed ? "Reset 1x" : "Zoom 2x"}
                </button>
                <button
                  type="button"
                  aria-label="Close image viewer"
                  onClick={() => {
                    triggerHaptic("tap", hapticsOn);
                    setViewerIndex(null);
                    setZoomed(false);
                  }}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition-colors hover:bg-white/20"
                >
                  <HugeiconsIcon icon={Cancel01Icon} size={18} />
                </button>
              </div>
            </div>

            <div
              className="flex-1 overflow-auto p-4"
              onTouchStart={(e) => {
                if (zoomed || studyImages.length <= 1) {
                  touchStartRef.current = null;
                  return;
                }
                const touch = e.touches[0];
                touchStartRef.current = { x: touch.clientX, y: touch.clientY };
              }}
              onTouchEnd={(e) => {
                const start = touchStartRef.current;
                touchStartRef.current = null;
                if (!start || zoomed || studyImages.length <= 1) return;
                const touch = e.changedTouches[0];
                const dx = touch.clientX - start.x;
                const dy = touch.clientY - start.y;
                if (Math.abs(dx) >= 45 && Math.abs(dx) > Math.abs(dy) * 1.2) {
                  triggerHaptic("tap", hapticsOn);
                  setZoomed(false);
                  if (dx < 0) {
                    setViewerIndex((prev) =>
                      prev === null ? 0 : (prev + 1) % studyImages.length
                    );
                  } else {
                    setViewerIndex((prev) =>
                      prev === null
                        ? 0
                        : (prev - 1 + studyImages.length) % studyImages.length
                    );
                  }
                }
              }}
            >
              <div
                className="flex min-h-full flex-col items-center justify-center"
                onClick={(e) => {
                  if (e.target === e.currentTarget) {
                    setViewerIndex(null);
                    setZoomed(false);
                  }
                }}
              >
                <div className="rounded-[18px] bg-white p-3 shadow-2xl">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={viewerImage.imageUrl}
                    alt={viewerImage.title}
                    onClick={() => {
                      triggerHaptic("tap", hapticsOn);
                      setZoomed((z) => !z);
                    }}
                    className={
                      zoomed
                        ? "h-auto w-[175vw] max-w-[1100px] cursor-zoom-out object-contain"
                        : "max-h-[68dvh] w-auto max-w-full cursor-zoom-in object-contain"
                    }
                  />
                </div>
                <p className="mt-3 max-w-md px-2 text-center font-display text-sm font-bold leading-snug text-white">
                  {viewerImage.title}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-white/10 px-4 py-3 text-[11px] text-white/75">
              {studyImages.length > 1 ? (
                <button
                  type="button"
                  aria-label="Previous image"
                  onClick={() => {
                    triggerHaptic("tap", hapticsOn);
                    setZoomed(false);
                    setViewerIndex((prev) =>
                      prev === null
                        ? 0
                        : (prev - 1 + studyImages.length) % studyImages.length
                    );
                  }}
                  className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full border border-white/20 bg-white/10 px-2.5 text-[11px] font-bold text-white hover:bg-white/20"
                >
                  <HugeiconsIcon icon={ArrowLeft01Icon} size={13} />
                  <span>Prev</span>
                </button>
              ) : (
                <span className="w-12 shrink-0" aria-hidden="true" />
              )}

              <div className="min-w-0 flex-1 text-center">
                <p className="truncate">
                  {viewerImage.attribution || "Wikimedia Commons"}
                </p>
                {safeViewerSourceUrl && (
                  <a
                    href={safeViewerSourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-0.5 inline-block text-[10px] font-bold text-white underline underline-offset-2"
                  >
                    Source
                  </a>
                )}
              </div>

              {studyImages.length > 1 ? (
                <button
                  type="button"
                  aria-label="Next image"
                  onClick={() => {
                    triggerHaptic("tap", hapticsOn);
                    setZoomed(false);
                    setViewerIndex((prev) =>
                      prev === null ? 0 : (prev + 1) % studyImages.length
                    );
                  }}
                  className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full border border-white/20 bg-white/10 px-2.5 text-[11px] font-bold text-white hover:bg-white/20"
                >
                  <span>Next</span>
                  <HugeiconsIcon icon={ArrowRight01Icon} size={13} />
                </button>
              ) : (
                <span className="w-12 shrink-0" aria-hidden="true" />
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export default function StudyPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-[100dvh] items-center justify-center bg-paper text-ink">
          <HugeiconsIcon
            icon={Loading03Icon}
            size={28}
            className="animate-spin text-accent"
          />
        </main>
      }
    >
      <StudyTopicContent />
    </Suspense>
  );
}
