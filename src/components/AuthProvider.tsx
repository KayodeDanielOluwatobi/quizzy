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
import { getAccentSwatch } from "@/lib/brand";
import { enqueueOfflineWrite, flushOfflineSyncQueue } from "@/lib/offlineCache";
import type { ThemePreference, UserProfile } from "@/types/quiz";

interface RecordAttemptInput {
  courseCode: string;
  sectionTitle: string;
  questionIndex: number;
  isCorrect: boolean;
  earnedScore: number;
  timeSpentMs: number;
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
  signOut: () => Promise<void>;
  updateProfile: (patch: Partial<UserProfile>) => Promise<UserProfile | null>;
  applyAccentPreview: (hex: string) => void;
  applyThemePreview: (theme: ThemePreference) => void;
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

function applyCssAccent(
  hex?: string | null,
  resolvedTheme: "light" | "dark" = "light"
) {
  if (typeof document === "undefined") return;
  const swatch = getAccentSwatch(hex);
  const root = document.documentElement;
  root.dataset.accent = swatch.id;
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem("quizzy_accent", swatch.hex);
    } catch {
      // Ignore storage errors
    }
  }
  const isDark = resolvedTheme === "dark";
  const isBlack = swatch.id === "black";

  if (isDark && isBlack) {
    root.style.setProperty("--accent", "#F4F1EC");
    root.style.setProperty("--accent-tint", "rgba(244, 241, 236, 0.14)");
    root.style.setProperty("--on-accent", "#14130F");
    root.style.setProperty("--accent-glow", "rgba(244, 241, 236, 0.14)");
  } else {
    const effectiveHex = isDark && swatch.darkHex ? swatch.darkHex : swatch.hex;
    const effectiveOnAccent =
      isDark && swatch.darkOnAccent ? swatch.darkOnAccent : swatch.onAccent;
    const effectiveGlow =
      isDark && swatch.darkGlow ? swatch.darkGlow : swatch.glow;

    root.style.setProperty("--accent", effectiveHex);
    root.style.setProperty(
      "--accent-tint",
      isDark
        ? `color-mix(in srgb, ${effectiveHex} 20%, #1E1C18)`
        : swatch.tint
    );
    root.style.setProperty("--on-accent", effectiveOnAccent);
    root.style.setProperty("--accent-glow", effectiveGlow);
  }

  root.style.setProperty(
    "--accent-on-dark",
    isBlack ? "#FFFFFF" : swatch.darkHex ?? swatch.hex
  );
  root.style.setProperty(
    "--on-accent-dark",
    isBlack ? "#1C1B19" : swatch.darkOnAccent ?? swatch.onAccent
  );
}

function applyThemeToDom(
  pref?: ThemePreference | null,
  accentHex?: string | null
): "light" | "dark" {
  const safePref: ThemePreference =
    pref === "dark" || pref === "auto" ? pref : "light";
  const resolved = resolveEffectiveTheme(safePref);

  if (typeof document !== "undefined") {
    document.documentElement.dataset.theme = resolved;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute("content", resolved === "dark" ? "#14130F" : "#F4F1EC");
    }
  }
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem("quizzy_theme", safePref);
    } catch {
      // Ignore storage errors
    }
  }
  applyCssAccent(accentHex, resolved);
  return resolved;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [resolvedTheme, setResolvedTheme] = useState<"light" | "dark">("light");
  const [usdNgnRate, setUsdNgnRate] = useState<number>(1400);
  const loadedProfileUserRef = useRef<string | null>(null);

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
          supabase
            .from("profiles")
            .update({
              streak_count: 0,
              updated_at: new Date().toISOString(),
            })
            .eq("id", userId)
            .then(() => {});
        }

        const normalized: UserProfile = {
          ...p,
          theme: p.theme || "light",
          plan: p.plan || "free",
          notifications_enabled: Boolean(p.notifications_enabled),
          preferred_name: p.preferred_name ?? (defaultFirst || null),
          google_name: p.google_name ?? (defaultFull || null),
          streak_count: nextStreak,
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

      const defaultRow: Partial<UserProfile> & { id: string } = {
        id: userId,
        preferred_name: defaultFirst || "Scholar",
        google_name: defaultFull || null,
        school: "FUTA, Akure",
        department: "Electrical and Electronics Engineering",
        level: "300L",
        gender: "prefer_not_to_say",
        accent_color: "#FF6A2B",
        theme: "light",
        plan: "free",
        notifications_enabled: false,
        pidgin_mode: true,
        haptics_enabled: true,
        xp: 0,
        streak_count: 0,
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
      setResolvedTheme(applyThemeToDom("auto", activeAccentHex));
    };
    mq.addEventListener("change", handleChange);
    return () => mq.removeEventListener("change", handleChange);
  }, [activeThemePref, activeAccentHex]);

  const applyAccentPreview = useCallback(
    (hex: string) => {
      setProfile((prev) => {
        const themePref = prev?.theme || "light";
        setResolvedTheme(applyThemeToDom(themePref, hex));
        return prev ? { ...prev, accent_color: hex } : prev;
      });
    },
    []
  );

  const applyThemePreview = useCallback((theme: ThemePreference) => {
    setProfile((prev) => {
      const hex = prev?.accent_color || "#FF6A2B";
      setResolvedTheme(applyThemeToDom(theme, hex));
      return prev ? { ...prev, theme } : prev;
    });
  }, []);

  const updateProfile = useCallback(
    async (patch: Partial<UserProfile>) => {
      const userId = session?.user?.id;
      if (!userId) return null;

      if (patch.accent_color || patch.theme) {
        setResolvedTheme(
          applyThemeToDom(
            patch.theme ?? profile?.theme ?? "light",
            patch.accent_color ?? profile?.accent_color ?? "#FF6A2B"
          )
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
        setResolvedTheme(applyThemeToDom(updated.theme, updated.accent_color));
        return updated;
      }

      // Fallback if optional track columns have not been migrated yet
      if (
        error &&
        ("study_track" in patch ||
          "exam_targets" in patch ||
          "academic_stream" in patch)
      ) {
        const legacyPatch = { ...patch };
        delete legacyPatch.study_track;
        delete legacyPatch.exam_targets;
        delete legacyPatch.academic_stream;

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
          };
          setProfile(updated);
          setResolvedTheme(applyThemeToDom(updated.theme, updated.accent_color));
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
    ]
  );

  const recordAttempt = useCallback(
    async (input: RecordAttemptInput) => {
      const userId = session?.user?.id;
      if (!userId) return;

      const attemptPayload = {
        user_id: userId,
        course_code: input.courseCode,
        section_title: input.sectionTitle,
        question_index: input.questionIndex,
        is_correct: input.isCorrect,
        earned_score: input.earnedScore,
        time_spent_ms: Math.max(0, Math.round(input.timeSpentMs)),
      };

      if (typeof navigator !== "undefined" && navigator.onLine === false) {
        enqueueOfflineWrite({
          kind: "question_attempt",
          payload: attemptPayload,
        });
      } else {
        try {
          const { error: insertErr } = await supabase
            .from("question_attempts")
            .insert(attemptPayload);
          if (insertErr) {
            enqueueOfflineWrite({
              kind: "question_attempt",
              payload: attemptPayload,
            });
          }
        } catch {
          enqueueOfflineWrite({
            kind: "question_attempt",
            payload: attemptPayload,
          });
        }
      }

      const today = getLocalDateKey();
      const yesterday = getYesterdayKey();

      setProfile((prev) => {
        if (!prev) return prev;
        const isSameDay = prev.last_study_date === today;
        const wasYesterday = prev.last_study_date === yesterday;
        const nextDaily = isSameDay ? prev.daily_questions_count + 1 : 1;
        const nextStreak = isSameDay
          ? Math.max(1, prev.streak_count)
          : wasYesterday
            ? prev.streak_count + 1
            : 1;
        const xpGain = input.isCorrect ? 10 : 3;
        const nextXp = prev.xp + xpGain;

        // Persist asynchronously
        supabase
          .from("profiles")
          .update({
            xp: nextXp,
            daily_questions_count: nextDaily,
            streak_count: nextStreak,
            last_study_date: today,
            updated_at: new Date().toISOString(),
          })
          .eq("id", userId)
          .then(() => {});

        return {
          ...prev,
          xp: nextXp,
          daily_questions_count: nextDaily,
          streak_count: nextStreak,
          last_study_date: today,
        };
      });
    },
    [session?.user?.id]
  );

  const refreshProfile = useCallback(async () => {
    if (session?.user?.id) {
      await loadOrCreateProfile(session.user.id, session.user);
    }
  }, [session?.user, loadOrCreateProfile]);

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
      signOut,
      updateProfile,
      applyAccentPreview,
      applyThemePreview,
      recordAttempt,
      refreshProfile,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
