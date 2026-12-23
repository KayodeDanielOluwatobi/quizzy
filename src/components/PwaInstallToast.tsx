"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Cancel01Icon,
  Download04Icon,
  Share08Icon,
} from "@hugeicons/core-free-icons";
import { BrandMark } from "@/components/BrandMark";
import { triggerHaptic } from "@/lib/haptics";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

interface PwaInstallToastProps {
  hapticsEnabled: boolean;
}

const DISMISS_KEY = "quizzy_pwa_dismissed_at";
const COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000;

function isAlreadyInstalled(): boolean {
  if (typeof window === "undefined") return true;
  const standaloneMedia = window.matchMedia?.(
    "(display-mode: standalone)"
  ).matches;
  const iosStandalone =
    (window.navigator as unknown as { standalone?: boolean }).standalone ===
    true;
  return Boolean(standaloneMedia || iosStandalone);
}

function wasRecentlyDismissed(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const raw = localStorage.getItem(DISMISS_KEY);
    if (!raw) return false;
    const ts = Number(raw);
    return !Number.isNaN(ts) && Date.now() - ts < COOLDOWN_MS;
  } catch {
    return false;
  }
}

export function PwaInstallToast({ hapticsEnabled }: PwaInstallToastProps) {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [visible, setVisible] = useState(false);
  const [isIosSafari, setIsIosSafari] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (isAlreadyInstalled() || wasRecentlyDismissed()) return;

    const ua = window.navigator.userAgent;
    const isIos =
      /iPad|iPhone|iPod/.test(ua) &&
      !(window as unknown as { MSStream?: unknown }).MSStream;

    let showTimer: ReturnType<typeof setTimeout> | null = null;

    if (isIos) {
      showTimer = setTimeout(() => {
        setIsIosSafari(true);
        setVisible(true);
      }, 3500);
      return () => {
        if (showTimer) clearTimeout(showTimer);
      };
    }

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      if (showTimer) clearTimeout(showTimer);
      showTimer = setTimeout(() => {
        setVisible(true);
      }, 3000);
    };

    const handleInstalled = () => {
      setVisible(false);
      setDeferredPrompt(null);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleInstalled);

    return () => {
      if (showTimer) clearTimeout(showTimer);
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);

  const dismiss = () => {
    triggerHaptic("tap", hapticsEnabled);
    setVisible(false);
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(DISMISS_KEY, String(Date.now()));
      } catch {
        // Ignore storage errors
      }
    }
  };

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    triggerHaptic("tap", hapticsEnabled);
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        setVisible(false);
      } else {
        dismiss();
      }
    } catch {
      dismiss();
    } finally {
      setDeferredPrompt(null);
    }
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          role="region"
          aria-label="Install Sability app"
          initial={{ opacity: 0, y: 18, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 14, scale: 0.97 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          className="fixed bottom-22 left-1/2 z-40 w-[calc(100%-2rem)] max-w-[380px] -translate-x-1/2 drop-shadow-lg"
        >
          <div data-squircle className="flex items-center gap-3 rounded-[20px] border border-hairline bg-surface-raised p-3.5 text-ink shadow-lg">
            <BrandMark size="sm" />

            <div className="min-w-0 flex-1">
              <p className="font-display text-xs font-extrabold text-ink">
                Install Sability
              </p>
              <p className="mt-0.5 text-[11px] leading-snug text-muted-ink">
                {isIosSafari ? (
                  <span className="inline-flex flex-wrap items-center gap-1">
                    Tap <HugeiconsIcon icon={Share08Icon} size={11} /> Share,
                    then Add to Home Screen
                  </span>
                ) : (
                  "Quick launch and full-screen study mode"
                )}
              </p>
            </div>

            {!isIosSafari && deferredPrompt && (
              <button
                type="button"
                onClick={handleInstall}
                className="accent-transition inline-flex shrink-0 items-center gap-1.5 rounded-full bg-accent px-3.5 py-2 text-[11px] font-extrabold text-on-accent shadow-xs"
              >
                <HugeiconsIcon icon={Download04Icon} size={13} />
                <span>Install</span>
              </button>
            )}

            <button
              type="button"
              onClick={dismiss}
              aria-label="Dismiss install prompt"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-chip text-muted-ink transition-colors hover:text-ink"
            >
              <HugeiconsIcon icon={Cancel01Icon} size={14} />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
