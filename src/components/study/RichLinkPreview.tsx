"use client";

import { HugeiconsIcon } from "@hugeicons/react";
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
      return {
        kind: "google_docs",
        label: "Google Docs",
        subtag: path.includes("/presentation/")
          ? "Slides"
          : path.includes("/spreadsheets/")
            ? "Sheet"
            : "Document",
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
    if (host.includes("ncbi.nlm.nih.gov")) {
      return {
        kind: "ncbi",
        label: "NCBI Bookshelf",
        subtag: "Medical text",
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

function GoogleDriveLogo() {
  return (
    <svg
      className="h-6 w-6"
      viewBox="0 0 87.3 78"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M6.6 66.85l3.85 6.65c.8 1.4 1.95 2.5 3.3 3.3l13.75-23.8H0c0 1.55.4 3.1 1.2 4.5z"
        fill="#0066DA"
      />
      <path
        d="M43.65 25L29.9 1.2c-1.35.8-2.5 1.9-3.3 3.3L1.2 48.5C.4 49.9 0 51.45 0 53h27.5z"
        fill="#00AC47"
      />
      <path
        d="M73.55 76.8c1.35-.8 2.5-1.9 3.3-3.3l1.6-2.75 7.65-13.25c.8-1.4 1.2-2.95 1.2-4.5H59.8l5.85 11.4z"
        fill="#EA4335"
      />
      <path
        d="M43.65 25L57.4 1.2C56.05.4 54.5 0 52.9 0H34.4c-1.6 0-3.15.45-4.5 1.2z"
        fill="#00832D"
      />
      <path
        d="M59.8 53H27.5L13.75 76.8c1.35.8 2.9 1.2 4.5 1.2h50.8c1.6 0 3.15-.45 4.5-1.2z"
        fill="#2684FC"
      />
      <path
        d="M73.4 26.5l-12.7-22c-.8-1.4-1.95-2.5-3.3-3.3L43.65 25l16.15 28h27.45c0-1.55-.4-3.1-1.2-4.5z"
        fill="#FFBA00"
      />
    </svg>
  );
}

function ProviderBadge({ kind }: { kind: ProviderKind }) {
  if (kind === "google_drive") {
    return (
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] border border-hairline bg-paper">
        <GoogleDriveLogo />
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

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex items-center gap-3.5 rounded-[18px] border border-hairline bg-surface-raised p-3.5 text-left transition-all hover:border-ink/25 active:scale-[0.99]"
    >
      <ProviderBadge kind={provider.kind} />

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-bold text-ink">
            {provider.label}
          </span>
          <span className="rounded-full bg-chip px-2 py-0.5 text-[10px] font-semibold text-muted-ink">
            {badge || provider.subtag}
          </span>
        </div>

        <p className="mt-1 truncate font-display text-sm font-extrabold text-ink">
          {title}
        </p>

        {subtitle && (
          <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-muted-ink">
            {subtitle}
          </p>
        )}
      </div>

      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-chip text-ink transition-transform group-hover:translate-x-0.5">
        <HugeiconsIcon icon={ArrowRight01Icon} size={15} />
      </span>
    </a>
  );
}
