"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { triggerHaptic } from "@/lib/haptics";

export type WhatsAppVariant = "1" | "2" | "3";

export const WA_VARIANT_LABELS: Record<WhatsAppVariant, string> = {
  "1": "Option 1: Expandable green pill",
  "2": "Option 2: Solid circle + Home banner",
  "3": "Option 3: High-contrast pill + pulse",
};

interface WhatsAppBubbleProps {
  href: string;
  hapticsEnabled: boolean;
  variant: WhatsAppVariant;
  variantNonce: number;
  onCycleVariant: () => WhatsAppVariant;
}

function WhatsAppGlyph({
  size = 22,
  color = "#FFFFFF",
}: {
  size?: number;
  color?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <path
        d="M20.52 3.48A11.86 11.86 0 0 0 12.06 0C5.47 0 .1 5.37.1 11.96c0 2.11.55 4.17 1.6 5.98L0 24l6.22-1.63a11.93 11.93 0 0 0 5.84 1.49h.01c6.59 0 11.96-5.37 11.96-11.96 0-3.2-1.25-6.2-3.51-8.42ZM12.07 21.84h-.01a9.9 9.9 0 0 1-5.05-1.38l-.36-.22-3.69.97.99-3.6-.24-.37a9.9 9.9 0 0 1-1.52-5.28c0-5.47 4.45-9.92 9.93-9.92 2.65 0 5.14 1.03 7.01 2.91a9.86 9.86 0 0 1 2.9 7.02c0 5.47-4.45 9.92-9.96 9.87Zm5.44-7.43c-.3-.15-1.76-.87-2.04-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.07-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.22 3.08.15.2 2.1 3.21 5.09 4.5.71.31 1.27.49 1.7.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.12-.27-.2-.57-.35Z"
        fill={color}
      />
    </svg>
  );
}

export function WhatsAppBubble({
  href,
  hapticsEnabled,
  variant,
  variantNonce,
  onCycleVariant,
}: WhatsAppBubbleProps) {
  const [hovered, setHovered] = useState(false);
  const [collapsedCycleKey, setCollapsedCycleKey] = useState<string | null>(
    null
  );
  const [toastLabel, setToastLabel] = useState<string | null>(null);

  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const suppressClickRef = useRef(false);

  const currentCycleKey = `${variant}-${variantNonce}`;
  const isVariant1Expanded =
    variant === "1" && (hovered || collapsedCycleKey !== currentCycleKey);

  useEffect(() => {
    if (variant !== "1") return;
    const key = `${variant}-${variantNonce}`;
    const timer = setTimeout(() => {
      setCollapsedCycleKey(key);
    }, 4500);
    return () => clearTimeout(timer);
  }, [variant, variantNonce]);

  useEffect(() => {
    return () => {
      if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const clearLongPress = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLAnchorElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    clearLongPress();
    longPressTimerRef.current = setTimeout(() => {
      longPressTimerRef.current = null;
      suppressClickRef.current = true;
      triggerHaptic("correct", hapticsEnabled);
      const next = onCycleVariant();
      setToastLabel(WA_VARIANT_LABELS[next]);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      toastTimerRef.current = setTimeout(() => {
        setToastLabel(null);
      }, 2600);
    }, 5000);
  };

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (suppressClickRef.current) {
      e.preventDefault();
      suppressClickRef.current = false;
      return;
    }
    triggerHaptic("tap", hapticsEnabled);
  };

  return (
    <div className="fixed bottom-[86px] right-[max(1rem,calc(50%-14rem+1.25rem))] z-20 flex flex-col items-end gap-2">
      <AnimatePresence>
        {toastLabel && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.95 }}
            transition={{ duration: 0.16 }}
            className="pointer-events-none whitespace-nowrap rounded-full border border-white/15 bg-ink px-3 py-1.5 text-[11px] font-bold text-paper shadow-lg"
          >
            {toastLabel}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="relative flex items-center justify-end">
        {variant === "3" && (
          <motion.span
            key={`pulse-${variantNonce}`}
            aria-hidden="true"
            initial={{ opacity: 0.55, scale: 0.96 }}
            animate={{ opacity: 0, scale: 1.4 }}
            transition={{ duration: 1.2, ease: "easeOut", repeat: 1 }}
            className="pointer-events-none absolute inset-0 rounded-full bg-[#25D366]/45"
          />
        )}

        <motion.a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Request on WhatsApp"
          onPointerDown={handlePointerDown}
          onPointerUp={clearLongPress}
          onPointerLeave={() => {
            clearLongPress();
            setHovered(false);
          }}
          onPointerCancel={clearLongPress}
          onPointerEnter={() => setHovered(true)}
          onContextMenu={(e) => e.preventDefault()}
          onClick={handleClick}
          initial={{ opacity: 0, scale: 0.85, y: 8 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.85, y: 8 }}
          whileTap={{ scale: 0.94 }}
          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          style={{ WebkitTouchCallout: "none" }}
          className={
            variant === "1"
              ? `select-none relative flex h-12 items-center overflow-hidden rounded-full bg-[#25D366] text-white shadow-[0_8px_24px_rgba(37,211,102,0.38)] transition-all duration-300 ${
                  isVariant1Expanded ? "gap-2 px-4" : "w-12 justify-center px-0"
                }`
              : variant === "2"
                ? "select-none relative flex h-12 w-12 items-center justify-center rounded-full bg-[#25D366] text-white shadow-[0_8px_24px_rgba(37,211,102,0.38)] transition-transform hover:scale-[1.04]"
                : "select-none relative flex h-12 items-center gap-2 rounded-full border border-white/12 bg-ink pl-2 pr-4 text-paper shadow-lg transition-transform hover:scale-[1.03]"
          }
        >
          {variant === "3" ? (
            <>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#25D366]">
                <WhatsAppGlyph size={17} color="#FFFFFF" />
              </span>
              <span className="whitespace-nowrap text-xs font-extrabold tracking-tight">
                Request
              </span>
            </>
          ) : (
            <>
              <WhatsAppGlyph size={21} color="#FFFFFF" />
              {variant === "1" && (
                <AnimatePresence initial={false}>
                  {isVariant1Expanded && (
                    <motion.span
                      key="wa-v1-label"
                      initial={{ width: 0, opacity: 0 }}
                      animate={{ width: "auto", opacity: 1 }}
                      exit={{ width: 0, opacity: 0 }}
                      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden whitespace-nowrap text-xs font-extrabold tracking-tight"
                    >
                      Request course
                    </motion.span>
                  )}
                </AnimatePresence>
              )}
            </>
          )}
        </motion.a>
      </div>
    </div>
  );
}

export function WhatsAppInlineBanner({
  href,
  hapticsEnabled,
}: {
  href: string;
  hapticsEnabled: boolean;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => triggerHaptic("tap", hapticsEnabled)}
      className="group flex items-center justify-between gap-3 rounded-[20px] border border-hairline bg-surface-raised p-4 text-left transition-all hover:border-ink/25 active:scale-[0.99]"
    >
      <div className="flex min-w-0 items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#25D366] text-white shadow-xs">
          <WhatsAppGlyph size={20} color="#FFFFFF" />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-extrabold text-ink">
            Missing a course or need help?
          </p>
          <p className="mt-0.5 text-xs text-muted-ink">
            Message us directly on WhatsApp and we&apos;ll sort it out.
          </p>
        </div>
      </div>

      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-chip text-ink transition-transform group-hover:translate-x-0.5">
        <HugeiconsIcon icon={ArrowRight01Icon} size={15} />
      </span>
    </a>
  );
}
