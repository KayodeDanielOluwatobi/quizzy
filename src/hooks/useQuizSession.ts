"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/components/AuthProvider";
import { triggerHaptic } from "@/lib/haptics";
import { getCourseMeta } from "@/lib/brand";
import {
  enqueueOfflineWrite,
  getCachedSectionsForCourse,
  saveCourseSectionsToCache,
} from "@/lib/offlineCache";
import {
  isGermanQuestion,
  isMtfQuestion,
  scoreQuestion,
  type AiFeedbackResponse,
  type CourseFormat,
  type CourseSection,
  type FlatQuestion,
  type MtfAnswerMap,
  type UserAnswerValue,
} from "@/types/quiz";

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

const FALLBACK_CORRECT_OPENERS = [
  { id: "pc1", text: "omoooo, you got it sha 🌚" },
  { id: "pc3", text: "hmm, nice. you got it 🌝" },
  { id: "pc5", text: "you sabi" },
  { id: "pc10", text: "clean work 🙌" },
  { id: "sc1", text: "Spot on!" },
  { id: "sc2", text: "Clean answer." },
  { id: "sc3", text: "Nicely done!" },
];

const FALLBACK_WRONG_OPENERS = [
  { id: "pw3", text: "no jhor 😭" },
  { id: "pw4", text: "no nauuu 😭" },
  { id: "pw7", text: "hmmm, no 🌚" },
  { id: "pw15", text: "close, but not that one 🌚" },
  { id: "sw1", text: "Not quite this one." },
  { id: "sw2", text: "Good try, let's clear this up." },
  { id: "sw5", text: "Close, here is why." },
];

function pickFallbackOpener(
  isCorrect: boolean,
  recentIds: string[]
): { id: string; text: string } {
  const pool = isCorrect ? FALLBACK_CORRECT_OPENERS : FALLBACK_WRONG_OPENERS;
  const recentSet = new Set(recentIds.slice(-15));
  const fresh = pool.filter((item) => !recentSet.has(item.id));
  if (fresh.length > 0) {
    return fresh[Math.floor(Math.random() * fresh.length)];
  }
  let oldestPos = Infinity;
  let candidate = pool[0];
  for (const item of pool) {
    const pos = recentIds.lastIndexOf(item.id);
    if (pos < oldestPos) {
      oldestPos = pos;
      candidate = item;
    }
  }
  return candidate;
}

export function useQuizSession(params: {
  courseCode: string;
  courseTitle: string;
  sectionFilter: string | null;
  mode: "tutor" | "exam";
  durationMinutes: number;
  formatParam: string | null;
  fresh?: boolean;
}) {
  const router = useRouter();
  const { user, session, profile, firstName, fullName, recordAttempt } = useAuth();

  const {
    courseCode,
    courseTitle,
    sectionFilter,
    mode,
    durationMinutes,
    formatParam,
    fresh = false,
  } = params;

  const meta = getCourseMeta(courseCode, courseTitle);
  const courseFormat: CourseFormat =
    (formatParam as CourseFormat) || meta.format;
  const resolvedTitle = courseTitle || meta.title;
  const storagePrefix = `quizzy_${courseCode.replace(/\s+/g, "_")}_${mode}`;
  const tutorStorageKey = user
    ? `quizzy_tutor_${user.id}_${courseCode.replace(/\s+/g, "_")}${sectionFilter ? `_${sectionFilter.replace(/\s+/g, "_").slice(0, 40)}` : ""}`
    : null;

  const [sections, setSections] = useState<CourseSection[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [currentIdx, setCurrentIdx] = useState(0);
  const [userAnswers, setUserAnswers] = useState<Record<number, UserAnswerValue>>({});
  const [checkedMap, setCheckedMap] = useState<Record<number, boolean>>({});
  const [flaggedMap, setFlaggedMap] = useState<Record<number, boolean>>({});
  const [feedbackMap, setFeedbackMap] = useState<Record<number, AiFeedbackResponse>>({});
  const [loadingFeedbackIdx, setLoadingFeedbackIdx] = useState<number | null>(null);
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [sessionXp, setSessionXp] = useState(0);
  const [isFinalizing, setIsFinalizing] = useState(false);

  const recentOpenerIdsRef = useRef<string[]>([]);
  const hasAutoSubmittedRef = useRef(false);
  const isFinalizingRef = useRef(false);
  const loadedSessionKeyRef = useRef<string | null>(null);
  const sessionStartRef = useRef<number>(Date.now());
  const questionStartRef = useRef<number>(Date.now());

  const userId = user?.id ?? null;

  useEffect(() => {
    questionStartRef.current = Date.now();
  }, [currentIdx]);

  useEffect(() => {
    if (!userId) return;
    const sessionKey = `${userId}|${courseCode}|${sectionFilter || ""}|${mode}|${fresh ? "1" : "0"}`;
    // Prevent re-fetching and showing the loading spinner when the app resumes from background
    if (loadedSessionKeyRef.current === sessionKey) {
      return;
    }

    let active = true;

    async function fetchSections() {
      setIsLoading(true);
      setLoadError(null);

      try {
        let rawSections = await getCachedSectionsForCourse(
          courseCode,
          sectionFilter
        );

        if (rawSections.length > 0) {
          // Silently refresh cache in the background when online without disrupting active questions
          if (typeof navigator === "undefined" || navigator.onLine !== false) {
            let bgQuery = supabase
              .from("course_sections")
              .select("id, course_code, section_title, questions")
              .eq("course_code", courseCode)
              .order("id", { ascending: true });
            if (sectionFilter) {
              bgQuery = bgQuery.eq("section_title", sectionFilter);
            }
            bgQuery.then(({ data: bgData }) => {
              if (bgData && bgData.length > 0) {
                void saveCourseSectionsToCache(bgData as CourseSection[]);
              }
            });
          }
        } else {
          let query = supabase
            .from("course_sections")
            .select("id, course_code, section_title, questions")
            .eq("course_code", courseCode)
            .order("id", { ascending: true });

          if (sectionFilter) {
            query = query.eq("section_title", sectionFilter);
          }

          const { data, error } = await query;
          if (!active) return;

          if (error) {
            setLoadError(
              typeof navigator !== "undefined" && navigator.onLine === false
                ? "You are offline and this course is not cached yet. Connect once to save it."
                : error.message
            );
            setIsLoading(false);
            return;
          }

          rawSections = (data as CourseSection[] | null) || [];
          if (rawSections.length > 0) {
            void saveCourseSectionsToCache(rawSections);
          }
        }

        if (!active) return;

        if (rawSections.length === 0) {
          setLoadError(`No questions found for ${courseCode}.`);
          setIsLoading(false);
          return;
        }

        // Randomize MCQ option order at render time while preserving stacked question order in Tutor mode
        const withShuffledOptions = rawSections.map((sec) => ({
          ...sec,
          questions: sec.questions.map((q) =>
            isMtfQuestion(q) || isGermanQuestion(q)
              ? q
              : {
                  ...q,
                  options: shuffleArray(q.options),
                }
          ),
        }));

        if (mode === "exam" && typeof window !== "undefined") {
          const savedSections = localStorage.getItem(`${storagePrefix}_sections`);
          const savedAnswers = localStorage.getItem(`${storagePrefix}_answers`);
          const savedTime = localStorage.getItem(`${storagePrefix}_timeLeft`);
          const savedIdx = localStorage.getItem(`${storagePrefix}_currentIdx`);
          const savedFlags = localStorage.getItem(`${storagePrefix}_flagged`);

          if (savedSections && savedTime && !sectionFilter) {
            try {
              setSections(JSON.parse(savedSections));
              if (savedAnswers) setUserAnswers(JSON.parse(savedAnswers));
              if (savedFlags) setFlaggedMap(JSON.parse(savedFlags));
              if (savedIdx) setCurrentIdx(parseInt(savedIdx, 10) || 0);
              setTimeLeft(parseInt(savedTime, 10) || durationMinutes * 60);
              loadedSessionKeyRef.current = sessionKey;
              setIsLoading(false);
              return;
            } catch {
              // Fall through cleanly
            }
          }

          const prepared = withShuffledOptions.map((sec) => ({
            ...sec,
            questions: shuffleArray(sec.questions),
          }));
          setSections(prepared);
          setTimeLeft(durationMinutes * 60);
          if (!sectionFilter) {
            localStorage.setItem(`${storagePrefix}_sections`, JSON.stringify(prepared));
          }
        } else {
          setSections(withShuffledOptions);

          const totalQ = withShuffledOptions.reduce(
            (acc, sec) => acc + sec.questions.length,
            0
          );

          if (fresh && tutorStorageKey && typeof window !== "undefined") {
            localStorage.removeItem(tutorStorageKey);
            try {
              const nextUrl = new URL(window.location.href);
              if (nextUrl.searchParams.has("fresh")) {
                nextUrl.searchParams.delete("fresh");
                window.history.replaceState(
                  window.history.state,
                  "",
                  nextUrl.toString()
                );
              }
            } catch {
              // Ignore history API errors
            }
          } else if (tutorStorageKey && typeof window !== "undefined") {
            let restoredFromLocal = false;
            const savedTutorRaw = localStorage.getItem(tutorStorageKey);
            if (savedTutorRaw) {
              try {
                const saved = JSON.parse(savedTutorRaw) as {
                  currentIdx?: number;
                  userAnswers?: Record<number, UserAnswerValue>;
                  checkedMap?: Record<number, boolean>;
                  feedbackMap?: Record<number, AiFeedbackResponse>;
                };
                const safeIdx = Math.max(
                  0,
                  Math.min(Math.max(0, totalQ - 1), saved.currentIdx || 0)
                );
                setCurrentIdx(safeIdx);
                if (saved.userAnswers) setUserAnswers(saved.userAnswers);
                if (saved.checkedMap) setCheckedMap(saved.checkedMap);
                if (saved.feedbackMap) setFeedbackMap(saved.feedbackMap);
                restoredFromLocal = true;
              } catch {
                // Ignore malformed saved tutor progress
              }
            }

            if (!restoredFromLocal && totalQ > 0) {
              const { data: attemptRows } = await supabase
                .from("question_attempts")
                .select("section_title, question_index")
                .eq("user_id", userId)
                .eq("course_code", courseCode);

              if (!active) return;

              if (attemptRows && attemptRows.length > 0) {
                const attemptedSet = new Set(
                  attemptRows.map((r) => `${r.section_title}::${r.question_index}`)
                );
                let g = 0;
                let firstUnanswered = -1;
                let highestAttempted = 0;

                withShuffledOptions.forEach((sec) => {
                  sec.questions.forEach((_q, qIdx) => {
                    const key = `${sec.section_title}::${qIdx}`;
                    if (attemptedSet.has(key)) {
                      highestAttempted = Math.max(highestAttempted, g);
                    } else if (firstUnanswered === -1) {
                      firstUnanswered = g;
                    }
                    g++;
                  });
                });

                const resumeIdx =
                  firstUnanswered !== -1
                    ? firstUnanswered
                    : Math.min(totalQ - 1, highestAttempted);
                if (resumeIdx > 0) {
                  setCurrentIdx(resumeIdx);
                }
              }
            }
          }
        }

        loadedSessionKeyRef.current = sessionKey;
      } catch (err) {
        if (!active) return;
        setLoadError(
          err instanceof Error ? err.message : "Failed to load course questions."
        );
      } finally {
        if (active) setIsLoading(false);
      }
    }

    fetchSections();
    return () => {
      active = false;
    };
  }, [
    userId,
    courseCode,
    sectionFilter,
    mode,
    durationMinutes,
    storagePrefix,
    fresh,
    tutorStorageKey,
  ]);

  // Autosave tutor mode progress so students resume right where they stopped
  useEffect(() => {
    if (
      mode !== "tutor" ||
      isLoading ||
      !tutorStorageKey ||
      sections.length === 0 ||
      typeof window === "undefined"
    ) {
      return;
    }

    const totalQ = sections.reduce((acc, s) => acc + s.questions.length, 0);
    let running = 0;
    let activeSectionTitle = sections[0]?.section_title || "";
    for (const sec of sections) {
      if (currentIdx < running + sec.questions.length) {
        activeSectionTitle = sec.section_title;
        break;
      }
      running += sec.questions.length;
    }

    localStorage.setItem(
      tutorStorageKey,
      JSON.stringify({
        currentIdx,
        totalQuestions: totalQ,
        sectionTitle: activeSectionTitle,
        userAnswers,
        checkedMap,
        feedbackMap,
        updatedAt: new Date().toISOString(),
      })
    );
  }, [
    mode,
    isLoading,
    tutorStorageKey,
    sections,
    currentIdx,
    userAnswers,
    checkedMap,
    feedbackMap,
  ]);

  // Autosave exam mode state
  useEffect(() => {
    if (mode !== "exam" || isLoading || sectionFilter || typeof window === "undefined") {
      return;
    }
    localStorage.setItem(`${storagePrefix}_answers`, JSON.stringify(userAnswers));
    localStorage.setItem(`${storagePrefix}_currentIdx`, String(currentIdx));
    localStorage.setItem(`${storagePrefix}_flagged`, JSON.stringify(flaggedMap));
  }, [mode, isLoading, sectionFilter, storagePrefix, userAnswers, currentIdx, flaggedMap]);

  useEffect(() => {
    if (mode !== "exam" || timeLeft === null || sectionFilter || typeof window === "undefined") {
      return;
    }
    localStorage.setItem(`${storagePrefix}_timeLeft`, String(timeLeft));
  }, [mode, timeLeft, sectionFilter, storagePrefix]);

  const flatQuestions = useMemo<FlatQuestion[]>(() => {
    const out: FlatQuestion[] = [];
    let g = 0;
    sections.forEach((sec, sIdx) => {
      sec.questions.forEach((q, qIdx) => {
        out.push({
          question: q,
          sectionId: sec.id,
          sectionTitle: sec.section_title,
          sectionIndex: sIdx,
          questionIndexInSection: qIdx,
          globalIndex: g,
        });
        g++;
      });
    });
    return out;
  }, [sections]);

  const totalQuestions = flatQuestions.length;
  const activeItem = flatQuestions[currentIdx] || null;
  const question = activeItem?.question || null;
  const selectedAnswer = userAnswers[currentIdx];
  const isChecked = mode === "tutor" && Boolean(checkedMap[currentIdx]);

  const finalizeSession = useCallback(async () => {
    if (isFinalizingRef.current) return;
    isFinalizingRef.current = true;
    setIsFinalizing(true);

    let earnedTotal = 0;
    let answeredCount = 0;
    flatQuestions.forEach((item) => {
      const res = scoreQuestion(item.question, userAnswers[item.globalIndex]);
      if (res.isAnswered) answeredCount += 1;
      earnedTotal += res.earned;
    });

    const elapsedSeconds = Math.max(
      1,
      Math.round((Date.now() - sessionStartRef.current) / 1000)
    );
    const completedAt = new Date().toISOString();
    const xpEarned = sessionXp || Math.round(earnedTotal * 10);
    const accuracyPct =
      totalQuestions > 0
        ? Math.min(100, Math.max(0, Math.round((earnedTotal / totalQuestions) * 100)))
        : 0;

    if (typeof window !== "undefined") {
      localStorage.setItem(
        "quizzy_lastReview",
        JSON.stringify({
          courseCode,
          courseTitle: resolvedTitle,
          courseFormat,
          mode,
          studentName: firstName || fullName || "Scholar",
          sections,
          userAnswers,
          elapsedSeconds,
          xpEarned,
          lastOpener:
            feedbackMap[currentIdx]?.opener ||
            (earnedTotal / Math.max(1, totalQuestions) >= 0.7
              ? "omoooo, you sabi"
              : "clean effort, keep pushing"),
          completedAt,
        })
      );

      localStorage.removeItem(`${storagePrefix}_sections`);
      localStorage.removeItem(`${storagePrefix}_answers`);
      localStorage.removeItem(`${storagePrefix}_timeLeft`);
      localStorage.removeItem(`${storagePrefix}_currentIdx`);
      localStorage.removeItem(`${storagePrefix}_flagged`);
      if (mode === "tutor" && tutorStorageKey) {
        localStorage.removeItem(tutorStorageKey);
      }
    }

    if (user?.id && totalQuestions > 0 && answeredCount > 0) {
      const sessionPayload = {
        user_id: user.id,
        course_code: courseCode,
        course_title: resolvedTitle,
        mode,
        score: Number(earnedTotal.toFixed(2)),
        total_questions: totalQuestions,
        accuracy_pct: accuracyPct,
        elapsed_seconds: elapsedSeconds,
        xp_earned: xpEarned,
        completed_at: completedAt,
      };
      if (typeof navigator !== "undefined" && navigator.onLine === false) {
        enqueueOfflineWrite({
          kind: "quiz_session",
          payload: sessionPayload,
        });
      } else {
        try {
          const { error: insertErr } = await supabase
            .from("quiz_sessions")
            .insert(sessionPayload);
          if (insertErr) {
            enqueueOfflineWrite({
              kind: "quiz_session",
              payload: sessionPayload,
            });
          }
        } catch {
          enqueueOfflineWrite({
            kind: "quiz_session",
            payload: sessionPayload,
          });
        }
      }

      if (mode === "exam") {
        const avgTimeMs = Math.max(
          0,
          Math.round((elapsedSeconds * 1000) / Math.max(1, answeredCount))
        );
        const examAttemptPayloads = flatQuestions
          .map((item) => {
            const res = scoreQuestion(
              item.question,
              userAnswers[item.globalIndex]
            );
            if (!res.isAnswered) return null;
            return {
              user_id: user.id,
              course_code: courseCode,
              section_title: item.sectionTitle,
              question_index: item.questionIndexInSection,
              is_correct: res.isFullyCorrect,
              earned_score: res.earned,
              time_spent_ms: avgTimeMs,
            };
          })
          .filter((row): row is NonNullable<typeof row> => row !== null);

        if (examAttemptPayloads.length > 0) {
          if (typeof navigator !== "undefined" && navigator.onLine === false) {
            examAttemptPayloads.forEach((payload) => {
              enqueueOfflineWrite({
                kind: "question_attempt",
                payload,
              });
            });
          } else {
            try {
              const { error: attemptInsertErr } = await supabase
                .from("question_attempts")
                .insert(examAttemptPayloads);
              if (attemptInsertErr) {
                examAttemptPayloads.forEach((payload) => {
                  enqueueOfflineWrite({
                    kind: "question_attempt",
                    payload,
                  });
                });
              }
            } catch {
              examAttemptPayloads.forEach((payload) => {
                enqueueOfflineWrite({
                  kind: "question_attempt",
                  payload,
                });
              });
            }
          }
        }
      }
    }

    const paramsOut = new URLSearchParams({
      course: courseCode,
      title: resolvedTitle,
      format: courseFormat,
      mode,
      score: earnedTotal.toFixed(2),
      total: String(totalQuestions),
    });
    router.push(`/results?${paramsOut.toString()}`);
  }, [
    flatQuestions,
    userAnswers,
    user?.id,
    courseCode,
    resolvedTitle,
    courseFormat,
    mode,
    firstName,
    fullName,
    sections,
    sessionXp,
    feedbackMap,
    currentIdx,
    totalQuestions,
    storagePrefix,
    tutorStorageKey,
    router,
  ]);

  // Timer countdown for exam mode
  useEffect(() => {
    if (mode !== "exam" || timeLeft === null) return;
    if (timeLeft <= 0) {
      if (!hasAutoSubmittedRef.current && totalQuestions > 0) {
        hasAutoSubmittedRef.current = true;
        finalizeSession();
      }
      return;
    }
    const id = setInterval(() => {
      setTimeLeft((prev) => (prev !== null && prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [mode, timeLeft, totalQuestions, finalizeSession]);

  const selectMcqOption = useCallback(
    (opt: string) => {
      if (isChecked) return;
      triggerHaptic("tap", profile?.haptics_enabled ?? true);
      setUserAnswers((prev) => ({ ...prev, [currentIdx]: opt }));
    },
    [isChecked, currentIdx, profile?.haptics_enabled]
  );

  const selectMtfOption = useCallback(
    (stmtIdx: number, val: "T" | "F") => {
      if (isChecked) return;
      triggerHaptic("tap", profile?.haptics_enabled ?? true);
      setUserAnswers((prev) => {
        const existing =
          prev[currentIdx] && typeof prev[currentIdx] === "object"
            ? ({ ...(prev[currentIdx] as MtfAnswerMap) } as MtfAnswerMap)
            : {};
        if (existing[stmtIdx] === val) {
          delete existing[stmtIdx];
        } else {
          existing[stmtIdx] = val;
        }
        return { ...prev, [currentIdx]: existing };
      });
    },
    [isChecked, currentIdx, profile?.haptics_enabled]
  );

  const setGermanAnswer = useCallback(
    (val: string) => {
      if (isChecked) return;
      setUserAnswers((prev) => ({ ...prev, [currentIdx]: val }));
    },
    [isChecked, currentIdx]
  );

  const checkCurrentAnswer = useCallback(async () => {
    if (!question || !activeItem || isChecked) return;
    const result = scoreQuestion(question, selectedAnswer);
    if (!result.isAnswered) return;

    setCheckedMap((prev) => ({ ...prev, [currentIdx]: true }));
    setLoadingFeedbackIdx(currentIdx);

    const hapticsOn = profile?.haptics_enabled ?? true;
    triggerHaptic(result.isFullyCorrect ? "correct" : "wrong", hapticsOn);
    setSessionXp((prev) => prev + (result.isFullyCorrect ? 10 : 3));

    const timeSpentMs = Date.now() - questionStartRef.current;
    recordAttempt({
      courseCode,
      sectionTitle: activeItem.sectionTitle,
      questionIndex: activeItem.questionIndexInSection,
      isCorrect: result.isFullyCorrect,
      earnedScore: result.earned,
      timeSpentMs,
    });

    const fallbackText =
      question.explanation ||
      "Look closely at the highlighted correct answer and trace why it fits best.";
    const fallbackTakeaway =
      fallbackText.split(/(?<=[.!?])\s+/)[0] ||
      "Write down the key rule behind the correct option.";

    let fallbackTimer: ReturnType<typeof setTimeout> | null = null;
    let fallbackApplied = false;
    const idxAtCall = currentIdx;
    const explainStartMs = Date.now();

    const rememberOpenerId = (id?: string) => {
      if (!id) return;
      recentOpenerIdsRef.current = [...recentOpenerIdsRef.current, id].slice(-15);
    };

    const applyFallback = () => {
      if (fallbackApplied) return;
      fallbackApplied = true;
      const chosen = pickFallbackOpener(
        result.isFullyCorrect,
        recentOpenerIdsRef.current
      );
      rememberOpenerId(chosen.id);
      setFeedbackMap((prev) => {
        if (prev[idxAtCall]) return prev;
        return {
          ...prev,
          [idxAtCall]: {
            opener: chosen.text,
            openerId: chosen.id,
            feedback: fallbackText,
            keyTakeaway: fallbackTakeaway,
            source: "companion-fallback",
            provider: "fallback",
            latencyMs: Date.now() - explainStartMs,
          },
        };
      });
      setLoadingFeedbackIdx((curr) => (curr === idxAtCall ? null : curr));
    };

    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      applyFallback();
      return;
    }

    // Wait up to 2s for AI explanation, and lock once fallback renders
    fallbackTimer = setTimeout(applyFallback, 2000);

    try {
      const res = await fetch("/api/explain", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(session?.access_token
            ? { Authorization: `Bearer ${session.access_token}` }
            : {}),
        },
        body: JSON.stringify({
          studentName: firstName || "Scholar",
          courseTitle: `${courseCode} · ${resolvedTitle}`,
          moduleTitle: activeItem.sectionTitle,
          question: question.question,
          questionType: isMtfQuestion(question)
            ? "mtf"
            : isGermanQuestion(question)
              ? "german"
              : "mcq",
          selectedAnswer,
          correctAnswer: question.correct,
          options: isGermanQuestion(question) ? [] : question.options,
          isCorrect: result.isFullyCorrect,
          earnedScore: result.earned,
          baseExplanation: question.explanation || "",
          pidginMode: profile?.pidgin_mode ?? true,
          school: profile?.school || "FUTA, Akure",
          gender: profile?.gender || "prefer_not_to_say",
          difficulty: question.difficulty || "medium",
          lastOpenerId:
            recentOpenerIdsRef.current[recentOpenerIdsRef.current.length - 1] ||
            "",
          recentOpenerIds: recentOpenerIdsRef.current,
        }),
      });

      if (res.ok) {
        const data = (await res.json()) as AiFeedbackResponse;
        if (data?.feedback) {
          if (!fallbackApplied) {
            rememberOpenerId(data.openerId);
            const enriched: AiFeedbackResponse = {
              ...data,
              latencyMs: data.latencyMs ?? Date.now() - explainStartMs,
            };
            setFeedbackMap((prev) => {
              if (prev[idxAtCall]) return prev;
              return { ...prev, [idxAtCall]: enriched };
            });
          }
        } else {
          applyFallback();
        }
      } else {
        applyFallback();
      }
    } catch {
      applyFallback();
    } finally {
      if (fallbackTimer) clearTimeout(fallbackTimer);
      setLoadingFeedbackIdx((curr) => (curr === idxAtCall ? null : curr));
    }
  }, [
    question,
    activeItem,
    isChecked,
    selectedAnswer,
    currentIdx,
    profile,
    recordAttempt,
    courseCode,
    resolvedTitle,
    session?.access_token,
    firstName,
  ]);

  const goNext = useCallback(() => {
    triggerHaptic("tap", profile?.haptics_enabled ?? true);
    if (currentIdx < totalQuestions - 1) {
      setCurrentIdx((p) => p + 1);
    } else {
      finalizeSession();
    }
  }, [currentIdx, totalQuestions, finalizeSession, profile?.haptics_enabled]);

  const goPrev = useCallback(() => {
    if (currentIdx > 0) {
      triggerHaptic("tap", profile?.haptics_enabled ?? true);
      setCurrentIdx((p) => p - 1);
    }
  }, [currentIdx, profile?.haptics_enabled]);

  return {
    sections,
    flatQuestions,
    totalQuestions,
    activeItem,
    question,
    currentIdx,
    setCurrentIdx,
    userAnswers,
    selectedAnswer,
    checkedMap,
    isChecked,
    flaggedMap,
    setFlaggedMap,
    feedbackMap,
    loadingFeedbackIdx,
    isLoading,
    loadError,
    timeLeft,
    courseFormat,
    resolvedTitle,
    isFinalizing,
    selectMcqOption,
    selectMtfOption,
    setGermanAnswer,
    checkCurrentAnswer,
    goNext,
    goPrev,
    finalizeSession,
  };
}
