"use client";

import { useSyncExternalStore } from "react";

function subscribe(notify: () => void) {
  const vv = window.visualViewport;
  vv?.addEventListener("resize", notify);
  vv?.addEventListener("scroll", notify);
  return () => {
    vv?.removeEventListener("resize", notify);
    vv?.removeEventListener("scroll", notify);
  };
}

function snapshot() {
  const vv = window.visualViewport;
  // Ignore pinch zoom, otherwise the layout would shrink while zooming.
  if (!vv || Math.abs(vv.scale - 1) > 0.01) return "";
  return `${Math.round(vv.height)}:${Math.round(vv.offsetTop)}`;
}

/** The part of the screen not covered by the virtual keyboard. */
export function useVisualViewport() {
  const value = useSyncExternalStore(subscribe, snapshot, () => "");
  if (!value) return null;
  const [height, offsetTop] = value.split(":").map(Number);
  return { height, offsetTop };
}
