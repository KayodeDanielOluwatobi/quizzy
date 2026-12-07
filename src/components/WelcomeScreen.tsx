"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  HelpCircleIcon,
  Loading03Icon,
  SparklesIcon,
  Layers01Icon,
  Cancel01Icon,
} from "@hugeicons/core-free-icons";
import { BrandMark } from "@/components/BrandMark";
import { ChemText } from "@/components/ChemText";
import { CHOWDECK_GREETINGS, APP_TAGLINE } from "@/lib/brand";
import { useAuth } from "@/components/AuthProvider";

function GoogleIcon() {
  return (
    <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
      />
    </svg>
  );
}

export function WelcomeScreen() {
  const { signInWithGoogle, authError } = useAuth();
  const [signingIn, setSigningIn] = useState(false);
  const [greetingIndex, setGreetingIndex] = useState(0);
  const [showWhySheet, setShowWhySheet] = useState(false);

  useEffect(() => {
    const id = setInterval(() => {
      setGreetingIndex((prev) => (prev + 1) % CHOWDECK_GREETINGS.length);
    }, 3400);
    return () => clearInterval(id);
  }, []);

  const handleSignIn = async () => {
    setSigningIn(true);
    await signInWithGoogle();
    setSigningIn(false);
  };

  return (
    <div className="relative flex min-h-[100dvh] flex-col justify-between overflow-hidden bg-[#1C1B19] text-white">
      {/* Ambient radial tangerine glow behind floating cards */}
      <div
        className="pointer-events-none absolute top-[18%] left-1/2 h-[340px] w-[340px] -translate-x-1/2 rounded-full blur-[88px] opacity-80"
        style={{
          background:
            "radial-gradient(circle, rgba(255,106,43,0.68) 0%, rgba(255,106,43,0.12) 60%, transparent 100%)",
        }}
        aria-hidden="true"
      />

      {/* Top Header */}
      <header className="relative z-10 mx-auto flex w-full max-w-md items-center justify-between px-5 pt-6">
        <BrandMark tone="light" />
        <button
          type="button"
          onClick={() => setShowWhySheet(true)}
          aria-label="Learn how Quizzy works"
          className="glass-dark inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-white/90 transition-transform active:scale-[0.97]"
        >
          <HugeiconsIcon icon={HelpCircleIcon} size={15} />
          <span>Help</span>
        </button>
      </header>

      {/* Center: Floating Telegram-style Glass Question Cards */}
      <div className="relative z-10 mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-5 py-6">
        <div className="relative mx-auto mb-10 h-[215px] w-full max-w-[330px]">
          {/* Back tilted card */}
          <motion.div
            initial={{ opacity: 0, y: 20, rotate: -6 }}
            animate={{ opacity: 1, y: 0, rotate: -4 }}
            transition={{ type: "spring", stiffness: 260, damping: 24 }}
            className="glass-dark absolute top-0 left-0 right-4 rounded-[20px] p-4 shadow-2xl"
          >
            <p className="text-[11px] font-semibold tracking-wide text-white/65">
              BCH 301 · Glycolysis
            </p>
            <p className="mt-1.5 font-display text-[17px] font-bold leading-snug text-white">
              Which enzyme converts glucose (C6H12O6) to glucose 6-phosphate?
            </p>
          </motion.div>

          {/* Front tilted card */}
          <motion.div
            initial={{ opacity: 0, y: 26, rotate: 4 }}
            animate={{ opacity: 1, y: 0, rotate: 2.2 }}
            transition={{
              delay: 0.08,
              type: "spring",
              stiffness: 260,
              damping: 24,
            }}
            className="glass-dark absolute bottom-0 left-5 right-0 rounded-[20px] p-4 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-semibold tracking-wide text-white/70">
                EEE 301 · Circuits
              </p>
              <span className="rounded-full bg-[var(--brand)] px-2.5 py-0.5 text-[10px] font-bold text-[#1C1B19]">
                Correct
              </span>
            </div>
            <p className="mt-1.5 font-display text-[17px] font-bold leading-snug text-white">
              Which law sums currents at a node to zero?
            </p>
          </motion.div>
        </div>

        {/* Rotating Chowdeck-style warm greeting */}
        <div className="mb-3 h-6 overflow-hidden">
          <AnimatePresence mode="wait">
            <motion.p
              key={CHOWDECK_GREETINGS[greetingIndex].lang}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.28 }}
              className="text-xs font-semibold tracking-wide text-[var(--brand)]"
            >
              {CHOWDECK_GREETINGS[greetingIndex].text}
            </motion.p>
          </AnimatePresence>
        </div>

        {/* Display Headline */}
        <h1 className="font-display text-[38px] font-extrabold leading-[1.06] tracking-tight text-white">
          <ChemText text={APP_TAGLINE} />
        </h1>
        <p className="mt-3 text-[15px] leading-relaxed text-white/70">
          Questions made for your school, faculty and department.
        </p>
      </div>

      {/* Bottom Actions */}
      <footer className="relative z-10 mx-auto w-full max-w-md space-y-3 px-5 pb-8">
        {authError && (
          <div className="rounded-2xl border border-red-400/40 bg-red-500/15 px-4 py-3 text-xs text-red-200">
            {authError}
          </div>
        )}

        <div className="glass-dark flex items-center justify-between gap-3 rounded-full py-2 pl-4 pr-2">
          <span className="text-xs font-medium text-white/90">
            Free for FUTA students
          </span>
          <button
            type="button"
            onClick={() => setShowWhySheet(true)}
            className="rounded-full bg-white px-4 py-1.5 text-xs font-bold text-[#1C1B19] transition-transform active:scale-[0.97]"
          >
            See why
          </button>
        </div>

        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          transition={{ type: "spring", stiffness: 300, damping: 25 }}
          onClick={handleSignIn}
          disabled={signingIn}
          className="flex w-full items-center justify-center gap-3 rounded-full bg-[var(--brand)] px-6 py-4 text-[15px] font-bold text-[#1C1B19] shadow-lg transition-opacity hover:opacity-95 disabled:opacity-60"
        >
          {signingIn ? (
            <HugeiconsIcon
              icon={Loading03Icon}
              size={20}
              className="animate-spin"
            />
          ) : (
            <GoogleIcon />
          )}
          <span>Continue with Google</span>
        </motion.button>
      </footer>

      {/* "See why" Bottom Sheet */}
      <AnimatePresence>
        {showWhySheet && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowWhySheet(false)}
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-[2px]"
          >
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-t-[26px] bg-paper p-6 text-ink shadow-2xl"
            >
              <div className="mx-auto mb-4 h-1.5 w-11 rounded-full bg-ink/15" />
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-display text-xl font-bold">
                  Why students love Quizzy
                </h2>
                <button
                  type="button"
                  onClick={() => setShowWhySheet(false)}
                  aria-label="Close"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-chip text-ink"
                >
                  <HugeiconsIcon icon={Cancel01Icon} size={16} />
                </button>
              </div>

              <div className="space-y-3">
                <div className="flex items-start gap-3 rounded-[16px] bg-surface p-4 border border-hairline">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent-tint text-ink">
                    <HugeiconsIcon icon={SparklesIcon} size={18} />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-ink">
                      Built for your campus
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-muted-ink">
                      Courses, past question references, and warm study notes
                      tailored to your school and department.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 rounded-[16px] bg-surface p-4 border border-hairline">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent-tint text-ink">
                    <HugeiconsIcon icon={Layers01Icon} size={18} />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-ink">
                      Made to actually teach
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-muted-ink">
                      Stacked learning order, exact PDF page citations, and key
                      takeaways worth jotting down.
                    </p>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowWhySheet(false)}
                className="mt-5 w-full rounded-full bg-ink py-3.5 text-sm font-bold text-white"
              >
                Got it
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
