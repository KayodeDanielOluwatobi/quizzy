export type QuestionType = "mcq" | "mtf";

export interface McqQuestion {
  id?: number | string;
  type?: "mcq";
  question: string;
  options: string[];
  correct: string;
  explanation?: string;
}

export interface MtfQuestion {
  id?: number | string;
  type: "mtf";
  question: string;
  options: string[];
  correct: ("T" | "F")[];
  explanation?: string;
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
  feedback: string;
  keyTakeaway: string;
  source: "ai" | "companion-fallback";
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
