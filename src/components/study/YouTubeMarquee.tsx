"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import { PlayIcon, YoutubeIcon } from "@hugeicons/core-free-icons";
import type { StudyYouTubeVideo } from "@/types/quiz";

interface YouTubeMarqueeProps {
  videos: StudyYouTubeVideo[];
}

function VideoCard({ video }: { video: StudyYouTubeVideo }) {
  return (
    <a
      href={video.url}
      target="_blank"
      rel="noopener noreferrer"
      data-squircle className="group flex w-[224px] shrink-0 flex-col overflow-hidden rounded-[18px] border border-hairline bg-surface-raised transition-transform active:scale-[0.98]"
    >
      <div className="relative aspect-video w-full overflow-hidden bg-chip">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={video.thumbnailUrl}
          alt={video.title}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <div className="absolute inset-0 flex items-center justify-center bg-black/20">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-black/75 text-white backdrop-blur-xs">
            <HugeiconsIcon icon={PlayIcon} size={15} />
          </span>
        </div>
        {video.duration && (
          <span className="absolute right-2 bottom-2 rounded-md bg-black/80 px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-white">
            {video.duration}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col justify-between p-3">
        <p className="line-clamp-2 font-display text-xs font-extrabold leading-snug text-ink">
          {video.title}
        </p>
        <p className="mt-1.5 truncate text-[11px] font-semibold text-muted-ink">
          {video.channelTitle}
        </p>
      </div>
    </a>
  );
}

export function YouTubeMarquee({ videos }: YouTubeMarqueeProps) {
  if (!videos || videos.length === 0) return null;

  const shouldMarquee = videos.length >= 2;
  const trackItems = shouldMarquee ? [...videos, ...videos] : videos;

  return (
    <section className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <HugeiconsIcon icon={YoutubeIcon} size={18} className="text-danger" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-muted-ink">
            Relevant YouTube lectures
          </h2>
        </div>
        <span className="rounded-full bg-chip px-2 py-0.5 text-[10px] font-bold text-ink">
          {videos.length} {videos.length === 1 ? "video" : "videos"}
        </span>
      </div>

      <div
        className="no-scrollbar -mx-5 overflow-x-auto px-5"
        style={{
          maskImage:
            "linear-gradient(to right, transparent 0%, black 7%, black 93%, transparent 100%)",
          WebkitMaskImage:
            "linear-gradient(to right, transparent 0%, black 7%, black 93%, transparent 100%)",
        }}
      >
        <div
          className={`flex w-max gap-3 py-0.5 ${
            shouldMarquee
              ? "study-marquee-track hover:[animation-play-state:paused] active:[animation-play-state:paused]"
              : ""
          }`}
        >
          {trackItems.map((video, idx) => (
            <VideoCard key={`${video.videoId}-${idx}`} video={video} />
          ))}
        </div>
      </div>
    </section>
  );
}
