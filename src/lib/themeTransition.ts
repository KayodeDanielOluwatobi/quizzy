import { flushSync } from "react-dom";

export const THEME_HEX = {
  light: "#F4F1EC",
  dark: "#14110E",
} as const;

export const DARK_ACCENT_PAPER_HEX: Record<string, string> = {
  tangerine: "#14110E",
  cobalt: "#0B101B",
  berry: "#160C13",
  violet: "#0E0B1A",
  sunflower: "#15110A",
  teal: "#081414",
  lime: "#0A110C",
  black: "#0A0A0B",
};

export type ThemeTransitionOrigin =
  | { x: number; y: number }
  | HTMLElement
  | null
  | undefined;

interface CapacitorWindow {
  Capacitor?: {
    Plugins?: {
      StatusBar?: {
        setStyle?: (opts: { style: "DARK" | "LIGHT" }) => Promise<void> | void;
        setBackgroundColor?: (opts: { color: string }) => Promise<void> | void;
      };
      NavigationBar?: {
        setNavigationBarColor?: (opts: {
          color: string;
          darkButtons?: boolean;
        }) => Promise<void> | void;
      };
    };
  };
}

let fallbackTimer: number | null = null;

export function syncNativeThemeShell(
  resolved: "light" | "dark",
  accentId?: string | null
): void {
  if (typeof document === "undefined") return;

  const root = document.documentElement;
  root.style.colorScheme = resolved;

  const activeAccent = accentId || root.dataset.accent || "tangerine";
  const themeColor =
    resolved === "dark"
      ? DARK_ACCENT_PAPER_HEX[activeAccent] || THEME_HEX.dark
      : THEME_HEX.light;
  let metaTheme = document.querySelector<HTMLMetaElement>(
    'meta[name="theme-color"]'
  );
  if (!metaTheme) {
    metaTheme = document.createElement("meta");
    metaTheme.setAttribute("name", "theme-color");
    document.head.appendChild(metaTheme);
  }
  metaTheme.setAttribute("content", themeColor);

  const metaStatusBar = document.querySelector<HTMLMetaElement>(
    'meta[name="apple-mobile-web-app-status-bar-style"]'
  );
  if (metaStatusBar) {
    metaStatusBar.setAttribute(
      "content",
      resolved === "dark" ? "black-translucent" : "default"
    );
  }

  if (typeof window === "undefined") return;
  const plugins = (window as unknown as CapacitorWindow).Capacitor?.Plugins;
  if (!plugins) return;

  try {
    const res = plugins.StatusBar?.setStyle?.({
      style: resolved === "dark" ? "DARK" : "LIGHT",
    });
    if (res && typeof res.catch === "function") res.catch(() => {});
  } catch {
    // Ignore unsupported native plugin calls
  }

  try {
    const res = plugins.StatusBar?.setBackgroundColor?.({ color: themeColor });
    if (res && typeof res.catch === "function") res.catch(() => {});
  } catch {
    // Ignore unsupported native plugin calls
  }

  try {
    const res = plugins.NavigationBar?.setNavigationBarColor?.({
      color: themeColor,
      darkButtons: resolved !== "dark",
    });
    if (res && typeof res.catch === "function") res.catch(() => {});
  } catch {
    // Ignore unsupported native plugin calls
  }
}

export function runThemeTransition(
  applyFn: () => void,
  origin?: ThemeTransitionOrigin
): void {
  void origin;
  if (typeof document === "undefined" || typeof window === "undefined") {
    applyFn();
    return;
  }

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    applyFn();
    return;
  }

  if (typeof document.startViewTransition === "function") {
    document.startViewTransition(() => {
      flushSync(applyFn);
    });
    return;
  }

  const root = document.documentElement;
  if (fallbackTimer !== null) {
    window.clearTimeout(fallbackTimer);
    fallbackTimer = null;
  }
  root.classList.add("theme-animating");
  applyFn();
  fallbackTimer = window.setTimeout(() => {
    root.classList.remove("theme-animating");
    fallbackTimer = null;
  }, 260);
}
