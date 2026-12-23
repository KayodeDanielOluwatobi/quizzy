"use client";

import { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ChemText } from "@/components/ChemText";
import {
  ArrowRight01Icon,
  File01Icon,
  Globe02Icon,
  BookOpen01Icon,
} from "@hugeicons/core-free-icons";

interface RichLinkPreviewProps {
  title: string;
  url: string;
  subtitle?: string | null;
  badge?: string;
}

type ProviderKind =
  | "google_drive"
  | "google_docs"
  | "wikipedia"
  | "ncbi"
  | "pdf"
  | "web";

function getFaviconUrl(rawUrl: string): string | null {
  try {
    const u = new URL(rawUrl);
    if (u.protocol !== "http:" && u.protocol !== "https:") {
      return null;
    }

    const host = u.hostname.toLowerCase();
    let target = u.origin;

    if (host === "docs.google.com") {
      const firstSegment = u.pathname.split("/").filter(Boolean)[0]?.toLowerCase();
      if (
        firstSegment === "document" ||
        firstSegment === "presentation" ||
        firstSegment === "spreadsheets"
      ) {
        target = `${u.origin}/${firstSegment}`;
      }
    }

    return `https://www.google.com/s2/favicons?sz=128&domain_url=${encodeURIComponent(target)}`;
  } catch {
    return null;
  }
}

function detectProvider(rawUrl: string): {
  kind: ProviderKind;
  label: string;
  subtag: string;
  hostname: string;
} {
  try {
    const u = new URL(rawUrl);
    const host = u.hostname.replace(/^www\./, "").toLowerCase();
    const path = u.pathname.toLowerCase();

    if (host === "drive.google.com") {
      return {
        kind: "google_drive",
        label: "Google Drive",
        subtag: path.includes("/folders/") ? "Shared folder" : "Drive file",
        hostname: host,
      };
    }
    if (host === "docs.google.com") {
      const isSlides = path.includes("/presentation/");
      const isSheets = path.includes("/spreadsheets/");
      return {
        kind: "google_docs",
        label: isSlides
          ? "Google Slides"
          : isSheets
            ? "Google Sheets"
            : "Google Docs",
        subtag: isSlides ? "Slides" : isSheets ? "Spreadsheet" : "Document",
        hostname: host,
      };
    }
    if (host.endsWith("wikipedia.org")) {
      return {
        kind: "wikipedia",
        label: "Wikipedia",
        subtag: "Encyclopedia",
        hostname: host,
      };
    }
    if (host === "pubmed.ncbi.nlm.nih.gov") {
      return {
        kind: "ncbi",
        label: "PubMed",
        subtag: "Research",
        hostname: host,
      };
    }
    if (host.includes("ncbi.nlm.nih.gov")) {
      return {
        kind: "ncbi",
        label: "NCBI Bookshelf",
        subtag: "Medical text",
        hostname: host,
      };
    }
    if (host === "khanacademy.org" || host.endsWith(".khanacademy.org")) {
      return {
        kind: "web",
        label: "Khan Academy",
        subtag: "Study guide",
        hostname: host,
      };
    }
    if (host === "dropbox.com" || host.endsWith(".dropbox.com")) {
      return {
        kind: "web",
        label: "Dropbox",
        subtag: "Shared file",
        hostname: host,
      };
    }
    if (host === "onedrive.live.com" || host === "1drv.ms") {
      return {
        kind: "web",
        label: "OneDrive",
        subtag: "Cloud file",
        hostname: host,
      };
    }
    if (host.endsWith("notion.so") || host.endsWith("notion.site")) {
      return {
        kind: "web",
        label: "Notion",
        subtag: "Notes",
        hostname: host,
      };
    }
    if (
      host === "youtube.com" ||
      host.endsWith(".youtube.com") ||
      host === "youtu.be"
    ) {
      return {
        kind: "web",
        label: "YouTube",
        subtag: "Video",
        hostname: host,
      };
    }
    if (path.endsWith(".pdf")) {
      return {
        kind: "pdf",
        label: host,
        subtag: "PDF file",
        hostname: host,
      };
    }
    return {
      kind: "web",
      label: host,
      subtag: "Web resource",
      hostname: host,
    };
  } catch {
    return {
      kind: "web",
      label: "External link",
      subtag: "Resource",
      hostname: "",
    };
  }
}

function ProviderBadge({
  kind,
  url,
  label,
}: {
  kind: ProviderKind;
  url: string;
  label: string;
}) {
  const faviconUrl = getFaviconUrl(url);
  const [imgFailed, setImgFailed] = useState(false);

  if (faviconUrl && !imgFailed) {
    return (
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] border border-black/10 bg-white shadow-xs">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={faviconUrl}
          alt={`${label} logo`}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          className="h-7 w-7 rounded-[4px] object-contain"
          onError={() => setImgFailed(true)}
          onLoad={(e) => {
            if (e.currentTarget.naturalWidth === 0) {
              setImgFailed(true);
            }
          }}
        />
      </div>
    );
  }

  if (kind === "google_docs") {
    return (
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] border border-blue-500/25 bg-blue-500/10 text-blue-600">
        <HugeiconsIcon icon={File01Icon} size={22} />
      </div>
    );
  }
  if (kind === "ncbi" || kind === "wikipedia") {
    return (
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] border border-hairline bg-chip text-ink">
        <HugeiconsIcon icon={BookOpen01Icon} size={21} />
      </div>
    );
  }
  if (kind === "pdf") {
    return (
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] border border-accent/25 bg-accent-tint text-accent">
        <HugeiconsIcon icon={File01Icon} size={21} />
      </div>
    );
  }
  return (
    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] border border-hairline bg-chip text-ink">
      <HugeiconsIcon icon={Globe02Icon} size={21} />
    </div>
  );
}

export function RichLinkPreview({
  title,
  url,
  subtitle,
  badge,
}: RichLinkPreviewProps) {
  const provider = detectProvider(url);
  const trimmedBadge = badge?.trim();
  const displayBadge =
    trimmedBadge &&
    trimmedBadge.toLowerCase() !== provider.label.toLowerCase()
      ? trimmedBadge
      : provider.subtag;

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      data-squircle className="group flex items-center gap-3.5 rounded-[18px] border border-hairline bg-surface-raised p-3.5 text-left transition-all hover:border-ink/25 active:scale-[0.99]"
    >
      <ProviderBadge
        key={url}
        kind={provider.kind}
        url={url}
        label={provider.label}
      />

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-bold text-ink">
            {provider.label}
          </span>
          <span className="rounded-full bg-chip px-2 py-0.5 text-[10px] font-semibold text-muted-ink">
            {displayBadge}
          </span>
        </div>

        <p className="mt-1 truncate font-display text-sm font-extrabold text-ink">
          <ChemText text={title} />
        </p>

        {subtitle && (
          <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-muted-ink">
            <ChemText text={subtitle} />
          </p>
        )}
      </div>

      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-chip text-ink transition-transform group-hover:translate-x-0.5">
        <HugeiconsIcon icon={ArrowRight01Icon} size={15} />
      </span>
    </a>
  );
}
