"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { HugeiconsIcon } from "@hugeicons/react";
import { Loading03Icon } from "@hugeicons/core-free-icons";
import { BrandMark } from "@/components/BrandMark";
import { useAuth } from "@/components/AuthProvider";

interface GreetingLine {
  id: string;
  lead: string;
  highlight: string;
}

const WHEEL_LINES: GreetingLine[] = [
  { id: "igbo", lead: "Ị gụrụ akwụkwọ", highlight: "taa?" },
  { id: "hausa", lead: "Ka yi karatu", highlight: "yau?" },
  { id: "english", lead: "Have you read", highlight: "today?" },
  { id: "pidgin", lead: "You don read", highlight: "today?" },
  { id: "yoruba", lead: "Ṣé o ti kàwé", highlight: "lónìí?" },
];

function GoogleIcon() {
  return (
    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white">
      <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" aria-hidden="true">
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
    </span>
  );
}

export function WelcomeScreen() {
  const { signInWithGoogle, authError } = useAuth();
  const [signingIn, setSigningIn] = useState(false);
  // Start centered on English ("Have you read today?") at index 2
  const [activeIdx, setActiveIdx] = useState(2);

  useEffect(() => {
    const id = setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % WHEEL_LINES.length);
    }, 2800);
    return () => clearInterval(id);
  }, []);

  const handleSignIn = async () => {
    setSigningIn(true);
    await signInWithGoogle();
    setSigningIn(false);
  };

  // Order slots relative to activeIdx: -2, -1, 0, +1, +2
  const slots = [-2, -1, 0, 1, 2].map((offset) => {
    const idx =
      (activeIdx + offset + WHEEL_LINES.length) % WHEEL_LINES.length;
    return {
      offset,
      line: WHEEL_LINES[idx],
    };
  });

  return (
    <div className="relative flex min-h-[100dvh] flex-col justify-between overflow-hidden bg-paper text-ink">
      {/* Diffused soft sunrise glow from top-right corner */}
      <div
        className="pointer-events-none absolute -top-24 -right-24 h-[380px] w-[380px] rounded-full blur-[90px] opacity-65"
        style={{
          background:
            "radial-gradient(circle, rgba(255,106,43,0.58) 0%, rgba(255,106,43,0.16) 52%, transparent 78%)",
        }}
        aria-hidden="true"
      />

      {/* Minimalist Top Header: Logo only, no Help button */}
      <header className="relative z-10 mx-auto flex w-full max-w-md items-center px-6 pt-7">
        <BrandMark tone="dark" />
      </header>

      {/* Centerpiece: Animated 5-Language Lyrics Wheel */}
      <main className="relative z-10 mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-6 py-6">
        <div className="space-y-1.5" aria-live="polite">
          {slots.map(({ offset, line }) => {
            const isCenter = offset === 0;
            const isNear = Math.abs(offset) === 1;

            return (
              <motion.div
                key={line.id}
                layout
                initial={false}
                animate={{
                  opacity: isCenter ? 1 : isNear ? 0.52 : 0.24,
                  scale: isCenter ? 1 : isNear ? 0.96 : 0.94,
                }}
                transition={{
                  type: "spring",
                  stiffness: 260,
                  damping: 26,
                }}
                style={{ originX: 0 }}
                className="select-none"
              >
                {isCenter ? (
                  <div className="py-1.5">
                    <h1 className="font-display text-[34px] sm:text-[38px] font-extrabold leading-[1.08] tracking-tight text-ink">
                      {line.lead}
                    </h1>
                    <span className="mt-1.5 inline-flex items-center rounded-[14px] bg-[var(--brand)] px-4 pb-1.5 pt-1 font-display text-[32px] sm:text-[36px] font-extrabold leading-none tracking-tight text-white shadow-xs">
                      {line.highlight}
                    </span>
                  </div>
                ) : (
                  <p className="font-display text-[21px] sm:text-[23px] font-bold leading-snug tracking-tight text-muted-ink">
                    {line.lead} {line.highlight}
                  </p>
                )}
              </motion.div>
            );
          })}
        </div>

        <p className="mt-7 max-w-[320px] text-[15px] leading-relaxed text-muted-ink">
          Learn smarter, remember deeper, and walk into every exam ready.
        </p>
      </main>

      {/* Bottom Action Area */}
      <footer className="relative z-10 mx-auto w-full max-w-md space-y-3 px-6 pb-8">
        {authError && (
          <div className="rounded-2xl border border-danger/30 bg-danger-tint px-4 py-3 text-xs font-medium text-danger">
            {authError}
          </div>
        )}

        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          transition={{ type: "spring", stiffness: 300, damping: 25 }}
          onClick={handleSignIn}
          disabled={signingIn}
          className="flex w-full items-center justify-center gap-3 rounded-full bg-ink px-6 py-4 text-[15px] font-bold text-white shadow-sm transition-opacity hover:opacity-95 disabled:opacity-60"
        >
          {signingIn ? (
            <HugeiconsIcon
              icon={Loading03Icon}
              size={20}
              className="animate-spin text-white"
            />
          ) : (
            <GoogleIcon />
          )}
          <span>Continue with Google</span>
        </motion.button>

        <p className="text-center text-[11px] text-muted-ink">
          By continuing you agree to the Terms and Privacy Policy
        </p>
      </footer>
    </div>
  );
}
