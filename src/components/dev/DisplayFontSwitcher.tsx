"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowDown01Icon,
  Cancel01Icon,
  Tick02Icon,
} from "@hugeicons/core-free-icons";
import { useAuth } from "@/components/AuthProvider";
import { triggerHaptic } from "@/lib/haptics";

const ALLOWED_EMAIL = "dkayode61@gmail.com";
const STORAGE_KEY = "quizzy_dev_display_font";

const FONT_STYLESHEETS: { id: string; href: string }[] = [
  {
    id: "sability-dev-google-fonts",
    href: "https://fonts.googleapis.com/css2?family=Familjen+Grotesk:wght@500;600;700&family=Gabarito:wght@500;600;700;800&family=Host+Grotesk:wght@500;600;700;800&family=Onest:wght@500;600;700;800&family=Schibsted+Grotesk:wght@500;600;700;800&family=Space+Grotesk:wght@500;600;700&family=Syne:wght@500;600;700&display=swap",
  },
  {
    id: "sability-dev-fontshare-cabinet",
    href: "https://api.fontshare.com/v2/css?f[]=cabinet-grotesk@500,700,800&display=swap",
  },
  {
    id: "sability-dev-fontshare-clash-grotesk",
    href: "https://api.fontshare.com/v2/css?f[]=clash-grotesk@500,600,700&display=swap",
  },
  {
    id: "sability-dev-fontshare-clash-display",
    href: "https://api.fontshare.com/v2/css?f[]=clash-display@500,600,700&display=swap",
  },
  {
    id: "sability-dev-fontshare-satoshi",
    href: "https://api.fontshare.com/v2/css?f[]=satoshi@500,700,900&display=swap",
  },
];

interface DisplayFontPreset {
  id: string;
  label: string;
  source: "Current" | "Local" | "Fontshare" | "Google";
  note: string;
  cssFamily: string | null;
}

const LOCAL_FONT_CSS = `
@font-face {
  font-family: 'PP Agrandir';
  src: url('/fonts/PPAgrandir-Bold.woff2') format('woff2');
  font-weight: 400 900;
  font-style: normal;
  font-display: swap;
}
@font-face {
  font-family: 'Dx Lactos Vol02';
  src: url('/fonts/DxLactosVol02-Medium-Free-Font.otf') format('opentype');
  font-weight: 400 900;
  font-style: normal;
  font-display: swap;
}
@font-face {
  font-family: 'Dx Lactos Expanded';
  src: url('/fonts/DxLactos-Expanded.woff2') format('woff2');
  font-weight: 400 900;
  font-style: normal;
  font-display: swap;
}
@font-face {
  font-family: 'Dx Lactos Ultra';
  src: url('/fonts/DxLactos-Ultra.woff2') format('woff2');
  font-weight: 400 900;
  font-style: normal;
  font-display: swap;
}
body[data-dev-font="syne"] .font-display {
  font-synthesis-weight: none;
}
body[data-dev-font="syne"] .font-display.font-extrabold,
body[data-dev-font="syne"] .font-display .font-extrabold,
body[data-dev-font="syne"] .font-display.font-black,
body[data-dev-font="syne"] .font-display .font-black {
  font-weight: 700;
}
`;

const FONT_PRESETS: DisplayFontPreset[] = [
  {
    id: "bricolage",
    label: "Bricolage Grotesque",
    source: "Current",
    note: "Expressive grotesque with inktraps",
    cssFamily: null,
  },
  {
    id: "pp-agrandir",
    label: "PP Agrandir",
    source: "Local",
    note: "Expressive studio grotesque (Bold test)",
    cssFamily: "'PP Agrandir'",
  },
  {
    id: "dx-lactos",
    label: "Dx Lactos Vol02",
    source: "Local",
    note: "Dirtyline Studio display (Medium test)",
    cssFamily: "'Dx Lactos Vol02'",
  },
  {
    id: "dx-lactos-expanded",
    label: "Dx Lactos Expanded",
    source: "Local",
    note: "Wide expanded Dirtyline display",
    cssFamily: "'Dx Lactos Expanded'",
  },
  {
    id: "dx-lactos-ultra",
    label: "Dx Lactos Ultra",
    source: "Local",
    note: "Heavy ultra-bold Dirtyline display",
    cssFamily: "'Dx Lactos Ultra'",
  },
  {
    id: "cabinet-grotesk",
    label: "Cabinet Grotesk",
    source: "Fontshare",
    note: "Punchy studio grotesque, closest upgrade",
    cssFamily: "'Cabinet Grotesk'",
  },
  {
    id: "clash-grotesk",
    label: "Clash Grotesk",
    source: "Fontshare",
    note: "Sleek modern grotesque, crisp geometry",
    cssFamily: "'Clash Grotesk'",
  },
  {
    id: "clash-display",
    label: "Clash Display",
    source: "Fontshare",
    note: "Bold high-impact neo-display headlines",
    cssFamily: "'Clash Display'",
  },
  {
    id: "satoshi",
    label: "Satoshi",
    source: "Fontshare",
    note: "Clean Swiss-modern grotesque polish",
    cssFamily: "'Satoshi'",
  },
  {
    id: "familjen-grotesk",
    label: "Familjen Grotesk",
    source: "Google",
    note: "Closest Google sibling with inktraps",
    cssFamily: "'Familjen Grotesk'",
  },
  {
    id: "gabarito",
    label: "Gabarito",
    source: "Google",
    note: "Built for EdTech, math & science symbols",
    cssFamily: "'Gabarito'",
  },
  {
    id: "schibsted-grotesk",
    label: "Schibsted Grotesk",
    source: "Google",
    note: "Sharp Nordic digital-first grotesque",
    cssFamily: "'Schibsted Grotesk'",
  },
  {
    id: "host-grotesk",
    label: "Host Grotesk",
    source: "Google",
    note: "Uniwidth grotesque, zero layout shift",
    cssFamily: "'Host Grotesk'",
  },
  {
    id: "onest",
    label: "Onest",
    source: "Google",
    note: "Warm geometric-humanist hybrid",
    cssFamily: "'Onest'",
  },
  {
    id: "space-grotesk",
    label: "Space Grotesk",
    source: "Google",
    note: "Quirky tech-editorial with inktraps",
    cssFamily: "'Space Grotesk'",
  },
  {
    id: "syne",
    label: "Syne (Bold 700)",
    source: "Google",
    note: "Sharp geometric display capped at 700",
    cssFamily: "'Syne'",
  },
];

function readSavedFontId(): string {
  if (typeof window === "undefined") return "bricolage";
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && FONT_PRESETS.some((p) => p.id === saved)) {
      return saved;
    }
  } catch {
    // Ignore storage read errors
  }
  return "bricolage";
}

function saveFontId(id: string): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, id);
  } catch {
    // Ignore storage quota errors
  }
}

export function DisplayFontSwitcher() {
  const { user, profile } = useAuth();
  const isAllowed = user?.email?.trim().toLowerCase() === ALLOWED_EMAIL;

  const [selectedId, setSelectedId] = useState<string>(() => readSavedFontId());
  const [menuOpen, setMenuOpen] = useState(false);
  const [minimized, setMinimized] = useState(false);

  const activeIdx = Math.max(
    0,
    FONT_PRESETS.findIndex((p) => p.id === selectedId)
  );
  const activePreset = FONT_PRESETS[activeIdx] ?? FONT_PRESETS[0];

  // Dynamically load alternate fonts only for the authorized account.
  useEffect(() => {
    if (!isAllowed || typeof document === "undefined") return;
    if (!document.getElementById("sability-dev-local-fonts")) {
      const style = document.createElement("style");
      style.id = "sability-dev-local-fonts";
      style.textContent = LOCAL_FONT_CSS;
      document.head.appendChild(style);
    }
    for (const sheet of FONT_STYLESHEETS) {
      if (document.getElementById(sheet.id)) continue;
      const link = document.createElement("link");
      link.id = sheet.id;
      link.rel = "stylesheet";
      link.href = sheet.href;
      document.head.appendChild(link);
    }
  }, [isAllowed]);

  // Override --font-bricolage on <body> so inline style beats Next font class.
  useEffect(() => {
    if (typeof document === "undefined") return;
    if (!isAllowed || !activePreset.cssFamily) {
      document.body.style.removeProperty("--font-bricolage");
      delete document.body.dataset.devFont;
      return;
    }
    document.body.style.setProperty("--font-bricolage", activePreset.cssFamily);
    document.body.dataset.devFont = activePreset.id;
    return () => {
      document.body.style.removeProperty("--font-bricolage");
      delete document.body.dataset.devFont;
    };
  }, [isAllowed, activePreset.cssFamily, activePreset.id]);

  if (!isAllowed || typeof document === "undefined") {
    return null;
  }

  const haptics = Boolean(profile?.haptics_enabled);

  const selectFont = (preset: DisplayFontPreset) => {
    triggerHaptic("tap", haptics);
    setSelectedId(preset.id);
    saveFontId(preset.id);
  };

  const cycleNextFont = () => {
    const next = FONT_PRESETS[(activeIdx + 1) % FONT_PRESETS.length];
    selectFont(next);
  };

  return createPortal(
    <div className="fixed bottom-[88px] left-4 z-[75] flex flex-col items-start gap-2">
      <AnimatePresence>
        {menuOpen && !minimized && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            role="menu"
            aria-label="Choose display font"
            className="custom-scrollbar max-h-[52dvh] w-[268px] overflow-y-auto overscroll-contain rounded-[20px] border border-hairline bg-surface-raised/95 p-2 text-ink shadow-2xl backdrop-blur-md"
          >
            <div className="flex items-center justify-between px-2.5 pt-1 pb-2">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-muted-ink">
                Display font lab ({activeIdx + 1}/{FONT_PRESETS.length})
              </p>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Close font list"
                className="flex h-6 w-6 items-center justify-center rounded-full bg-chip text-ink"
              >
                <HugeiconsIcon icon={Cancel01Icon} size={12} />
              </button>
            </div>
            <div className="space-y-1">
              {FONT_PRESETS.map((preset) => {
                const isSelected = preset.id === activePreset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    role="menuitemradio"
                    aria-checked={isSelected}
                    onClick={() => {
                      selectFont(preset);
                    }}
                    className={`flex w-full items-start justify-between gap-2 rounded-[14px] px-2.5 py-2 text-left transition-colors ${
                      isSelected
                        ? "bg-accent-tint text-ink"
                        : "hover:bg-chip/70 text-ink"
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="truncate text-[13px] font-bold leading-snug"
                          style={
                            preset.cssFamily
                              ? {
                                  fontFamily: `${preset.cssFamily}, ui-sans-serif, system-ui, sans-serif`,
                                }
                              : undefined
                          }
                        >
                          {preset.label}
                        </span>
                        <span className="shrink-0 rounded-full bg-chip px-1.5 py-0.5 text-[9px] font-extrabold text-muted-ink">
                          {preset.source}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[10px] leading-tight text-muted-ink">
                        {preset.note}
                      </p>
                    </div>
                    {isSelected && (
                      <HugeiconsIcon
                        icon={Tick02Icon}
                        size={14}
                        className="mt-0.5 shrink-0 text-accent"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {minimized ? (
        <button
          type="button"
          onClick={() => {
            triggerHaptic("tap", haptics);
            setMinimized(false);
          }}
          aria-label="Open display font switcher"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-hairline bg-surface-raised/95 font-display text-xs font-extrabold text-ink shadow-lg backdrop-blur-md active:scale-95"
        >
          Aa
        </button>
      ) : (
        <div className="flex items-center overflow-hidden rounded-full border border-hairline bg-surface-raised/95 text-ink shadow-lg backdrop-blur-md">
          <button
            type="button"
            onClick={cycleNextFont}
            aria-label={`Switch display font. Current: ${activePreset.label}`}
            className="flex max-w-[205px] items-center gap-2 py-1.5 pr-2 pl-2 text-left transition-colors hover:bg-chip/50 active:scale-[0.98]"
          >
            <span className="accent-transition flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent text-[11px] font-extrabold text-on-accent">
              Aa
            </span>
            <span
              className="truncate text-[11px] font-bold leading-none text-ink"
              style={
                activePreset.cssFamily
                  ? {
                      fontFamily: `${activePreset.cssFamily}, ui-sans-serif, system-ui, sans-serif`,
                    }
                  : undefined
              }
            >
              {activePreset.label}
            </span>
            <span className="shrink-0 text-[10px] font-bold tabular-nums text-muted-ink">
              {activeIdx + 1}/{FONT_PRESETS.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              triggerHaptic("tap", haptics);
              setMenuOpen((prev) => !prev);
            }}
            aria-label="Browse all display fonts"
            aria-expanded={menuOpen}
            className="flex h-10 w-8 items-center justify-center border-l border-hairline text-ink hover:bg-chip/60"
          >
            <HugeiconsIcon
              icon={ArrowDown01Icon}
              size={14}
              className={`transition-transform ${menuOpen ? "" : "rotate-180"}`}
            />
          </button>

          <button
            type="button"
            onClick={() => {
              triggerHaptic("tap", haptics);
              setMenuOpen(false);
              setMinimized(true);
            }}
            aria-label="Minimize font switcher"
            className="flex h-10 w-8 items-center justify-center border-l border-hairline text-muted-ink hover:bg-chip/60 hover:text-ink"
          >
            <HugeiconsIcon icon={Cancel01Icon} size={13} />
          </button>
        </div>
      )}
    </div>,
    document.body
  );
}
