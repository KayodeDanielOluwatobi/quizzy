"use client";

import { useEffect } from "react";

const DEFAULT_VIEWPORT_CONTENT = "width=device-width, initial-scale=1";
const PWA_VIEWPORT_CONTENT =
  "width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no";

function isInstalledPwa(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    window.matchMedia("(display-mode: fullscreen)").matches ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone ===
      true
  );
}

export function PwaRegistrar() {
  useEffect(() => {
    if (
      typeof window === "undefined" ||
      !("serviceWorker" in navigator) ||
      process.env.NODE_ENV !== "production"
    ) {
      return;
    }

    navigator.serviceWorker.register("/sw.js").catch(() => {
      // Ignore registration failures on unsupported browsers
    });
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const root = document.documentElement;
    const viewportMeta = document.querySelector<HTMLMetaElement>(
      'meta[name="viewport"]'
    );
    const initialViewportContent =
      viewportMeta?.getAttribute("content") || DEFAULT_VIEWPORT_CONTENT;

    let locked = false;
    let lastTouchEnd = 0;

    const handleGesture = (e: Event) => {
      e.preventDefault();
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 1) {
        e.preventDefault();
      }
    };

    const handleTouchEnd = (e: TouchEvent) => {
      const now = Date.now();
      const target = e.target;
      const isInteractive =
        target instanceof Element &&
        Boolean(target.closest("button, a, input, textarea, select, label"));

      if (!isInteractive && now - lastTouchEnd <= 300) {
        e.preventDefault();
      }
      lastTouchEnd = now;
    };

    const handleWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        (e.ctrlKey || e.metaKey) &&
        ["+", "=", "-", "_", "0"].includes(e.key)
      ) {
        e.preventDefault();
      }
    };

    const enableLock = () => {
      if (locked) return;
      locked = true;
      root.dataset.pwa = "true";
      viewportMeta?.setAttribute("content", PWA_VIEWPORT_CONTENT);

      document.addEventListener("gesturestart", handleGesture, {
        passive: false,
      });
      document.addEventListener("gesturechange", handleGesture, {
        passive: false,
      });
      document.addEventListener("gestureend", handleGesture, {
        passive: false,
      });
      document.addEventListener("touchmove", handleTouchMove, {
        passive: false,
      });
      document.addEventListener("touchend", handleTouchEnd, {
        passive: false,
      });
      window.addEventListener("wheel", handleWheel, { passive: false });
      window.addEventListener("keydown", handleKeyDown);
    };

    const disableLock = () => {
      if (!locked) return;
      locked = false;
      delete root.dataset.pwa;
      viewportMeta?.setAttribute("content", initialViewportContent);

      document.removeEventListener("gesturestart", handleGesture);
      document.removeEventListener("gesturechange", handleGesture);
      document.removeEventListener("gestureend", handleGesture);
      document.removeEventListener("touchmove", handleTouchMove);
      document.removeEventListener("touchend", handleTouchEnd);
      window.removeEventListener("wheel", handleWheel);
      window.removeEventListener("keydown", handleKeyDown);
    };

    const syncLock = () => {
      if (isInstalledPwa()) {
        enableLock();
      } else {
        disableLock();
      }
    };

    syncLock();

    const mqStandalone = window.matchMedia("(display-mode: standalone)");
    const mqFullscreen = window.matchMedia("(display-mode: fullscreen)");
    mqStandalone.addEventListener?.("change", syncLock);
    mqFullscreen.addEventListener?.("change", syncLock);

    return () => {
      mqStandalone.removeEventListener?.("change", syncLock);
      mqFullscreen.removeEventListener?.("change", syncLock);
      disableLock();
    };
  }, []);

  return null;
}
