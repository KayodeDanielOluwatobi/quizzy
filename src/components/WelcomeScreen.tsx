"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import Script from "next/script";
import { AnimatePresence, motion } from "framer-motion";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowLeft02Icon,
  CheckmarkCircle02Icon,
  Loading03Icon,
  Mail01Icon,
  Moon02Icon,
  Sun03Icon,
  ViewIcon,
  ViewOffSlashIcon,
} from "@hugeicons/core-free-icons";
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

type AuthStage = "hero" | "auth";
type AuthMode = "signin" | "signup" | "magic" | "inbox";

const COUNTRY_CODES = [
  { code: "+234", flag: "NG", label: "NG +234" },
  { code: "+233", flag: "GH", label: "GH +233" },
  { code: "+44", flag: "GB", label: "UK +44" },
  { code: "+1", flag: "US", label: "US +1" },
] as const;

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
    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white shadow-[0_0_0_1px_rgba(28,27,25,0.08)]">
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

function getPasswordStrength(password: string): {
  level: 0 | 1 | 2 | 3;
  label: string;
} {
  if (!password) return { level: 0, label: "" };
  let score = 0;
  if (password.length >= 6) score += 1;
  if (password.length >= 10 || (/[A-Z]/.test(password) && /[0-9]/.test(password))) {
    score += 1;
  }
  if (/[^A-Za-z0-9]/.test(password) && password.length >= 8) {
    score += 1;
  }
  const level = Math.min(3, Math.max(1, score)) as 1 | 2 | 3;
  const label = level === 1 ? "Weak" : level === 2 ? "Good" : "Strong";
  return { level, label };
}

export function WelcomeScreen() {
  const {
    signInWithGoogle,
    signInWithGoogleIdToken,
    signUpWithEmail,
    signInWithEmail,
    sendMagicLink,
    sendPasswordReset,
    authError,
    resolvedTheme,
    applyThemePreview,
  } = useAuth();

  const [stage, setStage] = useState<AuthStage>("hero");
  const [mode, setMode] = useState<AuthMode>("signup");
  const [activeIdx, setActiveIdx] = useState(2);

  const [signingInGoogle, setSigningInGoogle] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [gsiReady, setGsiReady] = useState(false);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [countryCode, setCountryCode] = useState<string>("+234");
  const [phoneLocal, setPhoneLocal] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [localError, setLocalError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [inboxEmail, setInboxEmail] = useState("");
  const [inboxReason, setInboxReason] = useState<"signup" | "magic">("magic");

  const googleBtnRef = useRef<HTMLDivElement | null>(null);
  const btnWrapRef = useRef<HTMLDivElement | null>(null);
  const nonceRef = useRef<string | undefined>(undefined);
  const mountedRef = useRef(true);

  const googleClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim() || "";
  const passwordStrength = useMemo(() => getPasswordStrength(password), [password]);
  const displayError = localError || authError;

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
        setSigningInGoogle(true);
        const ok = await signInWithGoogleIdToken(
          response.credential,
          nonceRef.current
        );
        if (!ok && mountedRef.current) {
          setSigningInGoogle(false);
        }
      },
    });

    const containerWidth = btnWrapRef.current?.clientWidth || 340;
    const clampedWidth = Math.min(Math.max(Math.round(containerWidth), 220), 400);

    googleBtnRef.current.innerHTML = "";
    googleId.renderButton(googleBtnRef.current, {
      theme: resolvedTheme === "dark" ? "filled_black" : "outline",
      size: "large",
      shape: "pill",
      text: "continue_with",
      width: clampedWidth,
      logo_alignment: "center",
    });

    googleBtnRef.current.style.pointerEvents = "auto";
  }, [googleClientId, resolvedTheme, signInWithGoogle, signInWithGoogleIdToken]);

  useEffect(() => {
    if (!gsiReady || signingInGoogle) return;
    if (stage === "auth" && (mode === "magic" || mode === "inbox")) return;
    const id = window.setTimeout(() => {
      void initGoogleIdentity();
    }, 60);
    return () => window.clearTimeout(id);
  }, [gsiReady, stage, mode, signingInGoogle, initGoogleIdentity]);

  const handleFallbackSignIn = async () => {
    setLocalError(null);
    setNotice(null);
    setSigningInGoogle(true);
    await signInWithGoogle();
    if (mountedRef.current) {
      setSigningInGoogle(false);
    }
  };

  const openAuth = (targetMode: "signin" | "signup") => {
    setLocalError(null);
    setNotice(null);
    setMode(targetMode);
    setStage("auth");
  };

  const switchMode = (targetMode: AuthMode) => {
    setLocalError(null);
    setNotice(null);
    setMode(targetMode);
  };

  const handleThemeToggle = (e: React.MouseEvent<HTMLButtonElement>) => {
    const nextTheme = resolvedTheme === "dark" ? "light" : "dark";
    applyThemePreview(nextTheme, e.currentTarget);
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setNotice(null);

    if (!firstName.trim()) {
      setLocalError("Please enter your first name.");
      return;
    }
    if (!email.trim() || !email.includes("@")) {
      setLocalError("Please enter a valid email address.");
      return;
    }
    if (password.length < 6) {
      setLocalError("Password should be at least 6 characters.");
      return;
    }

    const cleanedPhone = phoneLocal.replace(/\s+/g, "").replace(/^0+/, "");
    const fullPhone = cleanedPhone ? `${countryCode}${cleanedPhone}` : undefined;

    setSubmitting(true);
    const res = await signUpWithEmail({
      firstName,
      lastName,
      email,
      password,
      phone: fullPhone,
    });
    if (!mountedRef.current) return;
    setSubmitting(false);

    if (!res.ok) {
      setLocalError(res.error || "Could not create your account.");
      return;
    }

    if (res.needsEmailConfirmation) {
      setInboxEmail(email.trim());
      setInboxReason("signup");
      setMode("inbox");
    }
  };

  const handleSignin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setNotice(null);

    if (!email.trim() || !email.includes("@")) {
      setLocalError("Please enter your email address.");
      return;
    }
    if (!password) {
      setLocalError("Please enter your password.");
      return;
    }

    setSubmitting(true);
    const res = await signInWithEmail(email, password);
    if (!mountedRef.current) return;
    setSubmitting(false);

    if (!res.ok) {
      setLocalError(res.error || "Invalid email or password.");
    }
  };

  const handleMagicLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setNotice(null);

    if (!email.trim() || !email.includes("@")) {
      setLocalError("Please enter a valid email address.");
      return;
    }

    setSubmitting(true);
    const res = await sendMagicLink(email);
    if (!mountedRef.current) return;
    setSubmitting(false);

    if (!res.ok) {
      setLocalError(res.error || "Could not send a sign-in link.");
      return;
    }

    setInboxEmail(email.trim());
    setInboxReason("magic");
    setMode("inbox");
  };

  const handleForgotPassword = async () => {
    setLocalError(null);
    setNotice(null);
    if (!email.trim() || !email.includes("@")) {
      setLocalError("Enter your email address above first, then tap Forgot password.");
      return;
    }
    setSubmitting(true);
    const res = await sendPasswordReset(email);
    if (!mountedRef.current) return;
    setSubmitting(false);
    if (!res.ok) {
      setLocalError(res.error || "Could not send reset link.");
      return;
    }
    setNotice(`Password reset link sent to ${email.trim()}. Check your inbox.`);
  };

  const handleResendInbox = async () => {
    if (!inboxEmail) return;
    setLocalError(null);
    setNotice(null);
    setResending(true);
    const res = await sendMagicLink(inboxEmail);
    if (!mountedRef.current) return;
    setResending(false);
    if (!res.ok) {
      setLocalError(res.error || "Could not resend link. Please try again.");
      return;
    }
    setNotice(`We sent a fresh link to ${inboxEmail}.`);
  };

  const slots = [-1, 0, 1].map((offset) => {
    const idx =
      (activeIdx + offset + WHEEL_LINES.length) % WHEEL_LINES.length;
    return {
      offset,
      line: WHEEL_LINES[idx],
    };
  });

  const renderGoogleButton = (compact = false) => (
    <div ref={btnWrapRef} className="relative w-full overflow-hidden rounded-full">
      <motion.button
        type="button"
        whileTap={{ scale: 0.98 }}
        transition={{ type: "spring", stiffness: 320, damping: 25 }}
        onClick={handleFallbackSignIn}
        disabled={signingInGoogle || submitting}
        className={`flex w-full items-center justify-center gap-2.5 rounded-full border border-hairline bg-surface-raised px-5 font-bold text-ink transition-colors hover:bg-chip disabled:opacity-60 ${
          compact ? "py-3 text-[14px]" : "py-3.5 text-[15px]"
        }`}
      >
        {signingInGoogle ? (
          <HugeiconsIcon
            icon={Loading03Icon}
            size={18}
            className="animate-spin text-accent"
          />
        ) : (
          <GoogleIcon />
        )}
        <span>Continue with Google</span>
      </motion.button>

      {googleClientId && !signingInGoogle && (
        <div
          ref={googleBtnRef}
          aria-hidden="true"
          style={{ pointerEvents: "none" }}
          className="absolute inset-0 z-10 flex items-center justify-center overflow-hidden rounded-full opacity-[0.001] scale-y-[1.45] scale-x-[1.15]"
        />
      )}
    </div>
  );

  return (
    <div className="relative flex min-h-[100dvh] flex-col justify-between overflow-hidden bg-paper text-ink">
      {googleClientId && (
        <Script
          src="https://accounts.google.com/gsi/client"
          strategy="afterInteractive"
          onReady={() => {
            setGsiReady(true);
          }}
        />
      )}

      {/* Diffused soft sunrise glow from top-right corner */}
      <div
        className="pointer-events-none absolute -top-24 -right-24 h-[380px] w-[380px] rounded-full blur-[90px] opacity-65"
        style={{
          background:
            "radial-gradient(circle, color-mix(in srgb, var(--brand) 58%, transparent) 0%, color-mix(in srgb, var(--brand) 16%, transparent) 52%, transparent 78%)",
        }}
        aria-hidden="true"
      />

      {/* Header */}
      <header className="relative z-10 mx-auto flex w-full max-w-md items-center justify-between px-5 sm:px-6 pt-6">
        {stage === "hero" ? (
          <BrandMark tone="dark" />
        ) : (
          <button
            type="button"
            onClick={() => {
              setLocalError(null);
              setNotice(null);
              setStage("hero");
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-surface-raised px-4 py-2 text-xs font-bold text-ink shadow-xs transition-colors hover:bg-chip"
          >
            <HugeiconsIcon icon={ArrowLeft02Icon} size={15} />
            <span>Back</span>
          </button>
        )}
        <button
          type="button"
          onClick={handleThemeToggle}
          aria-label={
            resolvedTheme === "dark"
              ? "Switch to light theme"
              : "Switch to dark theme"
          }
          className="flex h-10 w-10 items-center justify-center rounded-full border border-hairline bg-surface-raised text-ink transition-transform active:scale-95"
        >
          <HugeiconsIcon
            icon={resolvedTheme === "dark" ? Sun03Icon : Moon02Icon}
            size={18}
          />
        </button>
      </header>

      <AnimatePresence mode="wait" initial={false}>
        {stage === "hero" ? (
          <motion.div
            key="stage-hero"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 mx-auto flex w-full max-w-md flex-1 flex-col justify-between overflow-hidden"
          >
            {/* Large hero illustration anchored beneath the bottom buttons */}
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{
                type: "spring",
                stiffness: 220,
                damping: 26,
                delay: 0.08,
              }}
              className="pointer-events-none absolute inset-x-0 bottom-[72px] z-0 flex justify-center"
              aria-hidden="true"
            >
              <Image
                src="/illustrations/welcome-student.webp"
                alt="Student studying with books, lightbulb, graduation cap, and science icons"
                width={480}
                height={501}
                priority
                draggable={false}
                className="h-auto w-[72%] max-w-[275px] select-none object-contain"
              />
            </motion.div>

            {/* Smooth theme-aware gradient fade mask so the buttons float cleanly */}
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[235px]"
              style={{
                background:
                  "linear-gradient(to top, var(--paper) 0%, var(--paper) 40%, color-mix(in srgb, var(--paper) 78%, transparent) 68%, transparent 100%)",
              }}
              aria-hidden="true"
            />

            {/* Centered rotating text block */}
            <main className="relative z-20 flex flex-col items-center px-6 pt-7 sm:pt-9 text-center">
              <div className="space-y-1.5" aria-live="polite">
                {slots.map(({ offset, line }) => {
                  const isCenter = offset === 0;
                  const arcRotate =
                    offset === 0 ? 0 : offset === -1 ? -2.2 : 2.2;

                  return (
                    <motion.div
                      key={line.id}
                      layout
                      initial={false}
                      animate={{
                        x: 0,
                        rotate: arcRotate,
                        opacity: isCenter ? 1 : 0.42,
                        scale: isCenter ? 1 : 0.94,
                      }}
                      transition={{
                        duration: 0.52,
                        ease: [0.22, 1, 0.36, 1],
                        layout: { duration: 0.52, ease: [0.22, 1, 0.36, 1] },
                      }}
                      style={{ originX: 0.5 }}
                      className="select-none"
                    >
                      {isCenter ? (
                        <div className="py-1">
                          <h1 className="font-display text-[32px] sm:text-[36px] font-extrabold leading-[1.06] tracking-tight text-ink">
                            {line.lead}
                          </h1>
                          <span className="mt-1 inline-flex items-center rounded-[13px] bg-[var(--brand)] px-3.5 pb-1.5 pt-1 font-display text-[30px] sm:text-[34px] font-extrabold leading-none tracking-tight text-white shadow-xs">
                            {line.highlight}
                          </span>
                        </div>
                      ) : (
                        <p className="font-display text-[19px] sm:text-[21px] font-bold leading-snug tracking-tight text-muted-ink">
                          {line.lead} {line.highlight}
                        </p>
                      )}
                    </motion.div>
                  );
                })}
              </div>

              <p className="mx-auto mt-3.5 max-w-[290px] text-center text-[14px] leading-relaxed text-muted-ink">
                Learn smarter, remember deeper, and walk into every exam ready.
              </p>
            </main>

            {/* Bottom Action Area floating above the gradient mask */}
            <footer className="relative z-20 w-full space-y-2.5 px-6 pb-6 pt-4">
              {displayError && (
                <div className="rounded-2xl border border-danger/30 bg-danger-tint px-4 py-3 text-xs font-medium text-danger">
                  {displayError}
                </div>
              )}

              <motion.button
                type="button"
                whileTap={{ scale: 0.98 }}
                transition={{ type: "spring", stiffness: 320, damping: 25 }}
                onClick={() => openAuth("signup")}
                className="flex w-full items-center justify-center gap-2.5 rounded-full bg-[var(--brand)] px-6 py-3.5 text-[15px] font-bold text-white shadow-sm transition-opacity hover:opacity-95"
              >
                <HugeiconsIcon icon={Mail01Icon} size={18} />
                <span>Get started with email</span>
              </motion.button>

              {renderGoogleButton(false)}

              <p className="pt-0.5 text-center text-[13px] text-muted-ink">
                Already have an account?{" "}
                <button
                  type="button"
                  onClick={() => openAuth("signin")}
                  className="font-bold text-[var(--brand)] underline underline-offset-2"
                >
                  Sign in
                </button>
              </p>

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
          </motion.div>
        ) : (
          <motion.main
            key="stage-auth"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-5 py-5"
          >
            <div className="rounded-[28px] border border-hairline bg-surface-raised p-5 sm:p-6 shadow-xs">
              {(mode === "signup" || mode === "signin") && (
                <>
                  <div className="mb-5">
                    <h1 className="font-display text-[26px] font-extrabold leading-tight tracking-tight text-ink">
                      {mode === "signup"
                        ? "Create your study pass"
                        : "Welcome back"}
                    </h1>
                    <p className="mt-1 text-[13px] text-muted-ink">
                      {mode === "signup"
                        ? "Start practicing courses, past questions, and streaks in under a minute."
                        : "Pick up right where you left off."}
                    </p>
                  </div>

                  {/* Animated 2-tab pill switcher */}
                  <div className="relative mb-5 grid grid-cols-2 rounded-full bg-chip p-1">
                    {(
                      [
                        { id: "signin", label: "Sign in" },
                        { id: "signup", label: "Create account" },
                      ] as const
                    ).map((tab) => {
                      const active = mode === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => switchMode(tab.id)}
                          className={`relative z-10 rounded-full py-2 text-[13px] font-bold transition-colors ${
                            active ? "text-paper" : "text-muted-ink hover:text-ink"
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId="quizzy-auth-tab"
                              transition={{
                                type: "spring",
                                stiffness: 420,
                                damping: 32,
                              }}
                              className="absolute inset-0 -z-10 rounded-full bg-ink shadow-xs"
                            />
                          )}
                          {tab.label}
                        </button>
                      );
                    })}
                  </div>

                  {renderGoogleButton(true)}

                  <div className="my-4 flex items-center gap-3">
                    <span className="h-px flex-1 bg-hairline" />
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-ink">
                      or with email
                    </span>
                    <span className="h-px flex-1 bg-hairline" />
                  </div>
                </>
              )}

              {displayError && (
                <div className="mb-4 rounded-2xl border border-danger/30 bg-danger-tint px-3.5 py-2.5 text-xs font-medium text-danger">
                  {displayError}
                </div>
              )}

              {notice && (
                <div className="mb-4 rounded-2xl border border-hairline bg-accent-tint px-3.5 py-2.5 text-xs font-semibold text-ink">
                  {notice}
                </div>
              )}

              <AnimatePresence mode="wait" initial={false}>
                {mode === "signup" && (
                  <motion.form
                    key="form-signup"
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    transition={{ duration: 0.2 }}
                    onSubmit={handleSignup}
                    className="space-y-3.5"
                    noValidate
                  >
                    <div className="grid grid-cols-2 gap-3">
                      <label className="block space-y-1.5">
                        <span className="text-xs font-semibold text-ink">
                          First name
                        </span>
                        <input
                          type="text"
                          autoComplete="given-name"
                          value={firstName}
                          onChange={(e) => setFirstName(e.target.value)}
                          placeholder="Ada"
                          className="w-full rounded-2xl border border-hairline bg-paper px-3.5 py-3 text-sm text-ink placeholder:text-muted-ink/70 focus:border-ink focus:outline-none"
                        />
                      </label>
                      <label className="block space-y-1.5">
                        <span className="text-xs font-semibold text-ink">
                          Last name
                        </span>
                        <input
                          type="text"
                          autoComplete="family-name"
                          value={lastName}
                          onChange={(e) => setLastName(e.target.value)}
                          placeholder="Okafor"
                          className="w-full rounded-2xl border border-hairline bg-paper px-3.5 py-3 text-sm text-ink placeholder:text-muted-ink/70 focus:border-ink focus:outline-none"
                        />
                      </label>
                    </div>

                    <label className="block space-y-1.5">
                      <span className="text-xs font-semibold text-ink">
                        Email address
                      </span>
                      <input
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full rounded-2xl border border-hairline bg-paper px-3.5 py-3 text-sm text-ink placeholder:text-muted-ink/70 focus:border-ink focus:outline-none"
                      />
                    </label>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="signup-phone"
                        className="text-xs font-semibold text-ink"
                      >
                        WhatsApp / Phone{" "}
                        <span className="font-normal text-muted-ink">
                          (optional)
                        </span>
                      </label>
                      <div className="flex gap-2">
                        <select
                          aria-label="Country code"
                          value={countryCode}
                          onChange={(e) => setCountryCode(e.target.value)}
                          className="shrink-0 rounded-2xl border border-hairline bg-paper px-2.5 py-3 text-xs font-bold text-ink focus:border-ink focus:outline-none"
                        >
                          {COUNTRY_CODES.map((c) => (
                            <option key={c.code} value={c.code}>
                              {c.label}
                            </option>
                          ))}
                        </select>
                        <input
                          id="signup-phone"
                          type="tel"
                          autoComplete="tel-national"
                          value={phoneLocal}
                          onChange={(e) => setPhoneLocal(e.target.value)}
                          placeholder="802 123 4567"
                          className="min-w-0 flex-1 rounded-2xl border border-hairline bg-paper px-3.5 py-3 text-sm text-ink placeholder:text-muted-ink/70 focus:border-ink focus:outline-none"
                        />
                      </div>
                      <p className="text-[11px] text-muted-ink">
                        Optional. Handy for study reminders or parent payment
                        later.
                      </p>
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="signup-password"
                        className="text-xs font-semibold text-ink"
                      >
                        Password
                      </label>
                      <div className="relative">
                        <input
                          id="signup-password"
                          type={showPassword ? "text" : "password"}
                          autoComplete="new-password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="At least 6 characters"
                          className="w-full rounded-2xl border border-hairline bg-paper py-3 pl-3.5 pr-11 text-sm text-ink placeholder:text-muted-ink/70 focus:border-ink focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          aria-label={
                            showPassword ? "Hide password" : "Show password"
                          }
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-muted-ink hover:text-ink"
                        >
                          <HugeiconsIcon
                            icon={showPassword ? ViewOffSlashIcon : ViewIcon}
                            size={18}
                          />
                        </button>
                      </div>
                      {password.length > 0 && (
                        <div className="flex items-center gap-2 pt-1">
                          <div className="flex flex-1 gap-1.5">
                            {[1, 2, 3].map((step) => (
                              <span
                                key={step}
                                className={`h-1 flex-1 rounded-full transition-colors ${
                                  passwordStrength.level >= step
                                    ? passwordStrength.level === 1
                                      ? "bg-[var(--brand)]"
                                      : "bg-[#15803D]"
                                    : "bg-chip"
                                }`}
                              />
                            ))}
                          </div>
                          <span
                            className={`text-[11px] font-bold ${
                              passwordStrength.level === 1
                                ? "text-danger"
                                : "text-[#15803D]"
                            }`}
                          >
                            {passwordStrength.label}
                          </span>
                        </div>
                      )}
                    </div>

                    <motion.button
                      type="submit"
                      whileTap={{ scale: 0.98 }}
                      disabled={submitting || signingInGoogle}
                      className="mt-1 flex w-full items-center justify-center gap-2 rounded-full bg-[var(--brand)] px-6 py-3.5 text-[15px] font-bold text-white shadow-sm transition-opacity hover:opacity-95 disabled:opacity-60"
                    >
                      {submitting && (
                        <HugeiconsIcon
                          icon={Loading03Icon}
                          size={18}
                          className="animate-spin text-white"
                        />
                      )}
                      <span>
                        {submitting
                          ? "Creating account..."
                          : "Create my Sability account"}
                      </span>
                    </motion.button>
                  </motion.form>
                )}

                {mode === "signin" && (
                  <motion.form
                    key="form-signin"
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 10 }}
                    transition={{ duration: 0.2 }}
                    onSubmit={handleSignin}
                    className="space-y-3.5"
                    noValidate
                  >
                    <label className="block space-y-1.5">
                      <span className="text-xs font-semibold text-ink">
                        Email address
                      </span>
                      <input
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full rounded-2xl border border-hairline bg-paper px-3.5 py-3 text-sm text-ink placeholder:text-muted-ink/70 focus:border-ink focus:outline-none"
                      />
                    </label>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label
                          htmlFor="signin-password"
                          className="text-xs font-semibold text-ink"
                        >
                          Password
                        </label>
                        <button
                          type="button"
                          onClick={handleForgotPassword}
                          disabled={submitting}
                          className="text-[11px] font-bold text-muted-ink hover:text-ink disabled:opacity-60"
                        >
                          Forgot password?
                        </button>
                      </div>
                      <div className="relative">
                        <input
                          id="signin-password"
                          type={showPassword ? "text" : "password"}
                          autoComplete="current-password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Enter your password"
                          className="w-full rounded-2xl border border-hairline bg-paper py-3 pl-3.5 pr-11 text-sm text-ink placeholder:text-muted-ink/70 focus:border-ink focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          aria-label={
                            showPassword ? "Hide password" : "Show password"
                          }
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-muted-ink hover:text-ink"
                        >
                          <HugeiconsIcon
                            icon={showPassword ? ViewOffSlashIcon : ViewIcon}
                            size={18}
                          />
                        </button>
                      </div>
                    </div>

                    <motion.button
                      type="submit"
                      whileTap={{ scale: 0.98 }}
                      disabled={submitting || signingInGoogle}
                      className="mt-1 flex w-full items-center justify-center gap-2 rounded-full bg-ink px-6 py-3.5 text-[15px] font-bold text-paper shadow-sm transition-opacity hover:opacity-95 disabled:opacity-60"
                    >
                      {submitting && (
                        <HugeiconsIcon
                          icon={Loading03Icon}
                          size={18}
                          className="animate-spin text-paper"
                        />
                      )}
                      <span>
                        {submitting ? "Signing in..." : "Sign in to Sability"}
                      </span>
                    </motion.button>

                    <button
                      type="button"
                      onClick={() => switchMode("magic")}
                      className="w-full pt-1 text-center text-xs font-bold text-muted-ink transition-colors hover:text-ink"
                    >
                      Send me a sign-in link instead
                    </button>
                  </motion.form>
                )}

                {mode === "magic" && (
                  <motion.form
                    key="form-magic"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.2 }}
                    onSubmit={handleMagicLink}
                    className="space-y-4"
                    noValidate
                  >
                    <div>
                      <h1 className="font-display text-[24px] font-extrabold leading-tight tracking-tight text-ink">
                        Sign in with a link
                      </h1>
                      <p className="mt-1 text-[13px] text-muted-ink">
                        No password needed. We will email you a one-tap link to
                        open Sability.
                      </p>
                    </div>

                    <label className="block space-y-1.5">
                      <span className="text-xs font-semibold text-ink">
                        Email address
                      </span>
                      <input
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full rounded-2xl border border-hairline bg-paper px-3.5 py-3 text-sm text-ink placeholder:text-muted-ink/70 focus:border-ink focus:outline-none"
                      />
                    </label>

                    <motion.button
                      type="submit"
                      whileTap={{ scale: 0.98 }}
                      disabled={submitting}
                      className="flex w-full items-center justify-center gap-2 rounded-full bg-ink px-6 py-3.5 text-[15px] font-bold text-paper shadow-sm transition-opacity hover:opacity-95 disabled:opacity-60"
                    >
                      {submitting && (
                        <HugeiconsIcon
                          icon={Loading03Icon}
                          size={18}
                          className="animate-spin text-paper"
                        />
                      )}
                      <span>
                        {submitting ? "Sending link..." : "Send sign-in link"}
                      </span>
                    </motion.button>

                    <button
                      type="button"
                      onClick={() => switchMode("signin")}
                      className="w-full text-center text-xs font-bold text-muted-ink transition-colors hover:text-ink"
                    >
                      Use password instead
                    </button>
                  </motion.form>
                )}

                {mode === "inbox" && (
                  <motion.div
                    key="view-inbox"
                    initial={{ opacity: 0, scale: 0.97 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.97 }}
                    transition={{ duration: 0.22 }}
                    className="py-2 text-center"
                  >
                    <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-accent-tint text-ink">
                      <HugeiconsIcon
                        icon={
                          inboxReason === "signup"
                            ? CheckmarkCircle02Icon
                            : Mail01Icon
                        }
                        size={28}
                      />
                    </div>
                    <h1 className="font-display text-[24px] font-extrabold tracking-tight text-ink">
                      Check your inbox
                    </h1>
                    <p className="mt-2 text-sm leading-relaxed text-muted-ink">
                      We sent a{" "}
                      {inboxReason === "signup"
                        ? "confirmation link"
                        : "sign-in link"}{" "}
                      to{" "}
                      <span className="font-bold text-ink">{inboxEmail}</span>.
                      Tap it to jump straight into Sability.
                    </p>

                    <div className="mt-6 space-y-2.5">
                      <button
                        type="button"
                        onClick={handleResendInbox}
                        disabled={resending}
                        className="flex w-full items-center justify-center gap-2 rounded-full bg-ink px-6 py-3.5 text-sm font-bold text-paper transition-opacity hover:opacity-95 disabled:opacity-60"
                      >
                        {resending && (
                          <HugeiconsIcon
                            icon={Loading03Icon}
                            size={16}
                            className="animate-spin text-paper"
                          />
                        )}
                        <span>{resending ? "Resending..." : "Resend link"}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => switchMode("signin")}
                        className="w-full py-2 text-xs font-bold text-muted-ink transition-colors hover:text-ink"
                      >
                        Back to sign in
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <p className="mt-5 text-center text-[11px] text-muted-ink">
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
          </motion.main>
        )}
      </AnimatePresence>
    </div>
  );
}
