"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import Script from "next/script";
import { AnimatePresence, motion } from "framer-motion";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowDown01Icon,
  ArrowLeft02Icon,
  CheckmarkCircle02Icon,
  Loading03Icon,
  Mail01Icon,
  ViewIcon,
  ViewOffSlashIcon,
} from "@hugeicons/core-free-icons";
import { APP_NAME } from "@/lib/brand";
import { useAuth } from "@/components/AuthProvider";
import { CountryFlag } from "@/components/CountryFlag";
import {
  SearchableSelectSheet,
  type SearchableOption,
} from "@/components/SearchableSelectSheet";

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

const AUTH_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const AUTH_TRANSITION = {
  duration: 0.34,
  ease: AUTH_EASE,
};

type AuthStage = "hero" | "auth";
type AuthMode = "signin" | "signup" | "magic" | "inbox";

const COUNTRY_CODES = [
  { code: "+234", iso: "NG", name: "Nigeria" },
  { code: "+233", iso: "GH", name: "Ghana" },
  { code: "+254", iso: "KE", name: "Kenya" },
  { code: "+27", iso: "ZA", name: "South Africa" },
  { code: "+237", iso: "CM", name: "Cameroon" },
  { code: "+229", iso: "BJ", name: "Benin" },
  { code: "+228", iso: "TG", name: "Togo" },
  { code: "+225", iso: "CI", name: "Cote d'Ivoire" },
  { code: "+221", iso: "SN", name: "Senegal" },
  { code: "+232", iso: "SL", name: "Sierra Leone" },
  { code: "+231", iso: "LR", name: "Liberia" },
  { code: "+220", iso: "GM", name: "Gambia" },
  { code: "+227", iso: "NE", name: "Niger" },
  { code: "+226", iso: "BF", name: "Burkina Faso" },
  { code: "+223", iso: "ML", name: "Mali" },
  { code: "+20", iso: "EG", name: "Egypt" },
  { code: "+212", iso: "MA", name: "Morocco" },
  { code: "+213", iso: "DZ", name: "Algeria" },
  { code: "+216", iso: "TN", name: "Tunisia" },
  { code: "+251", iso: "ET", name: "Ethiopia" },
  { code: "+256", iso: "UG", name: "Uganda" },
  { code: "+255", iso: "TZ", name: "Tanzania" },
  { code: "+250", iso: "RW", name: "Rwanda" },
  { code: "+263", iso: "ZW", name: "Zimbabwe" },
  { code: "+260", iso: "ZM", name: "Zambia" },
  { code: "+267", iso: "BW", name: "Botswana" },
  { code: "+264", iso: "NA", name: "Namibia" },
  { code: "+265", iso: "MW", name: "Malawi" },
  { code: "+243", iso: "CD", name: "DR Congo" },
  { code: "+244", iso: "AO", name: "Angola" },
  { code: "+258", iso: "MZ", name: "Mozambique" },
  { code: "+230", iso: "MU", name: "Mauritius" },
  { code: "+249", iso: "SD", name: "Sudan" },
  { code: "+44", iso: "GB", name: "United Kingdom" },
  { code: "+1", iso: "US", name: "United States / Canada" },
  { code: "+353", iso: "IE", name: "Ireland" },
  { code: "+49", iso: "DE", name: "Germany" },
  { code: "+61", iso: "AU", name: "Australia" },
  { code: "+971", iso: "AE", name: "United Arab Emirates" },
] as const;

const COUNTRY_OPTIONS: SearchableOption[] = COUNTRY_CODES.map((c) => ({
  value: c.code,
  label: `${c.name} (${c.code})`,
  subtitle: c.iso,
  keywords: `${c.name} ${c.iso} ${c.code}`,
  leading: <CountryFlag iso={c.iso} className="h-[18px] w-[26px]" />,
}));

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
  { id: "korean", lead: "오늘 공부", highlight: "했어요?" },
];

function GoogleIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      className="h-[20px] w-[20px] shrink-0"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        fill="#4285F4"
      />
      <path
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        fill="#34A853"
      />
      <path
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
        fill="#FBBC05"
      />
      <path
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
        fill="#EA4335"
      />
      <path d="M1 1h22v22H1z" fill="none" />
    </svg>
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
  const [countrySheetOpen, setCountrySheetOpen] = useState(false);
  const [phoneLocal, setPhoneLocal] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [localError, setLocalError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [inboxEmail, setInboxEmail] = useState("");
  const [inboxReason, setInboxReason] = useState<"signup" | "magic">("magic");

  const googleBtnRef = useRef<HTMLDivElement | null>(null);
  const btnWrapRef = useRef<HTMLDivElement | null>(null);
  const authCardContentRef = useRef<HTMLDivElement | null>(null);
  const [authCardHeight, setAuthCardHeight] = useState<number | "auto">("auto");
  const nonceRef = useRef<string | undefined>(undefined);
  const mountedRef = useRef(true);

  const googleClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim() || "";
  const passwordStrength = useMemo(() => getPasswordStrength(password), [password]);
  const displayError = localError || authError;
  const activeCountry =
    COUNTRY_CODES.find((c) => c.code === countryCode) || COUNTRY_CODES[0];

  useEffect(() => {
    if (stage !== "auth") return;
    const node = authCardContentRef.current;
    if (!node) return;
    const measure = () => {
      const h = node.offsetHeight;
      if (h > 0) setAuthCardHeight(h);
    };
    const rafId = requestAnimationFrame(measure);
    const ro = new ResizeObserver(measure);
    ro.observe(node);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [stage, mode, displayError, notice, password.length]);

  useEffect(() => {
    mountedRef.current = true;
    const id = setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % WHEEL_LINES.length);
    }, 4200);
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
    <div
      ref={btnWrapRef}
      className={`relative w-full overflow-hidden rounded-full ${
        compact
          ? "shadow-[0_2px_12px_rgba(28,27,25,0.09)]"
          : "shadow-[0_10px_24px_-4px_rgba(28,27,25,0.12)]"
      }`}
    >
      <motion.button
        type="button"
        whileTap={{ scale: 0.98 }}
        transition={{ type: "spring", stiffness: 320, damping: 25 }}
        onClick={handleFallbackSignIn}
        disabled={signingInGoogle || submitting}
        className={`flex w-full items-center justify-center gap-2.5 rounded-full border px-5 font-bold text-ink backdrop-blur-lg transition-opacity hover:opacity-95 disabled:opacity-60 ${
          compact
            ? "border-hairline py-3 text-[14px]"
            : "border-[var(--glass-border)] py-3.5 text-[15px]"
        }`}
        style={{
          background: compact
            ? "linear-gradient(180deg, var(--surface-raised) 0%, color-mix(in srgb, var(--paper) 82%, var(--surface-raised)) 100%)"
            : "linear-gradient(180deg, color-mix(in srgb, var(--surface-raised) 94%, transparent) 0%, color-mix(in srgb, var(--paper) 74%, transparent) 100%)",
          boxShadow: "inset 0 1.5px 0 rgba(255,255,255,0.85)",
        }}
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
    <div
      className={`relative flex flex-col justify-between overflow-hidden bg-paper text-ink ${
        stage === "hero" ? "h-[100dvh]" : "min-h-[100dvh]"
      }`}
    >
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
      <header
        className={`relative z-10 mx-auto flex w-full max-w-md items-center px-5 sm:px-6 pt-[clamp(0.85rem,2.6dvh,1.75rem)] ${
          stage === "hero" ? "justify-center" : "justify-between"
        }`}
      >
        {stage === "hero" ? (
          <span className="font-display text-[clamp(22px,3.3dvh,30px)] font-extrabold tracking-tight text-ink">
            {APP_NAME}
          </span>
        ) : (
          <button
            type="button"
            onClick={() => {
              setLocalError(null);
              setNotice(null);
              setStage("hero");
            }}
            className="inline-flex items-center gap-2 rounded-full border border-hairline bg-surface-raised px-5 py-2.5 text-sm font-bold text-ink shadow-xs transition-colors hover:bg-chip"
          >
            <HugeiconsIcon icon={ArrowLeft02Icon} size={18} strokeWidth={2.2} />
            <span>Back</span>
          </button>
        )}
      </header>

      <AnimatePresence mode="wait" initial={false}>
        {stage === "hero" ? (
          <motion.div
            key="stage-hero"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 mx-auto flex w-full max-w-md flex-1 min-h-0 flex-col justify-between overflow-hidden"
          >
            {/* Centered straight rotating text + flexible illustration stage */}
            <main className="relative z-10 flex min-h-0 flex-1 flex-col items-center px-6 pt-[clamp(0.75rem,4.8dvh,4.5rem)] text-center">
              <div className="shrink-0">
                <div
                  className="space-y-[clamp(0.2rem,0.8dvh,0.5rem)]"
                  aria-live="polite"
                >
                  {slots.map(({ offset, line }) => {
                    const isCenter = offset === 0;

                    return (
                      <motion.div
                        key={line.id}
                        layout
                        initial={false}
                        animate={{
                          x: 0,
                          rotate: 0,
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
                            <h1 className="font-display text-[clamp(28px,5.2dvh,46px)] font-extrabold leading-[1.03] tracking-tight text-ink">
                              {line.lead}
                            </h1>
                            <span className="mt-[clamp(0.25rem,0.9dvh,0.5rem)] inline-flex items-center rounded-[16px] bg-[var(--brand)] px-[clamp(0.85rem,2.2vw,1.15rem)] pb-[clamp(0.3rem,0.9dvh,0.5rem)] pt-[clamp(0.18rem,0.5dvh,0.28rem)] font-display text-[clamp(26px,4.6dvh,42px)] font-extrabold leading-none tracking-tight text-white shadow-xs">
                              {line.highlight}
                            </span>
                          </div>
                        ) : (
                          <p className="font-display text-[clamp(16px,2.5dvh,23px)] font-bold leading-snug tracking-tight text-muted-ink">
                            {line.lead} {line.highlight}
                          </p>
                        )}
                      </motion.div>
                    );
                  })}
                </div>

                <p className="mx-auto mt-[clamp(0.45rem,1.5dvh,0.9rem)] max-w-[255px] text-center text-[clamp(11px,1.5dvh,12.5px)] leading-relaxed text-muted-ink/90">
                  Learn smarter, remember deeper, and walk into every exam ready.
                </p>
              </div>

              {/* Flex stage guarantees zero overlap on short laptop screens & large hero sizing on phones */}
              <motion.div
                initial={{ opacity: 0, y: 18, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{
                  type: "spring",
                  stiffness: 220,
                  damping: 26,
                  delay: 0.08,
                }}
                className="relative mt-[clamp(0.35rem,1.4dvh,0.85rem)] flex min-h-0 w-full flex-1 items-end justify-center overflow-visible"
              >
                <Image
                  src="/illustrations/welcome-student.webp"
                  alt="Student studying with books, lightbulb, graduation cap, and science icons"
                  width={480}
                  height={501}
                  priority
                  draggable={false}
                  className="h-full max-h-[clamp(130px,35dvh,340px)] w-auto max-w-[90%] translate-y-[clamp(1rem,4dvh,3rem)] select-none object-contain object-bottom"
                />
              </motion.div>
            </main>

            {/* Solid opaque footer with smooth top feather so zero artwork peeks behind buttons */}
            <footer className="relative z-20 w-full shrink-0 space-y-[clamp(0.45rem,1.2dvh,0.65rem)] bg-paper px-6 pb-[max(1rem,env(safe-area-inset-bottom))] pt-2.5">
              <div
                className="pointer-events-none absolute inset-x-0 -top-16 h-16"
                style={{
                  background:
                    "linear-gradient(to top, var(--paper) 0%, color-mix(in srgb, var(--paper) 75%, transparent) 45%, transparent 100%)",
                }}
                aria-hidden="true"
              />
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
                className="flex w-full items-center justify-center gap-2.5 rounded-full border border-white/45 px-6 py-3.5 text-[15px] font-bold text-white backdrop-blur-md transition-opacity hover:opacity-95"
                style={{
                  background:
                    "linear-gradient(180deg, color-mix(in srgb, var(--brand) 78%, #FFFFFF) 0%, var(--brand) 52%, color-mix(in srgb, var(--brand) 82%, #7A1F00) 100%)",
                  boxShadow:
                    "inset 0 1.5px 0 rgba(255,255,255,0.52), inset 0 -1px 0 rgba(122,31,0,0.22), 0 12px 26px -6px rgba(255,106,43,0.44)",
                }}
              >
                <HugeiconsIcon icon={Mail01Icon} size={18} strokeWidth={2.1} />
                <span>Continue with email</span>
              </motion.button>

              {renderGoogleButton(false)}

              <p className="pt-1 text-center text-[11px] text-muted-ink">
                By continuing you agree to the{" "}
                <Link
                  href="/terms"
                  className="font-medium text-muted-ink underline decoration-muted-ink/45 underline-offset-2 transition-colors hover:text-ink"
                >
                  Terms
                </Link>{" "}
                and{" "}
                <Link
                  href="/privacy"
                  className="font-medium text-muted-ink underline decoration-muted-ink/45 underline-offset-2 transition-colors hover:text-ink"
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
            transition={AUTH_TRANSITION}
            className="relative z-10 mx-auto flex w-full max-w-md flex-1 flex-col justify-start px-5 pt-5 pb-8 sm:pt-8"
          >
            <motion.div
              animate={{ height: authCardHeight }}
              transition={AUTH_TRANSITION}
              data-squircle className="overflow-hidden rounded-[28px] border border-hairline bg-surface-raised shadow-xs"
            >
              <div ref={authCardContentRef} className="p-5 sm:p-6">
              {(mode === "signup" || mode === "signin") && (
                <>
                  <div className="relative mb-5 min-h-[58px]">
                    <AnimatePresence mode="popLayout" initial={false}>
                      <motion.div
                        key={mode}
                        initial={{ opacity: 0, y: 5 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -5 }}
                        transition={AUTH_TRANSITION}
                      >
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
                      </motion.div>
                    </AnimatePresence>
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
                          className={`relative z-10 rounded-full py-2 text-[13px] font-bold transition-colors duration-300 ${
                            active ? "text-paper" : "text-muted-ink hover:text-ink"
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId="quizzy-auth-tab"
                              transition={AUTH_TRANSITION}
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

              <div className="relative">
              <AnimatePresence mode="popLayout" initial={false}>
                {mode === "signup" && (
                  <motion.form
                    key="form-signup"
                    initial={{ opacity: 0, x: 14, filter: "blur(2px)" }}
                    animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
                    exit={{ opacity: 0, x: -14, filter: "blur(2px)" }}
                    transition={AUTH_TRANSITION}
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
                        <button
                          type="button"
                          aria-label="Select country code"
                          onClick={() => setCountrySheetOpen(true)}
                          className="inline-flex shrink-0 items-center gap-2 rounded-2xl border border-hairline bg-paper px-3.5 py-3 text-xs font-bold text-ink transition-colors hover:border-ink/40 focus:border-ink focus:outline-none"
                        >
                          <CountryFlag
                            iso={activeCountry.iso}
                            className="h-[15px] w-[21px]"
                          />
                          <span className="whitespace-nowrap">
                            {activeCountry.code}
                          </span>
                          <HugeiconsIcon
                            icon={ArrowDown01Icon}
                            size={15}
                            strokeWidth={2}
                            className="shrink-0 text-muted-ink"
                          />
                        </button>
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
                    initial={{ opacity: 0, x: -14, filter: "blur(2px)" }}
                    animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
                    exit={{ opacity: 0, x: 14, filter: "blur(2px)" }}
                    transition={AUTH_TRANSITION}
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
                    initial={{ opacity: 0, x: 14, filter: "blur(2px)" }}
                    animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
                    exit={{ opacity: 0, x: -14, filter: "blur(2px)" }}
                    transition={AUTH_TRANSITION}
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
                    initial={{ opacity: 0, scale: 0.97, filter: "blur(2px)" }}
                    animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                    exit={{ opacity: 0, scale: 0.97, filter: "blur(2px)" }}
                    transition={AUTH_TRANSITION}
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
              </div>
            </motion.div>

            <p className="mt-5 text-center text-[11px] text-muted-ink">
              By continuing you agree to the{" "}
              <Link
                href="/terms"
                className="font-medium text-muted-ink underline decoration-muted-ink/45 underline-offset-2 transition-colors hover:text-ink"
              >
                Terms
              </Link>{" "}
              and{" "}
              <Link
                href="/privacy"
                className="font-medium text-muted-ink underline decoration-muted-ink/45 underline-offset-2 transition-colors hover:text-ink"
              >
                Privacy Policy
              </Link>
            </p>
          </motion.main>
        )}
      </AnimatePresence>
      <SearchableSelectSheet
        open={countrySheetOpen}
        title="Select country code"
        searchPlaceholder="Search country or dial code..."
        options={COUNTRY_OPTIONS}
        value={countryCode}
        onSelect={(val) => {
          setCountryCode(val);
          setCountrySheetOpen(false);
        }}
        onClose={() => setCountrySheetOpen(false)}
      />
    </div>
  );
}
