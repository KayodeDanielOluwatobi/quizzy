"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { getAccentSwatch } from "@/lib/brand";
import type { UserProfile } from "@/types/quiz";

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
  avatarUrl: string | null;
  authError: string | null;
  signInWithGoogle: () => Promise<void>;
  signInWithGoogleIdToken: (idToken: string, nonce?: string) => Promise<boolean>;
  signOut: () => Promise<void>;
  updateProfile: (patch: Partial<UserProfile>) => Promise<UserProfile | null>;
  applyAccentPreview: (hex: string) => void;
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

function applyCssAccent(hex?: string | null) {
  if (typeof document === "undefined") return;
  const swatch = getAccentSwatch(hex);
  const root = document.documentElement;
  root.style.setProperty("--accent", swatch.hex);
  root.style.setProperty("--accent-tint", swatch.tint);
  root.style.setProperty("--on-accent", swatch.onAccent);
  root.style.setProperty("--accent-glow", swatch.glow);
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const loadOrCreateProfile = useCallback(async (userId: string) => {
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .maybeSingle();

    if (error) {
      return null;
    }

    if (data) {
      const p = data as UserProfile;
      // Reset daily count visually if last_study_date is not today
      const today = getLocalDateKey();
      const normalized: UserProfile =
        p.last_study_date === today
          ? p
          : { ...p, daily_questions_count: 0 };
      setProfile(normalized);
      applyCssAccent(normalized.accent_color);
      return normalized;
    }

    const defaultRow: Partial<UserProfile> & { id: string } = {
      id: userId,
      school: "FUTA, Akure",
      department: "Electrical and Electronics Engineering",
      level: "300L",
      gender: "prefer_not_to_say",
      accent_color: "#FF6A2B",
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
      applyCssAccent(p.accent_color);
      return p;
    }
    return null;
  }, []);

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
          await loadOrCreateProfile(currentSession.user.id);
        } else {
          setProfile(null);
          applyCssAccent("#FF6A2B");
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
    } = supabase.auth.onAuthStateChange(async (_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession);
      if (nextSession?.user?.id) {
        await loadOrCreateProfile(nextSession.user.id);
      } else {
        setProfile(null);
        applyCssAccent("#FF6A2B");
      }
      setLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [loadOrCreateProfile]);

  const applyAccentPreview = useCallback((hex: string) => {
    applyCssAccent(hex);
    setProfile((prev) => (prev ? { ...prev, accent_color: hex } : prev));
  }, []);

  const updateProfile = useCallback(
    async (patch: Partial<UserProfile>) => {
      const userId = session?.user?.id;
      if (!userId) return null;

      if (patch.accent_color) {
        applyCssAccent(patch.accent_color);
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
        applyCssAccent(updated.accent_color);
        return updated;
      }
      return null;
    },
    [session?.user?.id]
  );

  const recordAttempt = useCallback(
    async (input: RecordAttemptInput) => {
      const userId = session?.user?.id;
      if (!userId) return;

      await supabase.from("question_attempts").insert({
        user_id: userId,
        course_code: input.courseCode,
        section_title: input.sectionTitle,
        question_index: input.questionIndex,
        is_correct: input.isCorrect,
        earned_score: input.earnedScore,
        time_spent_ms: Math.max(0, Math.round(input.timeSpentMs)),
      });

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
      await loadOrCreateProfile(session.user.id);
    }
  }, [session?.user?.id, loadOrCreateProfile]);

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
    setProfile(null);
    applyCssAccent("#FF6A2B");
  }, []);

  const user = session?.user ?? null;
  const { firstName, fullName } = useMemo(() => extractNames(user), [user]);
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
      avatarUrl,
      authError,
      signInWithGoogle,
      signInWithGoogleIdToken,
      signOut,
      updateProfile,
      applyAccentPreview,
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
      avatarUrl,
      authError,
      signInWithGoogle,
      signInWithGoogleIdToken,
      signOut,
      updateProfile,
      applyAccentPreview,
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
