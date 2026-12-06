import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";

interface ExplainRequestBody {
  studentName?: string;
  courseTitle?: string;
  moduleTitle?: string;
  question?: string;
  questionType?: "mcq" | "mtf";
  selectedAnswer?: string | Record<number, string>;
  correctAnswer?: string | string[];
  options?: string[];
  isCorrect?: boolean;
  earnedScore?: number;
  baseExplanation?: string;
}

function buildFallbackResponse(body: ExplainRequestBody) {
  const name = (body.studentName || "Scholar").trim();
  const base = (body.baseExplanation || "").trim();
  const isMtf = body.questionType === "mtf";

  let opener = "";
  if (body.isCorrect) {
    opener = `Brilliant work, ${name}! You nailed this one — your understanding is really coming together.`;
  } else if (isMtf && (body.earnedScore ?? 0) > 0) {
    opener = `Good effort, ${name}! You got part of this right (${Math.round((body.earnedScore ?? 0) * 100)}% on this item), and reviewing the tricky statements below will lock the whole concept in.`;
  } else {
    opener = `Don't worry at all, ${name} — missing this in practice is actually a gift because now you'll remember it on exam day.`;
  }

  const bodyText = base
    ? `${opener}\n\n${base}`
    : `${opener}\n\nTake a close look at the highlighted correct answer above and trace why it fits best compared to the other options.`;

  const firstSentence = base
    ? base.split(/(?<=[.!?])\s+/)[0]
    : typeof body.correctAnswer === "string"
      ? `Key fact: ${body.correctAnswer}`
      : "Review each statement carefully and note the exact distinguishing rule.";

  return {
    feedback: bodyText,
    keyTakeaway: firstSentence,
    source: "companion-fallback" as const,
  };
}

export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => ({}))) as ExplainRequestBody;

    if (!body.question) {
      return NextResponse.json(
        { error: "Missing question payload." },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();

    // If no API key is configured yet, return the warm personalized companion fallback
    if (!apiKey) {
      return NextResponse.json(buildFallbackResponse(body));
    }

    const name = (body.studentName || "Scholar").trim();
    const isMtf = body.questionType === "mtf";

    let answerSummary = "";
    if (isMtf && Array.isArray(body.options) && Array.isArray(body.correctAnswer)) {
      const picks =
        body.selectedAnswer && typeof body.selectedAnswer === "object"
          ? body.selectedAnswer
          : {};
      answerSummary = body.options
        .map((stmt, idx) => {
          const picked = picks[idx] || "Skipped";
          const right = body.correctAnswer?.[idx] || "?";
          const status = picked === right ? "CORRECT" : "WRONG";
          return `  ${String.fromCharCode(65 + idx)}. "${stmt}" | Student picked: ${picked} | Correct: ${right} (${status})`;
        })
        .join("\n");
    } else {
      answerSummary = `Student picked: "${body.selectedAnswer ?? "None"}"\nCorrect answer: "${body.correctAnswer ?? ""}"`;
    }

    const prompt = `You are Quizzy's Academic Companion — a deeply caring, warm, brilliant university lecturer who genuinely wants your student (${name}) to pass in flying colors and truly understand the material.

Context:
- Student First Name: ${name}
- Course: ${body.courseTitle || "Medical / Science CBT"}
- Learning Module: ${body.moduleTitle || "General"}
- Question Type: ${isMtf ? "Multiple True/False (MTF with negative marking)" : "Multiple Choice (MCQ)"}
- Question: "${body.question}"
- Performance: ${body.isCorrect ? "FULLY CORRECT" : isMtf && (body.earnedScore ?? 0) > 0 ? `PARTIALLY CORRECT (${body.earnedScore}/1)` : "INCORRECT"}
- Breakdown:
${answerSummary}
- Verified Reference Explanation (ground truth — do NOT contradict this): "${body.baseExplanation || "Use standard textbook biochemistry/medical science."}"

Instructions:
1. Address ${name} directly and warmly (academic love — encouraging, mentor-like, never condescending or robotic).
2. If CORRECT: celebrate ${name} warmly, then deepen their mastery with a memorable mechanism, clinical link, or exam trap to watch out for.
3. If WRONG or PARTIAL: reassure ${name} kindly (remind them that catching this now is how distinction students are made), clearly explain WHY the wrong choice(s) are traps and WHY the correct answer works.
4. Keep the explanation crystal-clear, engaging, and structured in 2 short paragraphs (around 80–130 words) so ${name} feels inspired to jot notes down.
5. Also return a crisp 1-sentence "keyTakeaway" pearl that ${name} should literally write in their notebook.

Respond ONLY as valid JSON matching this exact shape:
{
  "feedback": "string",
  "keyTakeaway": "string"
}`;

    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        temperature: 0.65,
        responseMimeType: "application/json",
      },
    });

    const rawText = response.text?.trim();
    if (!rawText) {
      return NextResponse.json(buildFallbackResponse(body));
    }

    try {
      const parsed = JSON.parse(rawText) as {
        feedback?: string;
        keyTakeaway?: string;
      };
      if (parsed.feedback && parsed.keyTakeaway) {
        return NextResponse.json({
          feedback: parsed.feedback,
          keyTakeaway: parsed.keyTakeaway,
          source: "ai" as const,
        });
      }
    } catch {
      // Fall through to fallback if JSON parse fails
    }

    return NextResponse.json(buildFallbackResponse(body));
  } catch (err) {
    console.error("Quizzy /api/explain error:", err);
    return NextResponse.json(
      {
        feedback:
          "Take a moment to review the highlighted correct answer and explanation — every careful review builds exam-day mastery.",
        keyTakeaway: "Review the mechanism behind the correct option and jot it down.",
        source: "companion-fallback" as const,
      },
      { status: 200 }
    );
  }
}
