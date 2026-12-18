"use client";

import { motion } from "framer-motion";
import { triggerHaptic } from "@/lib/haptics";

interface WhatsAppBubbleProps {
  href: string;
  hapticsEnabled: boolean;
}

export function WhatsAppBubble({ href, hapticsEnabled }: WhatsAppBubbleProps) {
  return (
    <div className="fixed bottom-[86px] right-[max(1rem,calc(50%-14rem+1.25rem))] z-20">
      <div className="relative flex items-center justify-end">
        <motion.span
          aria-hidden="true"
          initial={{ opacity: 0.55, scale: 0.96 }}
          animate={{ opacity: 0, scale: 1.4 }}
          transition={{ duration: 1.2, ease: "easeOut", repeat: 1 }}
          className="pointer-events-none absolute inset-0 rounded-full bg-[#25D366]/45"
        />

        <motion.a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Talk to us on WhatsApp"
          onClick={() => triggerHaptic("tap", hapticsEnabled)}
          initial={{ opacity: 0, scale: 0.85, y: 8 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.85, y: 8 }}
          whileTap={{ scale: 0.94 }}
          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="relative flex h-12 select-none items-center gap-2 rounded-full border border-white/12 bg-ink pl-2 pr-4 text-paper shadow-lg transition-transform hover:scale-[1.03]"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#25D366]">
            <svg
              width="17"
              height="17"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
              className="shrink-0"
            >
              <path
                d="M20.52 3.48A11.86 11.86 0 0 0 12.06 0C5.47 0 .1 5.37.1 11.96c0 2.11.55 4.17 1.6 5.98L0 24l6.22-1.63a11.93 11.93 0 0 0 5.84 1.49h.01c6.59 0 11.96-5.37 11.96-11.96 0-3.2-1.25-6.2-3.51-8.42ZM12.07 21.84h-.01a9.9 9.9 0 0 1-5.05-1.38l-.36-.22-3.69.97.99-3.6-.24-.37a9.9 9.9 0 0 1-1.52-5.28c0-5.47 4.45-9.92 9.93-9.92 2.65 0 5.14 1.03 7.01 2.91a9.86 9.86 0 0 1 2.9 7.02c0 5.47-4.45 9.92-9.96 9.87Zm5.44-7.43c-.3-.15-1.76-.87-2.04-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.07-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.22 3.08.15.2 2.1 3.21 5.09 4.5.71.31 1.27.49 1.7.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.12-.27-.2-.57-.35Z"
                fill="#FFFFFF"
              />
            </svg>
          </span>
          <span className="whitespace-nowrap text-xs font-extrabold tracking-tight">
            Talk to us
          </span>
        </motion.a>
      </div>
    </div>
  );
}
