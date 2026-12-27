"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { isPremiumActive } from "@/lib/billing";
import { getAccentSwatch } from "@/lib/brand";
import { enqueueOfflineWrite, flushOfflineSyncQueue } from "@/lib/offlineCache";
import { identifyTelemetryUser, track } from "@/lib/telemetry";
import { isStreakMilestone } from "@/lib/streaks";
import { StreakCelebrationModal } from "@/components/StreakCelebrationModal";
import {
  runThemeTransition,
  syncNativeThemeShell,
  type ThemeTransitionOrigin,
} from "@/lib/themeTransition";
import type { ThemePreference, UserProfile } from "@/types/quiz";

interface RecordAttemptInput {
  courseCode: string;
  sectionTitle: string;
  questionIndex: number;
  selectedAnswer: string | Record<number, string>;
  submissionKey?: string;
  isCorrect: boolean;
  earnedScore: number;
  timeSpentMs: number;
}

export interface EmailAuthResult {
  ok: boolean;
  needsEmailConfirmation?: boolean;
  error?: string;
}

interface AuthContextValue {
  user: User | null;
  session: Session | null;
  profile: UserProfile | null;
  loading: boolean;
  firstName: string;
  fullName: string;
  googleName: string;
  avatarUrl: string | null;
  resolvedTheme: "light" | "dark";
  usdNgnRate: number;
  authError: string | null;
  signInWithGoogle: () => Promise<void>;
  signInWithGoogleIdToken: (idToken: string, nonce?: string) => Promise<boolean>;
  signUpWithEmail: (input: {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    phone?: string;
  }) => Promise<EmailAuthResult>;
  signInWithEmail: (email: string, password: string) => Promise<EmailAuthResult>;
  sendMagicLink: (email: string) => Promise<EmailAuthResult>;
  sendPasswordReset: (email: string) => Promise<EmailAuthResult>;
  signOut: () => Promise<void>;
  updateProfile: (patch: Partial<UserProfile>) => Promise<UserProfile | null>;
  applyAccentPreview: (hex: string) => void;
  applyThemePreview: (
    theme: ThemePreference,
    origin?: ThemeTransitionOrigin
  ) => void;
  recordAttempt: (input: RecordAttemptInput) => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function extractNames(user: User | null): { firstName: string; fullName: string } {
  if (!user) return { firstName: "", fullName: "" };
  const meta = user.user_metadata || {};
  const rawFull =
    (meta.full_name as string) ||
    (meta.name as string) ||
    (meta.given_name as string) ||
    user.email?.split("@")[0] ||
    "Scholar";

  const cleaned = rawFull.trim();
  const first =
    (meta.given_name as string)?.trim() ||
    cleaned.split(/\s+/)[0] ||
    "Scholar";

  return {
    firstName: first,
    fullName: cleaned,
  };
}

function getLocalDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getYesterdayKey(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return getLocalDateKey(d);
}

function resolveEffectiveTheme(pref?: ThemePreference | null): "light" | "dark" {
  if (pref === "dark") return "dark";
  if (
    pref === "auto" &&
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-color-scheme: dark)").matches
  ) {
    return "dark";
  }
  return "light";
}

function applyCssAccent(hex?: string | null) {
  if (typeof document === "undefined") return;
  const swatch = getAccentSwatch(hex);
  const root = document.documentElement;
  if (root.dataset.accent !== swatch.id) {
    root.dataset.accent = swatch.id;
  }
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem("quizzy_accent", swatch.hex);
    } catch {
      // Ignore storage errors
    }
  }
}

function applyThemeToDom(
  pref?: ThemePreference | null,
  accentHex?: string | null
): "light" | "dark" {
  const safePref: ThemePreference =
    pref === "dark" || pref === "auto" ? pref : "light";
  const resolved = resolveEffectiveTheme(safePref);

  applyCssAccent(accentHex);
  if (typeof document !== "undefined") {
    const root = document.documentElement;
    if (root.dataset.theme !== resolved) {
      root.dataset.theme = resolved;
    }
    const swatch = getAccentSwatch(accentHex);
    syncNativeThemeShell(resolved, swatch.id);
  }
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem("quizzy_theme", safePref);
    } catch {
      // Ignore storage errors
    }
  }
  return resolved;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [resolvedTheme, setResolvedTheme] = useState<"light" | "dark">("light");
  const [usdNgnRate, setUsdNgnRate] = useState<number>(1400);
  const [streakCelebration, setStreakCelebration] = useState<{
    streakCount: number;
    longestStreak: number;
    isMilestone: boolean;
  } | null>(null);
  const loadedProfileUserRef = useRef<string | null>(null);
  const notifiedAuthSessionRef = useRef<string | null>(null);

  // Prefetch live USD-to-NGN rate on startup and cache for 6 hours
  useEffect(() => {
    let active = true;
    const fxCacheKey = "quizzy_usd_ngn_fx";
    const ttlMs = 6 * 60 * 60 * 1000;

    async function loadFxRate() {
      if (typeof window !== "undefined") {
        try {
          const raw = localStorage.getItem(fxCacheKey);
          if (raw) {
            const parsed = JSON.parse(raw) as { rate?: number; ts?: number };
            if (
              typeof parsed.rate === "number" &&
              parsed.rate > 100 &&
              typeof parsed.ts === "number" &&
              Date.now() - parsed.ts < ttlMs
            ) {
              const cachedRate = parsed.rate;
              await Promise.resolve();
              if (active) setUsdNgnRate(cachedRate);
              return;
            }
          }
        } catch {
          // Ignore invalid cache
        }
      }

      try {
        const res = await fetch("/api/fx/usd-ngn");
        if (!res.ok || !active) return;
        const data = (await res.json()) as { rate?: number };
        if (typeof data.rate === "number" && data.rate > 100 && active) {
          setUsdNgnRate(data.rate);
          if (typeof window !== "undefined") {
            try {
              localStorage.setItem(
                fxCacheKey,
                JSON.stringify({ rate: data.rate, ts: Date.now() })
              );
            } catch {
              // Ignore storage quota errors
            }
          }
        }
      } catch {
        // Keep default 1400 fallback
      }
    }

    void loadFxRate();
    return () => {
      active = false;
    };
  }, []);

  const loadOrCreateProfile = useCallback(
    async (userId: string, authUser?: User | null) => {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .maybeSingle();

      if (error) {
        return null;
      }

      const { firstName: defaultFirst, fullName: defaultFull } = extractNames(
        authUser ?? null
      );

      if (data) {
        const p = data as UserProfile;
        // Reset daily count visually and break streak if no activity yesterday or today
        const today = getLocalDateKey();
        const yesterday = getYesterdayKey();
        const isStreakAlive =
          p.last_study_date === today || p.last_study_date === yesterday;
        const nextStreak = isStreakAlive ? p.streak_count : 0;

        if (!isStreakAlive && p.streak_count > 0) {
          supabase.rpc("sync_expired_streak").then(() => {});
        }

        const normalized: UserProfile = {
          ...p,
          theme: p.theme || "light",
          plan: isPremiumActive(p) ? "premium" : "free",
          notifications_enabled: Boolean(p.notifications_enabled),
          preferred_name: p.preferred_name ?? (defaultFirst || null),
          google_name: p.google_name ?? (defaultFull || null),
          streak_count: nextStreak,
          longest_streak: Math.max(p.longest_streak || 0, nextStreak),
          leaderboard_opt_in: Boolean(p.leaderboard_opt_in),
          daily_questions_count:
            p.last_study_date === today ? p.daily_questions_count : 0,
        };
        setProfile(normalized);
        loadedProfileUserRef.current = userId;
        setResolvedTheme(
          applyThemeToDom(normalized.theme, normalized.accent_color)
        );
        return normalized;
      }

      const metaPhone =
        typeof authUser?.user_metadata?.phone === "string"
          ? authUser.user_metadata.phone.trim() || null
          : null;

      const defaultRow: Partial<UserProfile> & { id: string } = {
        id: userId,
        preferred_name: defaultFirst || "Scholar",
        google_name: defaultFull || null,
        phone: metaPhone,
        school: "FUTA, Akure",
        department: "Electrical and Electronics Engineering",
        level: "100L",
        gender: "guy",
        accent_color: "#FF6A2B",
        theme: "light",
        plan: "free",
        notifications_enabled: false,
        pidgin_mode: true,
        haptics_enabled: true,
        xp: 0,
        streak_count: 0,
        longest_streak: 0,
        leaderboard_opt_in: false,
        last_study_date: null,
        daily_questions_count: 0,
        daily_goal: 10,
        onboarded: false,
      };

      const { data: inserted } = await supabase
        .from("profiles")
        .upsert(defaultRow)
        .select("*")
        .single();

      if (inserted) {
        const p = inserted as UserProfile;
        setProfile(p);
        loadedProfileUserRef.current = userId;
        setResolvedTheme(applyThemeToDom(p.theme, p.accent_color));
        return p;
      }
      return null;
    },
    []
  );

  useEffect(() => {
    let mounted = true;

    async function init() {
      try {
        const { data, error } = await supabase.auth.getSession();
        if (!mounted) return;
        if (error) setAuthError(error.message);
        const currentSession = data.session ?? null;
        setSession(currentSession);
        identifyTelemetryUser(
          currentSession?.user?.id ?? null,
          currentSession?.access_token ?? null
        );
        if (currentSession?.user?.id) {
          await loadOrCreateProfile(currentSession.user.id, currentSession.user);
        } else {
          setProfile(null);
          setResolvedTheme(applyThemeToDom("light", "#FF6A2B"));
        }
      } catch (err) {
        if (mounted) {
          setAuthError(
            err instanceof Error ? err.message : "Unable to verify session."
          );
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }

    init();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession);

      const nextUserId = nextSession?.user?.id ?? null;
      identifyTelemetryUser(nextUserId, nextSession?.access_token ?? null);
      if (!nextUserId) {
        loadedProfileUserRef.current = null;
        setProfile(null);
        setResolvedTheme(applyThemeToDom("light", "#FF6A2B"));
        setLoading(false);
        return;
      }

      // Skip redundant profile fetch on background JWT refresh if already loaded
      if (
        event === "TOKEN_REFRESHED" &&
        loadedProfileUserRef.current === nextUserId
      ) {
        setLoading(false);
        return;
      }

      if (
        event === "SIGNED_IN" &&
        nextSession?.access_token &&
        notifiedAuthSessionRef.current !== nextSession.access_token
      ) {
        notifiedAuthSessionRef.current = nextSession.access_token;
        void fetch("/api/events/auth", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${nextSession.access_token}`,
          },
        }).catch(() => {});
      }

      // Defer Supabase DB queries outside onAuthStateChange to prevent auth lock deadlock
      setTimeout(() => {
        if (!mounted) return;
        void loadOrCreateProfile(nextUserId, nextSession?.user).finally(() => {
          if (mounted) setLoading(false);
        });
      }, 0);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [loadOrCreateProfile]);

  const activeThemePref: ThemePreference = profile?.theme || "light";
  const activeAccentHex = profile?.accent_color || "#FF6A2B";

  useEffect(() => {
    if (activeThemePref !== "auto" || typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const handleChange = () => {
      runThemeTransition(() => {
        setResolvedTheme(applyThemeToDom("auto", activeAccentHex));
      });
    };
    mq.addEventListener("change", handleChange);
    return () => mq.removeEventListener("change", handleChange);
  }, [activeThemePref, activeAccentHex]);

  const applyAccentPreview = useCallback((hex: string) => {
    const themePref = profile?.theme || "light";
    setResolvedTheme(applyThemeToDom(themePref, hex));
    setProfile((prev) => (prev ? { ...prev, accent_color: hex } : prev));
  }, [profile?.theme]);

  const applyThemePreview = useCallback(
    (theme: ThemePreference, origin?: ThemeTransitionOrigin) => {
      const hex = profile?.accent_color || "#FF6A2B";
      runThemeTransition(() => {
        setResolvedTheme(applyThemeToDom(theme, hex));
        setProfile((prev) => (prev ? { ...prev, theme } : prev));
      }, origin);
    },
    [profile?.accent_color]
  );

  const updateProfile = useCallback(
    async (patch: Partial<UserProfile>) => {
      const userId = session?.user?.id;
      if (!userId) return null;

      const syncThemeIfNeeded = (
        nextPref?: ThemePreference | null,
        nextAccent?: string | null
      ) => {
        const resolved = resolveEffectiveTheme(nextPref);
        const swatch = getAccentSwatch(nextAccent);
        const root =
          typeof document !== "undefined" ? document.documentElement : null;
        if (
          root &&
          root.dataset.theme === resolved &&
          root.dataset.accent === swatch.id
        ) {
          setResolvedTheme((prev) => (prev === resolved ? prev : resolved));
          return;
        }
        setResolvedTheme(applyThemeToDom(nextPref, nextAccent));
      };

      if (patch.accent_color || patch.theme) {
        syncThemeIfNeeded(
          patch.theme ?? profile?.theme ?? "light",
          patch.accent_color ?? profile?.accent_color ?? "#FF6A2B"
        );
      }

      const { data, error } = await supabase
        .from("profiles")
        .upsert({
          id: userId,
          ...patch,
          updated_at: new Date().toISOString(),
        })
        .select("*")
        .single();

      if (!error && data) {
        const updated = data as UserProfile;
        setProfile(updated);
        syncThemeIfNeeded(updated.theme, updated.accent_color);
        return updated;
      }

      // Fallback if optional track columns have not been migrated yet
      if (
        error &&
        ("study_track" in patch ||
          "exam_targets" in patch ||
          "academic_stream" in patch ||
          "track_profiles" in patch ||
          "state" in patch)
      ) {
        const legacyPatch = { ...patch };
        delete legacyPatch.study_track;
        delete legacyPatch.exam_targets;
        delete legacyPatch.academic_stream;
        delete legacyPatch.track_profiles;
        delete legacyPatch.state;

        const { data: retryData, error: retryError } = await supabase
          .from("profiles")
          .upsert({
            id: userId,
            ...legacyPatch,
            updated_at: new Date().toISOString(),
          })
          .select("*")
          .single();

        if (!retryError && retryData) {
          const updated = {
            ...(retryData as UserProfile),
            study_track: patch.study_track ?? profile?.study_track,
            exam_targets: patch.exam_targets ?? profile?.exam_targets,
            academic_stream: patch.academic_stream ?? profile?.academic_stream,
            track_profiles: patch.track_profiles ?? profile?.track_profiles,
            state: patch.state ?? profile?.state,
          };
          setProfile(updated);
          syncThemeIfNeeded(updated.theme, updated.accent_color);
          return updated;
        }
      }
      return null;
    },
    [
      session?.user?.id,
      profile?.theme,
      profile?.accent_color,
      profile?.study_track,
      profile?.exam_targets,
      profile?.academic_stream,
      profile?.track_profiles,
      profile?.state,
    ]
  );

  const recordAttempt = useCallback(
    async (input: RecordAttemptInput) => {
      const userId = session?.user?.id;
      if (!userId) return;

      const submissionKey =
        input.submissionKey ||
        (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `${userId}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`);

      const safeTimeMs = Math.max(0, Math.round(input.timeSpentMs));
      const rpcPayload = {
        p_course_code: input.courseCode,
        p_section_title: input.sectionTitle,
        p_question_index: input.questionIndex,
        p_selected_answer: input.selectedAnswer,
        p_time_spent_ms: safeTimeMs,
        p_submission_key: submissionKey,
      };

      const applyServerResult = (res: {
        ok?: boolean;
        streakContinued?: boolean;
        profile?: {
          xp?: number;
          daily_questions_count?: number;
          streak_count?: number;
          longest_streak?: number;
          last_study_date?: string;
        };
      }) => {
        if (!res?.ok || !res.profile) return;
        const sp = res.profile;
        const nextStreak = Number(sp.streak_count ?? 1);
        const nextLongest = Number(sp.longest_streak ?? nextStreak);
        if (res.streakContinued) {
          const milestone = isStreakMilestone(nextStreak);
          track("streak_continued", {
            streak_count: nextStreak,
            is_milestone: milestone,
          });
          setStreakCelebration({
            streakCount: nextStreak,
            longestStreak: nextLongest,
            isMilestone: milestone,
          });
        }
        setProfile((prev) =>
          prev
            ? {
                ...prev,
                xp: Number(sp.xp ?? prev.xp),
                daily_questions_count: Number(
                  sp.daily_questions_count ?? prev.daily_questions_count
                ),
                streak_count: nextStreak,
                longest_streak: nextLongest,
                last_study_date: sp.last_study_date ?? prev.last_study_date,
              }
            : prev
        );
      };

      if (typeof navigator !== "undefined" && navigator.onLine === false) {
        enqueueOfflineWrite({
          kind: "question_attempt",
          payload: rpcPayload,
        });
        return;
      }

      try {
        const { data, error: rpcErr } = await supabase.rpc(
          "record_verified_attempt",
          rpcPayload
        );
        if (rpcErr) {
          enqueueOfflineWrite({
            kind: "question_attempt",
            payload: rpcPayload,
          });
          return;
        }
        applyServerResult(
          (data || {}) as {
            ok?: boolean;
            streakContinued?: boolean;
            profile?: {
              xp?: number;
              daily_questions_count?: number;
              streak_count?: number;
              longest_streak?: number;
              last_study_date?: string;
            };
          }
        );
      } catch {
        enqueueOfflineWrite({
          kind: "question_attempt",
          payload: rpcPayload,
        });
      }
    },
    [session?.user?.id]
  );

  const sessionUser = session?.user ?? null;

  const refreshProfile = useCallback(async () => {
    if (sessionUser?.id) {
      await loadOrCreateProfile(sessionUser.id, sessionUser);
    }
  }, [sessionUser, loadOrCreateProfile]);

  // Flush any queued offline attempts/sessions on sign-in, reconnect, or app foreground
  useEffect(() => {
    if (!session?.user?.id || typeof window === "undefined") return;
    void flushOfflineSyncQueue(supabase);

    const handleOnline = () => {
      void flushOfflineSyncQueue(supabase);
    };
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        void flushOfflineSyncQueue(supabase);
      }
    };

    window.addEventListener("online", handleOnline);
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      window.removeEventListener("online", handleOnline);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [session?.user?.id]);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    const redirectTo =
      typeof window !== "undefined"
        ? `${window.location.origin}/auth/callback`
        : undefined;

    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo,
        queryParams: {
          access_type: "offline",
          prompt: "select_account",
        },
      },
    });

    if (error) {
      setAuthError(error.message);
    }
  }, []);

  const signInWithGoogleIdToken = useCallback(
    async (idToken: string, nonce?: string): Promise<boolean> => {
      setAuthError(null);
      const { error } = await supabase.auth.signInWithIdToken({
        provider: "google",
        token: idToken,
        nonce,
      });

      if (error) {
        setAuthError(error.message);
        return false;
      }
      return true;
    },
    []
  );

  const signUpWithEmail = useCallback(
    async (input: {
      firstName: string;
      lastName: string;
      email: string;
      password: string;
      phone?: string;
    }): Promise<EmailAuthResult> => {
      setAuthError(null);
      const firstName = input.firstName.trim();
      const lastName = input.lastName.trim();
      const email = input.email.trim();
      const phone = input.phone?.trim() || "";
      const fullName = [firstName, lastName].filter(Boolean).join(" ");
      const emailRedirectTo =
        typeof window !== "undefined"
          ? `${window.location.origin}/auth/callback`
          : undefined;

      const { data, error } = await supabase.auth.signUp({
        email,
        password: input.password,
        options: {
          emailRedirectTo,
          data: {
            full_name: fullName || undefined,
            given_name: firstName || undefined,
            family_name: lastName || undefined,
            phone: phone || undefined,
          },
        },
      });

      if (error) {
        setAuthError(error.message);
        return { ok: false, error: error.message };
      }

      return { ok: true, needsEmailConfirmation: !data.session };
    },
    []
  );

  const signInWithEmail = useCallback(
    async (email: string, password: string): Promise<EmailAuthResult> => {
      setAuthError(null);
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        setAuthError(error.message);
        return { ok: false, error: error.message };
      }
      return { ok: true };
    },
    []
  );

  const sendMagicLink = useCallback(
    async (email: string): Promise<EmailAuthResult> => {
      setAuthError(null);
      const emailRedirectTo =
        typeof window !== "undefined"
          ? `${window.location.origin}/auth/callback`
          : undefined;

      const { error } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: { emailRedirectTo },
      });

      if (error) {
        setAuthError(error.message);
        return { ok: false, error: error.message };
      }
      return { ok: true, needsEmailConfirmation: true };
    },
    []
  );

  const sendPasswordReset = useCallback(
    async (email: string): Promise<EmailAuthResult> => {
      setAuthError(null);
      const redirectTo =
        typeof window !== "undefined"
          ? `${window.location.origin}/auth/callback`
          : undefined;

      const { error } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        { redirectTo }
      );

      if (error) {
        setAuthError(error.message);
        return { ok: false, error: error.message };
      }
      return { ok: true };
    },
    []
  );

  const signOut = useCallback(async () => {
    setAuthError(null);
    const { error } = await supabase.auth.signOut();
    if (error) {
      setAuthError(error.message);
    }
    loadedProfileUserRef.current = null;
    if (typeof window !== "undefined") {
      try {
        sessionStorage.removeItem("quizzy_active_tab");
      } catch {
        // Ignore storage errors
      }
    }
    setProfile(null);
    setResolvedTheme(applyThemeToDom("light", "#FF6A2B"));
  }, []);

  const user = session?.user ?? null;
  const { firstName: googleFirstName, fullName: googleFullName } = useMemo(
    () => extractNames(user),
    [user]
  );
  const firstName =
    (profile?.preferred_name || "").trim().slice(0, 30) ||
    googleFirstName ||
    "Scholar";
  const googleName = profile?.google_name || googleFullName;
  const fullName = firstName;
  const avatarUrl =
    (user?.user_metadata?.avatar_url as string | undefined) ||
    (user?.user_metadata?.picture as string | undefined) ||
    null;

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      session,
      profile,
      loading,
      firstName,
      fullName,
      googleName,
      avatarUrl,
      resolvedTheme,
      usdNgnRate,
      authError,
      signInWithGoogle,
      signInWithGoogleIdToken,
      signUpWithEmail,
      signInWithEmail,
      sendMagicLink,
      sendPasswordReset,
      signOut,
      updateProfile,
      applyAccentPreview,
      applyThemePreview,
      recordAttempt,
      refreshProfile,
    }),
    [
      user,
      session,
      profile,
      loading,
      firstName,
      fullName,
      googleName,
      avatarUrl,
      resolvedTheme,
      usdNgnRate,
      authError,
      signInWithGoogle,
      signInWithGoogleIdToken,
      signUpWithEmail,
      signInWithEmail,
      sendMagicLink,
      sendPasswordReset,
      signOut,
      updateProfile,
      applyAccentPreview,
      applyThemePreview,
      recordAttempt,
      refreshProfile,
    ]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
      {streakCelebration && profile && (
        <StreakCelebrationModal
          streakCount={streakCelebration.streakCount}
          longestStreak={streakCelebration.longestStreak}
          isMilestone={streakCelebration.isMilestone}
          studentName={firstName}
          school={profile.school}
          pidginMode={Boolean(profile.pidgin_mode)}
          hapticsEnabled={Boolean(profile.haptics_enabled)}
          onClose={() => setStreakCelebration(null)}
        />
      )}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
