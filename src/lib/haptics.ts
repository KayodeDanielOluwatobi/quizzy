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
      navigator.vibrate(28);
    } else if (kind === "correct") {
      navigator.vibrate([30, 40, 45]);
    } else {
      navigator.vibrate([50, 40, 50]);
    }
  } catch {
    // Ignore on unsupported browsers
  }
}
