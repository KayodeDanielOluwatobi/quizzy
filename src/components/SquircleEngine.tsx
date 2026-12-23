"use client";

import { useEffect } from "react";
import { getSvgPath } from "figma-squircle";

const SMOOTHING = 0.6;
const READY_ATTR = "data-sq-ready";

interface SquircleState {
  radius: number;
  borderWidth: number;
  borderColor: string;
  borderStyle: string;
}

const stateMap = new WeakMap<HTMLElement, SquircleState>();

function readState(
  el: HTMLElement,
  forceRefresh = false
): SquircleState | null {
  if (!forceRefresh) {
    const cached = stateMap.get(el);
    if (cached) return cached;
  }
  if (el.hasAttribute(READY_ATTR)) {
    el.removeAttribute(READY_ATTR);
  }
  const cs = getComputedStyle(el);
  const radius = parseFloat(cs.borderTopLeftRadius) || 0;
  if (radius < 4) {
    stateMap.delete(el);
    return null;
  }
  const state: SquircleState = {
    radius,
    borderWidth: parseFloat(cs.borderTopWidth) || 0,
    borderColor: cs.borderTopColor,
    borderStyle: cs.borderTopStyle,
  };
  stateMap.set(el, state);
  return state;
}

function ringDataUri(
  width: number,
  height: number,
  clipPathD: string,
  borderWidth: number,
  color: string,
  borderStyle: string
): string {
  const dash = borderStyle === "dashed" ? ' stroke-dasharray="5 4"' : "";
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">` +
    `<path d="${clipPathD}" fill="none" stroke="${color}" stroke-width="${borderWidth * 2}"${dash}/></svg>`;
  return `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`;
}

function applySquircle(el: HTMLElement, forceStyleRead = false) {
  const state = readState(el, forceStyleRead);
  if (!state) return;

  const cs = getComputedStyle(el);
  const parsedW = parseFloat(cs.width);
  const parsedH = parseFloat(cs.height);
  const rawW =
    cs.boxSizing === "border-box" && parsedW > 0 ? parsedW : el.offsetWidth;
  const rawH =
    cs.boxSizing === "border-box" && parsedH > 0 ? parsedH : el.offsetHeight;
  const width = Math.round(rawW * 100) / 100;
  const height = Math.round(rawH * 100) / 100;
  if (width < 8 || height < 8) return;

  const radius = Math.min(state.radius, width / 2, height / 2);
  const clip = getSvgPath({
    width,
    height,
    cornerRadius: radius,
    cornerSmoothing: SMOOTHING,
  })
    .replace(/\s+/g, " ")
    .trim();

  if (cs.position === "static") {
    el.style.position = "relative";
  }
  el.style.setProperty("--sq-bw", `${state.borderWidth}px`);
  el.style.setProperty("--sq-clip", `path('${clip}')`);
  el.style.setProperty(
    "--sq-ring",
    state.borderWidth > 0 && state.borderStyle !== "none"
      ? ringDataUri(
          width,
          height,
          clip,
          state.borderWidth,
          state.borderColor,
          state.borderStyle
        )
      : "none"
  );
  el.setAttribute(READY_ATTR, "");
}

function refreshColors(els: Iterable<HTMLElement>) {
  for (const el of els) {
    if (!el.hasAttribute(READY_ATTR)) continue;
    applySquircle(el, true);
  }
}

/**
 * Applies true iOS continuous corners (figma-squircle) to every element that
 * carries the `data-squircle` attribute. CSS rounded corners remain as the
 * instant fallback before measurement.
 */
export function SquircleEngine() {
  useEffect(() => {
    const tracked = new Set<HTMLElement>();

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        applySquircle(entry.target as HTMLElement);
      }
    });

    const track = (el: HTMLElement) => {
      if (tracked.has(el)) return;
      tracked.add(el);
      ro.observe(el);
      applySquircle(el);
    };

    const scan = (root: ParentNode) => {
      if (root instanceof HTMLElement && root.matches("[data-squircle]")) {
        track(root);
      }
      root.querySelectorAll<HTMLElement>("[data-squircle]").forEach(track);
    };

    const initRaf = requestAnimationFrame(() => scan(document));

    const mo = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.type === "attributes") {
          const target = m.target;
          if (target instanceof HTMLElement && target.matches("[data-squircle]")) {
            if (!tracked.has(target)) {
              track(target);
            } else {
              applySquircle(target, true);
            }
          }
          continue;
        }
        m.addedNodes.forEach((node) => {
          if (node instanceof HTMLElement) scan(node);
        });
        m.removedNodes.forEach((node) => {
          if (!(node instanceof HTMLElement)) return;
          for (const el of Array.from(tracked)) {
            if (!el.isConnected) {
              tracked.delete(el);
              ro.unobserve(el);
            }
          }
        });
      }
    });
    mo.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["class"],
    });

    const themeObserver = new MutationObserver(() => {
      requestAnimationFrame(() => refreshColors(tracked));
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme", "data-accent"],
    });

    return () => {
      cancelAnimationFrame(initRaf);
      ro.disconnect();
      mo.disconnect();
      themeObserver.disconnect();
    };
  }, []);

  return null;
}
