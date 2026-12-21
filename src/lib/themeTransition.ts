import { flushSync } from "react-dom";

export const THEME_HEX = {
  light: "#F4F1EC",
  dark: "#14130F",
} as const;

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

export function syncNativeThemeShell(resolved: "light" | "dark"): void {
  if (typeof document === "undefined") return;

  const root = document.documentElement;
  root.style.colorScheme = resolved;

  const themeColor = THEME_HEX[resolved];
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
  if (typeof document === "undefined" || typeof window === "undefined") {
    applyFn();
    return;
  }

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    applyFn();
    return;
  }

  if (typeof document.startViewTransition === "function") {
    let x = window.innerWidth / 2;
    let y = window.innerHeight / 2;

    if (origin instanceof HTMLElement) {
      const rect = origin.getBoundingClientRect();
      x = rect.left + rect.width / 2;
      y = rect.top + rect.height / 2;
    } else if (origin && typeof origin.x === "number" && typeof origin.y === "number") {
      x = origin.x;
      y = origin.y;
    }

    const maxRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    const transition = document.startViewTransition(() => {
      flushSync(applyFn);
    });

    transition.ready
      .then(() => {
        document.documentElement.animate(
          {
            clipPath: [
              `circle(0px at ${x}px ${y}px)`,
              `circle(${maxRadius}px at ${x}px ${y}px)`,
            ],
          },
          {
            duration: 460,
            easing: "cubic-bezier(0.22, 1, 0.36, 1)",
            pseudoElement: "::view-transition-new(root)",
          }
        );
      })
      .catch(() => {
        // Ignore aborted or interrupted view transitions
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
