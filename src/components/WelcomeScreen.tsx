"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Script from "next/script";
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

interface GoogleCredentialResponse {
  credential?: string;
}

interface GoogleAccountsId {
  initialize: (config: {
    client_id: string;
    callback: (response: GoogleCredentialResponse) => void;
    nonce?: string;
    use_fedcm_for_prompt?: boolean;
  }) => void;
  renderButton: (
    parent: HTMLElement,
    options: {
      theme?: "outline" | "filled_blue" | "filled_black";
      size?: "large" | "medium" | "small";
      shape?: "rectangular" | "pill" | "circle" | "square";
      text?: "signin_with" | "signup_with" | "continue_with" | "signin";
      width?: number;
      logo_alignment?: "left" | "center";
    }
  ) => void;
}

function getGoogleId(): GoogleAccountsId | undefined {
  if (typeof window === "undefined") return undefined;
  const g = (
    window as unknown as { google?: { accounts?: { id?: GoogleAccountsId } } }
  ).google;
  return g?.accounts?.id;
}

async function generateNoncePair(): Promise<{
  nonce: string;
  hashedNonce: string;
} | null> {
  if (typeof window === "undefined" || !window.crypto?.subtle) {
    return null;
  }
  const bytes = new Uint8Array(24);
  window.crypto.getRandomValues(bytes);
  const nonce = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join(
    ""
  );
  const encoded = new TextEncoder().encode(nonce);
  const hashBuffer = await window.crypto.subtle.digest("SHA-256", encoded);
  const hashedNonce = Array.from(new Uint8Array(hashBuffer), (b) =>
    b.toString(16).padStart(2, "0")
  ).join("");
  return { nonce, hashedNonce };
}

const WHEEL_LINES: GreetingLine[] = [
  { id: "igbo", lead: "Ị gụrụ akwụkwọ", highlight: "taa?" },
  { id: "hausa", lead: "Ka yi karatu", highlight: "yau?" },
  { id: "english", lead: "Have you read", highlight: "today?" },
  { id: "pidgin", lead: "You don read", highlight: "today?" },
  { id: "yoruba", lead: "Ṣé o ti kàwé", highlight: "lónìí?" },
  { id: "chinese", lead: "你今天读书了", highlight: "吗？" },
  { id: "korean", lead: "오늘 공부", highlight: "했어요?" },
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
  const { signInWithGoogle, signInWithGoogleIdToken, authError } = useAuth();
  const [signingIn, setSigningIn] = useState(false);
  // Start centered on English ("Have you read today?") at index 2
  const [activeIdx, setActiveIdx] = useState(2);

  const googleBtnRef = useRef<HTMLDivElement | null>(null);
  const btnWrapRef = useRef<HTMLDivElement | null>(null);
  const nonceRef = useRef<string | undefined>(undefined);
  const mountedRef = useRef(true);

  const googleClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim() || "";

  useEffect(() => {
    mountedRef.current = true;
    const id = setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % WHEEL_LINES.length);
    }, 2800);
    return () => {
      mountedRef.current = false;
      clearInterval(id);
    };
  }, []);

  const initGoogleIdentity = useCallback(async () => {
    if (!googleClientId) return;
    const googleId = getGoogleId();
    if (!googleId || !googleBtnRef.current) return;

    const pair = await generateNoncePair();
    if (!pair || !mountedRef.current || !googleBtnRef.current) return;

    nonceRef.current = pair.nonce;

    googleId.initialize({
      client_id: googleClientId,
      nonce: pair.hashedNonce,
      use_fedcm_for_prompt: true,
      callback: async (response: GoogleCredentialResponse) => {
        if (!response.credential) {
          await signInWithGoogle();
          return;
        }
        setSigningIn(true);
        const ok = await signInWithGoogleIdToken(
          response.credential,
          nonceRef.current
        );
        if (!ok && mountedRef.current) {
          setSigningIn(false);
        }
      },
    });

    const containerWidth = btnWrapRef.current?.clientWidth || 360;
    const clampedWidth = Math.min(Math.max(Math.round(containerWidth), 220), 400);

    googleBtnRef.current.innerHTML = "";
    googleId.renderButton(googleBtnRef.current, {
      theme: "filled_black",
      size: "large",
      shape: "pill",
      text: "continue_with",
      width: clampedWidth,
      logo_alignment: "center",
    });

    googleBtnRef.current.style.pointerEvents = "auto";
  }, [googleClientId, signInWithGoogle, signInWithGoogleIdToken]);

  const handleFallbackSignIn = async () => {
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
      {googleClientId && (
        <Script
          src="https://accounts.google.com/gsi/client"
          strategy="afterInteractive"
          onReady={() => {
            void initGoogleIdentity();
          }}
        />
      )}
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

      {/* Centerpiece: Animated 7-Language Left-Curved Wheel */}
      <main className="relative z-10 mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-6 py-6">
        <div className="space-y-2" aria-live="polite">
          {slots.map(({ offset, line }) => {
            const isCenter = offset === 0;
            const isNear = Math.abs(offset) === 1;
            const arcX = isCenter ? 0 : isNear ? 18 : 42;
            const arcRotate =
              offset === 0
                ? 0
                : offset === -1
                  ? -3.5
                  : offset === 1
                    ? 3.5
                    : offset === -2
                      ? -7.5
                      : 7.5;

            return (
              <motion.div
                key={line.id}
                layout
                initial={false}
                animate={{
                  x: arcX,
                  rotate: arcRotate,
                  opacity: isCenter ? 1 : isNear ? 0.5 : 0.22,
                  scale: isCenter ? 1 : isNear ? 0.96 : 0.92,
                }}
                transition={{
                  duration: 0.52,
                  ease: [0.22, 1, 0.36, 1],
                  layout: { duration: 0.52, ease: [0.22, 1, 0.36, 1] },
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

        <div
          ref={btnWrapRef}
          className="relative w-full overflow-hidden rounded-full"
        >
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            transition={{ type: "spring", stiffness: 300, damping: 25 }}
            onClick={handleFallbackSignIn}
            disabled={signingIn}
            className="flex w-full items-center justify-center gap-3 rounded-full bg-ink px-6 py-4 text-[15px] font-bold text-paper shadow-sm transition-opacity hover:opacity-95 disabled:opacity-60"
          >
            {signingIn ? (
              <HugeiconsIcon
                icon={Loading03Icon}
                size={20}
                className="animate-spin text-paper"
              />
            ) : (
              <GoogleIcon />
            )}
            <span>Continue with Google</span>
          </motion.button>

          {googleClientId && !signingIn && (
            <div
              ref={googleBtnRef}
              aria-hidden="true"
              style={{ pointerEvents: "none" }}
              className="absolute inset-0 z-10 flex items-center justify-center overflow-hidden rounded-full opacity-[0.001] scale-y-[1.45] scale-x-[1.15]"
            />
          )}
        </div>

        <p className="text-center text-[11px] text-muted-ink">
          By continuing you agree to the{" "}
          <Link
            href="/terms"
            className="font-semibold text-ink underline underline-offset-2"
          >
            Terms
          </Link>{" "}
          and{" "}
          <Link
            href="/privacy"
            className="font-semibold text-ink underline underline-offset-2"
          >
            Privacy Policy
          </Link>
        </p>
      </footer>
    </div>
  );
}
