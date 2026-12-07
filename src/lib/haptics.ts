"use client";

export function triggerHaptic(
  kind: "tap" | "correct" | "wrong",
  enabled: boolean
) {
  if (!enabled || typeof window === "undefined" || !("vibrate" in navigator)) {
    return;
  }
  try {
    if (kind === "tap") {
      navigator.vibrate(10);
    } else if (kind === "correct") {
      navigator.vibrate([14, 30, 18]);
    } else {
      navigator.vibrate([24, 30, 24]);
    }
  } catch {
    // Ignore on unsupported browsers
  }
}
