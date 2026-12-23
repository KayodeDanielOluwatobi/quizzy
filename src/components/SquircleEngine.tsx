"use client";

import { useEffect } from "react";
import { getSvgPath } from "figma-squircle";

const SMOOTHING = 0.6;
const READY_ATTR = "data-sq-ready";

interface SquircleState {
  radiusValue: number;
  radiusIsPercent: boolean;
  smoothing: number;
  borderWidth: number;
  borderColor: string;
  borderStyle: string;
  lastWidth?: number;
  lastHeight?: number;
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
  if (cs.position === "static") {
    el.style.position = "relative";
  }
  const rawRadius = cs.borderTopLeftRadius.trim();
  const radiusIsPercent = rawRadius.endsWith("%");
  const radiusValue = parseFloat(rawRadius) || 0;
  if (radiusIsPercent ? radiusValue <= 0 : radiusValue < 4) {
    stateMap.delete(el);
    return null;
  }
  const rawSmooth = el.getAttribute("data-squircle");
  const parsedSmooth = rawSmooth ? parseFloat(rawSmooth) : NaN;
  const smoothing =
    Number.isFinite(parsedSmooth) && parsedSmooth > 0 && parsedSmooth <= 1
      ? parsedSmooth
      : SMOOTHING;
  const state: SquircleState = {
    radiusValue,
    radiusIsPercent,
    smoothing,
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

function applySquircle(
  el: HTMLElement,
  forceStyleRead = false,
  knownSize?: { width: number; height: number }
) {
  const state = readState(el, forceStyleRead);
  if (!state) return;

  let rawW: number;
  let rawH: number;
  if (knownSize && knownSize.width > 0 && knownSize.height > 0) {
    rawW = knownSize.width;
    rawH = knownSize.height;
  } else {
    const cs = getComputedStyle(el);
    const parsedW = parseFloat(cs.width);
    const parsedH = parseFloat(cs.height);
    rawW =
      cs.boxSizing === "border-box" && parsedW > 0 ? parsedW : el.offsetWidth;
    rawH =
      cs.boxSizing === "border-box" && parsedH > 0 ? parsedH : el.offsetHeight;
  }
  const width = Math.round(rawW * 100) / 100;
  const height = Math.round(rawH * 100) / 100;
  if (width < 8 || height < 8) return;

  if (
    !forceStyleRead &&
    state.lastWidth === width &&
    state.lastHeight === height &&
    el.hasAttribute(READY_ATTR)
  ) {
    return;
  }
  state.lastWidth = width;
  state.lastHeight = height;

  const resolvedRadius = state.radiusIsPercent
    ? (state.radiusValue / 100) * Math.min(width, height)
    : state.radiusValue;
  const radius = Math.min(resolvedRadius, width / 2, height / 2);
  const clip = getSvgPath({
    width,
    height,
    cornerRadius: radius,
    cornerSmoothing: state.smoothing,
  })
    .replace(/\s+/g, " ")
    .trim();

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
  if (!el.hasAttribute(READY_ATTR)) {
    el.setAttribute(READY_ATTR, "");
  }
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
        const box = entry.borderBoxSize?.[0];
        const knownSize =
          box && box.inlineSize > 0 && box.blockSize > 0
            ? { width: box.inlineSize, height: box.blockSize }
            : undefined;
        applySquircle(entry.target as HTMLElement, false, knownSize);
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
