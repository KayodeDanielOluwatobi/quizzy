export type QuestionType = "mcq" | "mtf";
export type CourseFormat = "cbt" | "theory" | "practical";

export interface QuestionSource {
  type: "lecture_note" | "past_question" | "textbook";
  title: string;
  page?: string;
  session?: string;
  question_number?: string;
  excerpt?: string;
  url?: string;
}

export interface McqQuestion {
  id?: number | string;
  type?: "mcq";
  question: string;
  options: string[];
  correct: string;
  explanation?: string;
  sources?: QuestionSource[];
  difficulty?: "easy" | "medium" | "hard";
}

export interface MtfQuestion {
  id?: number | string;
  type: "mtf";
  question: string;
  options: string[];
  correct: ("T" | "F")[];
  explanation?: string;
  sources?: QuestionSource[];
  difficulty?: "easy" | "medium" | "hard";
}

export type QuizQuestion = McqQuestion | MtfQuestion;

export interface CourseSection {
  id: number;
  course_code: string;
  section_title: string;
  questions: QuizQuestion[];
}

export interface CourseSummary {
  code: string;
  title: string;
  deptBadge: string;
  icon?: string;
  format: CourseFormat;
  sectionCount: number;
  questionCount: number;
  hasMtf: boolean;
  hasMcq: boolean;
  modules: string[];
}

export interface FlatQuestion {
  question: QuizQuestion;
  sectionId: number;
  sectionTitle: string;
  sectionIndex: number;
  questionIndexInSection: number;
  globalIndex: number;
}

export type MtfAnswerMap = Record<number, "T" | "F">;
export type UserAnswerValue = string | MtfAnswerMap;

export interface AiFeedbackResponse {
  opener: string;
  openerId: string;
  feedback: string;
  keyTakeaway: string;
  source: "ai" | "companion-fallback";
  provider?: "groq" | "gemini" | "fallback";
  latencyMs?: number;
}

export type ThemePreference = "light" | "dark" | "auto";
export type SubscriptionPlan = "free" | "premium";

export interface StudyMaterial {
  id: string;
  course_code: string;
  section_title: string | null;
  title: string;
  url: string;
  material_type: string;
  description: string | null;
}

export interface StudyYouTubeVideo {
  videoId: string;
  title: string;
  channelTitle: string;
  duration?: string;
  thumbnailUrl: string;
  url: string;
}

export interface StudyPrerequisite {
  concept: string;
  explanation: string;
}

export interface StudyOverviewSection {
  heading: string;
  body: string;
  bullets?: string[];
  callout?: string;
}

export interface StudyDiagramStep {
  label: string;
  detail: string;
}

export interface StudyReferenceLink {
  title: string;
  url: string;
  source: string;
  snippet?: string;
}

export interface StudyWikimediaImage {
  title: string;
  imageUrl: string;
  pageUrl: string;
  attribution?: string;
}

export interface StudyOverviewContent {
  title: string;
  prerequisites: StudyPrerequisite[];
  sections: StudyOverviewSection[];
  analogy: string;
  memoryAnchor: string;
  diagram?: {
    title: string;
    steps: StudyDiagramStep[];
  };
  wikimediaImage?: StudyWikimediaImage | null;
  wikimediaImages?: StudyWikimediaImage[];
  referenceLinks: StudyReferenceLink[];
  youtubeSearchQuery?: string;
  wikimediaSearchTerm?: string;
  imageSearchQueries?: string[];
  academicDomain?: "biomedical" | "engineering" | "math" | "general";
}

export interface StudyOverviewResponse {
  cached: boolean;
  materials: StudyMaterial[];
  overview: StudyOverviewContent;
  youtubeVideos: StudyYouTubeVideo[];
  modelUsed: string;
}

export type StudyTrack = "university" | "secondary" | "scholarship";

export interface UserProfile {
  id: string;
  preferred_name: string | null;
  google_name: string | null;
  phone?: string | null;
  invite_code?: string | null;
  referred_by_code?: string | null;
  study_track?: StudyTrack;
  exam_targets?: string[];
  academic_stream?: string | null;
  school: string;
  department: string;
  level: string;
  gender: "guy" | "girl" | "prefer_not_to_say";
  accent_color: string;
  theme: ThemePreference;
  plan: SubscriptionPlan;
  plan_renews_at: string | null;
  notifications_enabled: boolean;
  pidgin_mode: boolean;
  haptics_enabled: boolean;
  xp: number;
  streak_count: number;
  longest_streak?: number;
  leaderboard_opt_in?: boolean;
  username?: string | null;
  last_study_date: string | null;
  daily_questions_count: number;
  daily_goal: number;
  onboarded: boolean;
}

export function isMtfQuestion(q: QuizQuestion): q is MtfQuestion {
  return q.type === "mtf";
}

export function scoreQuestion(
  q: QuizQuestion,
  answer: UserAnswerValue | undefined
): {
  earned: number;
  max: number;
  isAnswered: boolean;
  isFullyCorrect: boolean;
  correctStatements?: number;
  wrongStatements?: number;
  unansweredStatements?: number;
} {
  if (isMtfQuestion(q)) {
    const pick = (answer && typeof answer === "object" ? answer : {}) as MtfAnswerMap;
    const totalStmts = q.options.length;
    const pt = totalStmts > 0 ? 1 / totalStmts : 0;
    let raw = 0;
    let correctStatements = 0;
    let wrongStatements = 0;
    let unansweredStatements = 0;

    q.correct.forEach((c, idx) => {
      const chosen = pick[idx];
      if (!chosen) {
        unansweredStatements++;
      } else if (chosen === c) {
        correctStatements++;
        raw += pt;
      } else {
        wrongStatements++;
        raw -= pt;
      }
    });

    const earned = Math.max(0, Number(raw.toFixed(2)));
    const isAnswered = Object.keys(pick).length > 0;
    const isFullyCorrect = correctStatements === totalStmts && totalStmts > 0;

    return {
      earned,
      max: 1,
      isAnswered,
      isFullyCorrect,
      correctStatements,
      wrongStatements,
      unansweredStatements,
    };
  }

  const pick = typeof answer === "string" ? answer : undefined;
  const isAnswered = Boolean(pick);
  const isFullyCorrect = pick === q.correct;

  return {
    earned: isFullyCorrect ? 1 : 0,
    max: 1,
    isAnswered,
    isFullyCorrect,
  };
}
