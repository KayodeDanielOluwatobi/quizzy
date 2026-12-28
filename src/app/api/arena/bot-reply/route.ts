import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { createClient } from "@supabase/supabase-js";
import { isPremiumActive } from "@/lib/billing";
import { formatArenaAnswer } from "@/lib/arenaQuestions";
import { checkRateLimit } from "@/lib/rateLimit";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function stripEmDashes(text: string): string {
  return text.replace(/\u2014/g, ", ").replace(/\s+,/g, ",");
}

function cleanReply(raw: string): string {
  return stripEmDashes(raw)
    .replace(/^["'`]+|["'`]+$/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 260);
}

async function callGroq(
  systemPrompt: string,
  userPrompt: string,
  apiKey: string
): Promise<string | null> {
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
        temperature: 0.75,
        max_tokens: 180,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
      }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const raw = data?.choices?.[0]?.message?.content?.trim();
    return raw ? cleanReply(raw) : null;
  } catch {
    return null;
  }
}

async function callGemini(
  systemPrompt: string,
  userPrompt: string,
  apiKey: string
): Promise<string | null> {
  try {
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `${systemPrompt}\n\n${userPrompt}`,
    });
    const raw = response?.text?.trim();
    return raw ? cleanReply(raw) : null;
  } catch {
    return null;
  }
}

function buildFallbackReply(handle: string, isLiveLocked: boolean): string {
  if (isLiveLocked) {
    return `*No spoilers yet*, ${handle}! Lock in your **guess** first, then I will break it down after the round closes.`;
  }
  return `I hear you, ${handle}! Keep locking in **sharp guesses**, *we go again next round*.`;
}

export async function POST(req: Request) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
    if (!supabaseUrl || !supabaseAnonKey || !serviceRoleKey) {
      return NextResponse.json(
        { error: "Server configuration missing." },
        { status: 500 }
      );
    }

    const authHeader = req.headers.get("authorization") || "";
    const token = authHeader.startsWith("Bearer ")
      ? authHeader.slice(7).trim()
      : "";
    if (!token) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const authClient = createClient(supabaseUrl, supabaseAnonKey);
    const { data: userData, error: userErr } = await authClient.auth.getUser(token);
    if (userErr || !userData?.user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }
    const userId = userData.user.id;

    const body = (await req.json().catch(() => ({}))) as {
      slug?: unknown;
      mode?: unknown;
      messageId?: unknown;
      text?: unknown;
      replyTo?: { id?: unknown; handle?: unknown; body?: unknown } | null;
    };
    const slug =
      typeof body.slug === "string" ? body.slug.trim().toLowerCase() : "";
    const mode =
      body.mode === "oga"
        ? "oga"
        : body.mode === "word_rush"
          ? "word_rush"
          : "speed";
    const text =
      typeof body.text === "string" ? body.text.trim().slice(0, 140) : "";
    const messageId =
      typeof body.messageId === "string" && UUID_RE.test(body.messageId)
        ? body.messageId
        : null;
    const replyToId =
      body.replyTo &&
      typeof body.replyTo.id === "string" &&
      UUID_RE.test(body.replyTo.id)
        ? body.replyTo.id
        : null;

    if (!slug || !text) {
      return NextResponse.json({ error: "Missing slug or text." }, { status: 400 });
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const [{ data: room }, { data: profile }] = await Promise.all([
      adminClient
        .from("arena_rooms")
        .select("id, slug, name, track_scope, is_pro_only")
        .eq("slug", slug)
        .maybeSingle(),
      adminClient
        .from("profiles")
        .select("username, preferred_name, study_track, plan, plan_renews_at, pidgin_mode")
        .eq("id", userId)
        .maybeSingle(),
    ]);

    if (!room) {
      return NextResponse.json({ error: "Room not found." }, { status: 404 });
    }

    const userTrack = profile?.study_track || "university";
    if (
      room.track_scope &&
      room.track_scope !== "all" &&
      room.track_scope !== userTrack
    ) {
      return NextResponse.json(
        { error: "You do not have access to this arena room." },
        { status: 403 }
      );
    }
    if (room.is_pro_only && !isPremiumActive(profile)) {
      return NextResponse.json(
        { error: "This arena room requires Sability Pro." },
        { status: 403 }
      );
    }

    const [userRl, roomRl] = await Promise.all([
      checkRateLimit(adminClient, `arena:bot:user:${userId}`, 10, 60),
      checkRateLimit(adminClient, `arena:bot:room:${room.id}`, 20, 60),
    ]);
    if (!userRl.allowed || !roomRl.allowed) {
      const retry = Math.max(userRl.retryAfterSec, roomRl.retryAfterSec, 1);
      return NextResponse.json(
        { error: "Give the bot a breather for a second." },
        { status: 429, headers: { "Retry-After": String(retry) } }
      );
    }

    const displayName = profile?.preferred_name?.trim() || "";
    const handle = profile?.username?.trim()
      ? `@${profile.username.trim()}`
      : displayName || "Scholar";
    const botHandle =
      mode === "oga"
        ? "Oga Bot"
        : mode === "word_rush"
          ? "Word Rush Bot"
          : "Sability Bot";
    const botKind =
      mode === "oga"
        ? "oga_bot"
        : mode === "word_rush"
          ? "wr_bot"
          : "bot_banter";

    // Inspect replied-to message + live round/session for anti-cheat gating
    const [replyMsgRes, recentMsgsRes, liveRoundRes, ogaSessRes, wrSessRes] = await Promise.all([
      replyToId
        ? adminClient
            .from("arena_messages")
            .select("id, kind, handle, body, meta")
            .eq("id", replyToId)
            .eq("room_id", room.id)
            .maybeSingle()
        : Promise.resolve({ data: null }),
      adminClient
        .from("arena_messages")
        .select("handle, kind, body")
        .eq("room_id", room.id)
        .order("created_at", { ascending: false })
        .limit(6),
      mode === "speed"
        ? adminClient
            .from("arena_rounds")
            .select("id, question_text, status, ends_at")
            .eq("room_id", room.id)
            .eq("status", "live")
            .gt("ends_at", new Date().toISOString())
            .order("starts_at", { ascending: false })
            .limit(1)
            .maybeSingle()
        : Promise.resolve({ data: null }),
      mode === "oga"
        ? adminClient
            .from("arena_oga_sessions")
            .select("session_id, q_index, status")
            .eq("room_id", room.id)
            .maybeSingle()
        : Promise.resolve({ data: null }),
      mode === "word_rush"
        ? adminClient
            .from("arena_word_rush_sessions")
            .select("status, round_ends_at")
            .eq("room_id", room.id)
            .maybeSingle()
        : Promise.resolve({ data: null }),
    ]);

    const replyMsg = replyMsgRes.data;
    const replyMeta = (replyMsg?.meta || {}) as Record<string, unknown>;
    const liveRound = liveRoundRes.data;
    const ogaSess = ogaSessRes.data;
    const wrSess = wrSessRes.data;

    let isLiveLocked = false;
    let closedContext = "";

    if (mode === "speed") {
      const isClosedRef =
        replyMsg &&
        (replyMsg.kind === "bot_timeout" ||
          replyMsg.kind === "bot_winner" ||
          (replyMsg.kind === "bot_question" &&
            typeof replyMeta.round_id === "string" &&
            replyMeta.round_id !== liveRound?.id));

      if (replyMsg && replyMsg.kind === "bot_question" && replyMeta.round_id === liveRound?.id) {
        isLiveLocked = true;
      } else if (liveRound && !isClosedRef) {
        isLiveLocked = true;
      }

      if (isClosedRef && replyMsg) {
        if (replyMsg.kind === "bot_timeout" || replyMsg.kind === "bot_winner") {
          const ans = typeof replyMeta.answer === "string" ? replyMeta.answer : "";
          const exp = typeof replyMeta.explanation === "string" ? replyMeta.explanation : "";
          closedContext = `Closed question recap: "${replyMsg.body}"${ans ? ` | Answer: ${ans}` : ""}${exp ? ` | Explanation: ${exp}` : ""}`;
        } else if (typeof replyMeta.round_id === "string" && UUID_RE.test(replyMeta.round_id)) {
          const { data: closedRound } = await adminClient
            .from("arena_rounds")
            .select("question_text, mode, options, accepted_answers, explanation, status")
            .eq("id", replyMeta.round_id)
            .neq("status", "live")
            .maybeSingle();
          if (closedRound) {
            const formatted = formatArenaAnswer(
              closedRound.accepted_answers,
              closedRound.options,
              closedRound.mode
            );
            closedContext = `Closed question: "${closedRound.question_text}" | Correct answer: ${formatted} | Explanation: ${closedRound.explanation || ""}`;
          }
        }
      }
    } else if (mode === "word_rush") {
      const wrActive =
        wrSess?.status === "active" &&
        Boolean(wrSess.round_ends_at) &&
        Date.parse(String(wrSess.round_ends_at)) > Date.now();
      if (wrActive) {
        isLiveLocked = true;
      }
      if (!wrActive && replyMsg && replyMsg.kind === "wr_winner") {
        closedContext = `Last completed Word Rush result: "${replyMsg.body}"`;
      }
    } else {
      const ogaActive = ogaSess?.status === "active";
      const isLiveOgaQ =
        ogaActive &&
        replyMsg?.kind === "oga_question" &&
        replyMeta.session_id === ogaSess.session_id &&
        Number(replyMeta.q_index) === Number(ogaSess.q_index);
      const isClosedOgaRef =
        replyMsg &&
        (replyMsg.kind === "oga_bot" ||
          (replyMsg.kind === "oga_question" && !isLiveOgaQ));

      if (isLiveOgaQ || (ogaActive && !isClosedOgaRef)) {
        isLiveLocked = true;
      }
      if (isClosedOgaRef && replyMsg) {
        closedContext = `Referenced past bot message: "${replyMsg.body}"`;
      }
    }

    const recentContext = (recentMsgsRes.data || [])
      .reverse()
      .map((m) => `${m.handle}: ${String(m.body).slice(0, 120)}`)
      .join("\n");

    const toneRule =
      profile?.pidgin_mode === false
        ? "Tone: Warm, witty Nigerian campus study buddy in clear plain English."
        : "Tone: Warm, witty Nigerian student study buddy with light, natural Pidgin/Naija flair (do not overdo it).";

    const antiCheatRule = isLiveLocked
      ? "CRITICAL ANTI-CHEAT: A live question is currently open in this room. NEVER reveal, confirm, deny, eliminate, or hint at the answer to the live question. Keep your reply playful or tell them to drop their guess first and you will explain after the round closes."
      : "No live question is locked for this reply. If the user asks why a closed question had that answer, explain it clearly and accurately using the closed question recap.";

    const systemPrompt = [
      `You are ${botHandle}, the lively quiz host inside Sability's "${room.name}" arena.`,
      toneRule,
      antiCheatRule,
      `Speaker's exact Arena username/handle: ${handle}${displayName ? ` (first/display name: ${displayName})` : ""}. If they ask for their username or handle, ALWAYS reply with their exact Arena handle (${handle}), including the @ symbol and any emoji in it.`,
      "Formatting: Use **bold** sparingly for key terms, answers, scores, or punchlines, and *italics* for playful emphasis, tone, or quick asides. Never bold whole sentences and never use code fences or headings.",
      "Strict rules: Reply in 1 to 2 crisp sentences (max 220 characters). Never use em dashes (no U+2014). Stay friendly, academic when explaining, and fun when bantering.",
    ].join("\n");

    const userPrompt = [
      recentContext ? `Recent chat:\n${recentContext}` : "",
      replyMsg ? `User replied specifically to ${replyMsg.handle}: "${String(replyMsg.body).slice(0, 220)}"` : "",
      closedContext || "",
      `${handle} says: "${text}"`,
      `Write ${botHandle}'s reply text only (no quotes, no prefix).`,
    ]
      .filter(Boolean)
      .join("\n\n");

    const groqKey = process.env.GROQ_API_KEY?.trim();
    const geminiKey = process.env.GEMINI_API_KEY?.trim();

    let replyText: string | null = null;
    if (groqKey) {
      replyText = await callGroq(systemPrompt, userPrompt, groqKey);
    }
    if (!replyText && geminiKey) {
      replyText = await callGemini(systemPrompt, userPrompt, geminiKey);
    }
    if (!replyText) {
      replyText = buildFallbackReply(handle, isLiveLocked);
    }

    const { data: inserted, error: insErr } = await adminClient
      .from("arena_messages")
      .insert({
        room_id: room.id,
        user_id: null,
        handle: botHandle,
        body: replyText,
        kind: botKind,
        meta: {
          ai: true,
          reply_to: {
            id: messageId || replyToId || "chat",
            handle,
            body: text.slice(0, 120),
          },
        },
      })
      .select("id, room_id, user_id, handle, body, kind, meta, created_at")
      .single();

    if (insErr) {
      console.error("[api/arena/bot-reply] insert error:", insErr.message);
      return NextResponse.json(
        { error: "Could not post bot reply." },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true, message: inserted });
  } catch (err) {
    console.error("[api/arena/bot-reply] error:", err);
    return NextResponse.json(
      { error: "Unexpected bot reply error." },
      { status: 500 }
    );
  }
}
