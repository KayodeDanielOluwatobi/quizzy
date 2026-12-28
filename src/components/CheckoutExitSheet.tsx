"use client";

import { AnimatePresence, motion } from "framer-motion";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight01Icon, Cancel01Icon } from "@hugeicons/core-free-icons";
import { triggerHaptic } from "@/lib/haptics";

export type CheckoutExitReason =
  | "sending_soon"
  | "sponsor"
  | "card_ussd"
  | "price"
  | "not_now";

interface CheckoutExitSheetProps {
  open: boolean;
  expiresClock?: string;
  hapticsOn?: boolean;
  onPick: (reason: CheckoutExitReason) => void;
  onDismiss: () => void;
}

const EXIT_OPTIONS: readonly { reason: CheckoutExitReason; label: string }[] = [
  { reason: "sending_soon", label: "I've copied the account, sending soon" },
  { reason: "sponsor", label: "Someone else is helping me pay" },
  { reason: "card_ussd", label: "I'd rather use card, USSD or OPay" },
  { reason: "price", label: "Price feels a bit high right now" },
  { reason: "not_now", label: "Just checking things out for now" },
] as const;

export function CheckoutExitSheet({
  open,
  expiresClock,
  hapticsOn = true,
  onPick,
  onDismiss,
}: CheckoutExitSheetProps) {
  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center"
          role="dialog"
          aria-modal="true"
          aria-label="Checkout feedback"
        >
          <motion.button
            type="button"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            aria-label="Dismiss feedback"
            onClick={() => {
              triggerHaptic("tap", hapticsOn);
              onDismiss();
            }}
            className="absolute inset-0 bg-black/50 backdrop-blur-[2px]"
          />

          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", stiffness: 360, damping: 34 }}
            className="relative z-10 w-full max-w-md rounded-t-[28px] border-t border-hairline bg-surface-raised px-5 pt-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl"
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-hairline" />

            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-extrabold text-ink">
                  Changed your mind?
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-muted-ink">
                  Tap one so we can help. Your transfer account stays active
                  {expiresClock ? ` until ${expiresClock}` : ""} if you still
                  want to pay.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic("tap", hapticsOn);
                  onDismiss();
                }}
                aria-label="Close"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-hairline bg-surface text-ink transition-transform active:scale-95"
              >
                <HugeiconsIcon icon={Cancel01Icon} size={18} />
              </button>
            </div>

            <div className="mt-4 space-y-2">
              {EXIT_OPTIONS.map((opt) => (
                <button
                  key={opt.reason}
                  type="button"
                  onClick={() => {
                    triggerHaptic("tap", hapticsOn);
                    onPick(opt.reason);
                  }}
                  className="flex w-full items-center justify-between gap-3 rounded-[16px] border border-hairline bg-surface px-4 py-3.5 text-left text-[13.5px] font-bold text-ink transition-colors hover:border-accent/50 hover:bg-accent-tint/40 active:scale-[0.99]"
                >
                  <span>{opt.label}</span>
                  <HugeiconsIcon
                    icon={ArrowRight01Icon}
                    size={16}
                    className="shrink-0 text-muted-ink"
                  />
                </button>
              ))}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
