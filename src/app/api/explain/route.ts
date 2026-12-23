import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { createClient } from "@supabase/supabase-js";
import { logAiHealth } from "@/lib/aiHealth";

interface ExplainRequestBody {
  studentName?: string;
  courseTitle?: string;
  moduleTitle?: string;
  question?: string;
  questionType?: "mcq" | "mtf" | "german";
  selectedAnswer?: string | Record<number, string>;
  correctAnswer?: string | string[];
  options?: string[];
  isCorrect?: boolean;
  earnedScore?: number;
  baseExplanation?: string;
  pidginMode?: boolean;
  school?: string;
  gender?: "guy" | "girl" | "prefer_not_to_say";
  difficulty?: "easy" | "medium" | "hard";
  lastOpenerId?: string;
  recentOpenerIds?: string[];
}

interface OpenerOption {
  id: string;
  text: string;
  futaOnly?: boolean;
  easyOnly?: boolean;
  gender?: "guy" | "girl";
  noName?: boolean;
  customLeadTemplate?: string;
}

const PIDGIN_CORRECT_OPENERS: OpenerOption[] = [
  // { id: "pc1", text: "omoooo, you got it sha 🌚" },
  { id: "pc2", text: "wow, you guide academically ooo 😹😹" },
  { id: "pc3", text: "hmm, nice. you got it 🌝" },
  { id: "pc4", text: "perfect 🥹" },
  { id: "pc5", text: "you sabi" },
  { id: "pc6", text: "iwe futasu 🙌", futaOnly: true },
  { id: "pc7", text: "sharp🔥" },
  //{ id: "pc8", text: "e don set, you try" },
  { id: "pc9", text: "ehen, that's the one 😎" },
  { id: "pc10", text: "clean work 🙌" },
  { id: "pc11", text: "correct!" },
  // { id: "pc12", text: "omo, na you be the guy", gender: "guy" },
  // { id: "pc13", text: "omo, na you be the girl", gender: "girl" },
  { id: "pc14", text: "ogbonn!" },
  { id: "pc15", text: "good!😎" },
  { id: "pc16", text: "yup yup" },
  { id: "pc17", text: "🤭🤭" },
  { id: "pc18", text: "👏" },
  { id: "pc19", text: "👍" },
  { id: "pc20", text: "yup yup 🙂‍↔️" },
];

const PIDGIN_WRONG_OPENERS: OpenerOption[] = [
  { id: "pw1", text: "as howww??? 🤨🤨", easyOnly: true },
  { id: "pw2", text: "ahhhh, rara ooo 💀" },
  { id: "pw3", text: "no jhor 😭", noName: true },
  { id: "pw4", text: "no nauuu 😭" },
  { id: "pw5", text: "burst my brain 😂" },
  { id: "pw6", text: "uhnnn 🤨" },
  { id: "pw7", text: "hmmm, no 🌚" },
  {
    id: "pw8",
    text: "you dey gb___ 😂😂😭. Sorry, just kidding for real...",
    easyOnly: true,
  },
  { id: "pw9", text: "let's be guided ooo, ehnehn", noName: true },
  { id: "pw10", text: "iwe futasuuuu 😂, but no...", futaOnly: true, noName: true },
  { id: "pw11", text: "fokonbale guy, no be like that...", gender: "guy", noName: true },
  {
    id: "pw12",
    text: "hmm... o tun gbe mi de be...",
    customLeadTemplate: "{name} tun gbe mi de be. But then, ",
  },
  { id: "pw13", text: "abeg, no oo 😭" },
  { id: "pw14", text: "no no no", noName: true },
  { id: "pw15", text: "close, but not that one 🌚" },
  { id: "pw16", text: "ah ah, wetin sup? 😂", easyOnly: true },
  { id: "pw17", text: "omo, make we go back small, no stress" },
  { id: "pw18", text: "dey play", noName: true },
  { id: "pw19", text: "🙄🙄" },
  { id: "pw20", text: "🤨🤨" },
  { id: "pw21", text: "😒😒" },
  { id: "pw22", text: "😑😑" },
  { id: "pw23", text: "🤕🤕" },
  { id: "pw24", text: "💀" },
  { id: "pw25", text: "🤌🤌" },
];

const PLAIN_CORRECT_OPENERS: OpenerOption[] = [
  { id: "sc1", text: "Spot on!" },
  { id: "sc2", text: "Clean answer." },
  { id: "sc3", text: "Nicely done!" },
  { id: "sc4", text: "Right on target." },
  { id: "sc5", text: "Solid work!" },
];

const PLAIN_WRONG_OPENERS: OpenerOption[] = [
  { id: "sw1", text: "Not quite this one." },
  { id: "sw2", text: "Good try, let's clear this up." },
  { id: "sw3", text: "Almost there, check the catch." },
  { id: "sw4", text: "Let's lock this concept in." },
  { id: "sw5", text: "Close, here is why." },
];

// Per-user in-memory sliding window rate limiter (30 requests / 60s)
const rateBuckets = new Map<string, number[]>();

function isRateLimited(userId: string): boolean {
  const now = Date.now();
  const windowMs = 60_000;
  const maxRequests = 30;
  const recent = (rateBuckets.get(userId) || []).filter(
    (ts) => now - ts < windowMs
  );
  if (recent.length >= maxRequests) {
    rateBuckets.set(userId, recent);
    return true;
  }
  recent.push(now);
  rateBuckets.set(userId, recent);
  return false;
}

function sanitizeName(raw?: string): string {
  if (!raw) return "Scholar";
  const cleaned = raw
    .replace(/[\r\n\t`"'{}[\]<>]/g, " ")
    .replace(/[^\p{L}\p{N}\s.-]/gu, "")
    .trim()
    .slice(0, 30);
  return cleaned || "Scholar";
}

function stripEmDashes(text: string): string {
  return text.replace(/\u2014/g, ", ").replace(/\s+,/g, ",");
}

function parseAiJson(raw: string): { feedback?: string; keyTakeaway?: string } | null {
  try {
    return JSON.parse(raw) as { feedback?: string; keyTakeaway?: string };
  } catch {
    // Repair single-escaped LaTeX commands inside JSON strings (e.g., "\mathrm" or "\times")
    try {
      const repaired = raw.replace(/\\(?!["\\/bfnrtu])/g, "\\\\");
      return JSON.parse(repaired) as { feedback?: string; keyTakeaway?: string };
    } catch {
      return null;
    }
  }
}

async function callGroq(
  prompt: string,
  apiKey: string
): Promise<{ feedback: string; keyTakeaway: string } | null> {
  try {
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "openai/gpt-oss-20b",
        reasoning_effort: "low",
        temperature: 0.78,
        max_tokens: 500,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content:
              'You are Sability\'s Academic Companion. Return ONLY valid JSON with keys "feedback" and "keyTakeaway". Never use em dashes.',
          },
          { role: "user", content: prompt },
        ],
      }),
    });

    if (!res.ok) return null;
    const data = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const raw = data?.choices?.[0]?.message?.content?.trim();
    if (!raw) return null;

    const parsed = parseAiJson(raw);
    if (parsed?.feedback && parsed?.keyTakeaway) {
      return {
        feedback: parsed.feedback,
        keyTakeaway: parsed.keyTakeaway,
      };
    }
    return null;
  } catch {
    return null;
  }
}

async function callGemini(
  prompt: string,
  apiKey: string
): Promise<{ feedback: string; keyTakeaway: string } | null> {
  try {
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: prompt,
      config: {
        temperature: 0.78,
        responseMimeType: "application/json",
      },
    });
    const rawText = response.text?.trim();
    if (!rawText) return null;
    const parsed = parseAiJson(rawText);
    if (parsed?.feedback && parsed?.keyTakeaway) {
      return {
        feedback: parsed.feedback,
        keyTakeaway: parsed.keyTakeaway,
      };
    }
    return null;
  } catch {
    return null;
  }
}

function pickOpener(opts: {
  isCorrect: boolean;
  pidginMode: boolean;
  school?: string;
  gender?: "guy" | "girl" | "prefer_not_to_say";
  difficulty?: "easy" | "medium" | "hard";
  lastOpenerId?: string;
  recentOpenerIds?: string[];
}): OpenerOption {
  const isFuta = (opts.school || "").toUpperCase().includes("FUTA");
  const isEasy = opts.difficulty === "easy";

  const pool = opts.pidginMode
    ? opts.isCorrect
      ? [...PIDGIN_CORRECT_OPENERS, ...PLAIN_CORRECT_OPENERS]
      : [...PIDGIN_WRONG_OPENERS, ...PLAIN_WRONG_OPENERS]
    : opts.isCorrect
      ? PLAIN_CORRECT_OPENERS
      : PLAIN_WRONG_OPENERS;

  const eligible = pool.filter((item) => {
    if (item.futaOnly && !isFuta) return false;
    if (item.easyOnly && !isEasy) return false;
    if (item.gender && item.gender !== opts.gender) return false;
    return true;
  });

  const recentWindow = (opts.recentOpenerIds || []).slice(-15);
  if (opts.lastOpenerId && !recentWindow.includes(opts.lastOpenerId)) {
    recentWindow.push(opts.lastOpenerId);
  }
  const recentSet = new Set(recentWindow);

  const nonRepeating = eligible.filter((item) => !recentSet.has(item.id));
  if (nonRepeating.length > 0) {
    const index = Math.floor(Math.random() * nonRepeating.length);
    return nonRepeating[index];
  }

  // If every eligible opener appeared within the last 15 questions, pick the least recently used
  let oldestLastSeen = Infinity;
  let leastRecentCandidates: OpenerOption[] = [];
  for (const item of eligible) {
    const pos = recentWindow.lastIndexOf(item.id);
    if (pos < oldestLastSeen) {
      oldestLastSeen = pos;
      leastRecentCandidates = [item];
    } else if (pos === oldestLastSeen) {
      leastRecentCandidates.push(item);
    }
  }

  const fallbackPool =
    leastRecentCandidates.length > 0 ? leastRecentCandidates : eligible;
  const index = Math.floor(Math.random() * fallbackPool.length);
  return fallbackPool[index] || eligible[0];
}

function buildFallbackResponse(
  body: ExplainRequestBody,
  chosenOpener: OpenerOption,
  studentName: string
) {
  const base = stripEmDashes((body.baseExplanation || "").trim());
  const isGerman = body.questionType === "german";
  const coreFeedback =
    base ||
    (isGerman
      ? body.isCorrect
        ? "Spot-on recall. Locking down exact terms like this pays off fast in exam halls."
        : "Check the expected answer above and write the key term down once to lock it into memory."
      : body.isCorrect
        ? "You picked the exact mechanism here. Take a quick note of why the other options fall short."
        : "Look closely at the highlighted correct option above and trace why the distractor misses the rule.");

  const customLead = chosenOpener.customLeadTemplate
    ? chosenOpener.customLeadTemplate.replace("{name}", studentName)
    : "";

  const feedback = customLead
    ? `${customLead}${coreFeedback.charAt(0).toLowerCase()}${coreFeedback.slice(1)}`
    : coreFeedback;

  const firstSentence = base
    ? base.split(/(?<=[.!?])\s+/)[0]
    : typeof body.correctAnswer === "string"
      ? `Core fact: ${body.correctAnswer}`
      : "Review each statement and note the distinguishing rule.";

  return {
    opener: chosenOpener.text,
    openerId: chosenOpener.id,
    feedback: stripEmDashes(feedback),
    keyTakeaway: stripEmDashes(firstSentence),
    source: "companion-fallback" as const,
    provider: "fallback" as const,
  };
}

export async function POST(req: Request) {
  const reqStartedAt = Date.now();
  try {
    // 1. Verify authenticated Supabase session
    const authHeader = req.headers.get("authorization") || "";
    const token = authHeader.startsWith("Bearer ")
      ? authHeader.slice(7).trim()
      : "";

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!supabaseUrl || !supabaseAnonKey) {
      return NextResponse.json(
        { error: "Server configuration missing." },
        { status: 500 }
      );
    }

    if (!token) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const authClient = createClient(supabaseUrl, supabaseAnonKey);
    const { data: userData, error: userError } = await authClient.auth.getUser(token);
    if (userError || !userData?.user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    // 2. Per-user rate limit
    if (isRateLimited(userData.user.id)) {
      return NextResponse.json(
        { error: "Too many explanation requests. Please wait a moment." },
        { status: 429 }
      );
    }

    const body = (await req.json().catch(() => ({}))) as ExplainRequestBody;
    if (!body.question) {
      return NextResponse.json(
        { error: "Missing question payload." },
        { status: 400 }
      );
    }

    const name = sanitizeName(body.studentName);
    const pidginMode = body.pidginMode !== false;
    const chosenOpener = pickOpener({
      isCorrect: Boolean(body.isCorrect),
      pidginMode,
      school: body.school,
      gender: body.gender,
      difficulty: body.difficulty,
      lastOpenerId: body.lastOpenerId,
      recentOpenerIds: Array.isArray(body.recentOpenerIds)
        ? body.recentOpenerIds.slice(-15)
        : undefined,
    });

    const groqKey = process.env.GROQ_API_KEY?.trim();
    const geminiKey = process.env.GEMINI_API_KEY?.trim();
    if (!groqKey && !geminiKey) {
      return NextResponse.json(buildFallbackResponse(body, chosenOpener, name));
    }

    const isMtf = body.questionType === "mtf";
    const isGerman = body.questionType === "german";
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
    } else if (isGerman) {
      answerSummary = `Student typed (fill-in-the-gap): "${String(body.selectedAnswer ?? "").slice(0, 300)}"\nExpected answer: "${String(body.correctAnswer ?? "").slice(0, 300)}"`;
    } else {
      answerSummary = `Student picked: "${String(body.selectedAnswer ?? "None").slice(0, 300)}"\nCorrect answer: "${String(body.correctAnswer ?? "").slice(0, 300)}"`;
    }

    const toneNote = pidginMode
      ? `Warm, relatable Nigerian university academic mentor (mix light, natural Nigerian warmth like "ooo" or "ehnehn" sparingly without overdoing it, and keep the subject matter 100% accurate and clear).`
      : `Warm, encouraging university academic mentor using clear plain English.`;

    const customLead = chosenOpener.customLeadTemplate
      ? chosenOpener.customLeadTemplate.replace("{name}", name)
      : null;

    // Only include the user's name about 25% of the time unless customLead requires it, and never on noName openers
    const allowName =
      Boolean(customLead) || (!chosenOpener.noName && Math.random() < 0.25);

    const nameLine = allowName ? `Student first name: ${name}\n` : "";
    const nameRule = customLead
      ? `2. Start "feedback" with this exact opening phrase word-for-word: "${customLead}" followed smoothly by your explanation. Do NOT mention ${name} again anywhere else.`
      : allowName
        ? `2. You may casually address ${name} at most once inside "feedback" if it fits naturally.`
        : `2. Do NOT mention any student name anywhere in "feedback" or "keyTakeaway". Speak directly without using a name.`;

    const prompt = `You are Sability's Academic Companion.
The UI already displays this exact opener headline above your reply: "${chosenOpener.text}"
Do NOT repeat that opener headline in your "feedback" text. Continue naturally right after it.

${nameLine}Tone: ${toneNote}
Course: ${String(body.courseTitle || "University Course").slice(0, 120)}
Topic: ${String(body.moduleTitle || "General").slice(0, 120)}
Question: "${String(body.question).slice(0, 800)}"
Outcome: ${body.isCorrect ? "CORRECT" : isMtf && (body.earnedScore ?? 0) > 0 ? `PARTIAL (${body.earnedScore}/1)` : "INCORRECT"}
Answer breakdown:
${answerSummary}
Ground truth explanation (do not contradict): "${String(body.baseExplanation || "").slice(0, 1200)}"

Strict rules:
1. NEVER use em dashes anywhere (no "\u2014"). Use commas, periods, or colons instead.
${nameRule}
3. Write 2 to 3 crisp, engaging sentences that teach the "why" clearly enough to jot down.
4. Provide a 1-sentence "keyTakeaway" memory pearl (without the prefix "Key takeaway:", the UI adds that).
5. For chemistry ions and simple formulas, write clean plain notation like H2O, OH-, or [H3O+]. For math or physics equations, use standard LaTeX ($...$ inline or $$...$$ display) with properly JSON-escaped backslashes (like \\frac{a}{b}, \\times, \\cdot, \\sqrt{x}) and avoid \\mathrm.

Respond ONLY as valid JSON:
{
  "feedback": "string",
  "keyTakeaway": "string"
}`;

    let aiResult: { feedback: string; keyTakeaway: string } | null = null;
    let provider: "groq" | "gemini" | "fallback" = "fallback";
    if (groqKey) {
      aiResult = await callGroq(prompt, groqKey);
      if (aiResult) provider = "groq";
    }
    if (!aiResult && geminiKey) {
      aiResult = await callGemini(prompt, geminiKey);
      if (aiResult) provider = "gemini";
    }

    if (aiResult) {
      let finalFeedback = stripEmDashes(aiResult.feedback).trim();
      if (
        customLead &&
        !finalFeedback.toLowerCase().startsWith(name.toLowerCase())
      ) {
        const lowerStart =
          finalFeedback.charAt(0).toLowerCase() + finalFeedback.slice(1);
        finalFeedback = `${customLead}${lowerStart}`;
      }
      const latencyMs = Date.now() - reqStartedAt;
      logAiHealth({
        endpoint: "/api/explain",
        provider,
        status: "ok",
        latencyMs,
        fallbackUsed: false,
      });
      return NextResponse.json({
        opener: chosenOpener.text,
        openerId: chosenOpener.id,
        feedback: finalFeedback,
        keyTakeaway: stripEmDashes(aiResult.keyTakeaway),
        source: "ai" as const,
        provider,
        latencyMs,
      });
    }

    const fallbackLatencyMs = Date.now() - reqStartedAt;
    logAiHealth({
      endpoint: "/api/explain",
      provider: "fallback",
      status: "fallback",
      latencyMs: fallbackLatencyMs,
      fallbackUsed: true,
    });
    return NextResponse.json({
      ...buildFallbackResponse(body, chosenOpener, name),
      latencyMs: fallbackLatencyMs,
    });
  } catch (err) {
    console.error("Sability /api/explain error:", err);
    const errLatencyMs = Date.now() - reqStartedAt;
    logAiHealth({
      endpoint: "/api/explain",
      provider: "fallback",
      status: "error",
      latencyMs: errLatencyMs,
      fallbackUsed: true,
      errorCode: err instanceof Error ? err.name : "explain_error",
    });
    return NextResponse.json(
      {
        opener: "Let's check this together.",
        openerId: "err-fallback",
        feedback:
          "Take a closer look at the highlighted answer above and note the underlying mechanism.",
        keyTakeaway: "Write down the distinguishing rule behind the correct option.",
        source: "companion-fallback" as const,
        provider: "fallback" as const,
        latencyMs: errLatencyMs,
      },
      { status: 200 }
    );
  }
}
