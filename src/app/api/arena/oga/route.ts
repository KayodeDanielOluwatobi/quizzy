import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { pickOgaQuestion } from "@/lib/arenaQuestions";
import { isPremiumActive } from "@/lib/billing";

const LETTERS = ["A", "B", "C", "D"] as const;
const MAX_QUESTIONS = 20;
const QUESTION_SEC = 20;
const ASK_SEC = 15;
const CHECKPOINTS = new Set([4, 9, 14, 19]);
const CHAT_COOLDOWN_MS = 400;
const BAD_URL_RE = /(https?:\/\/|www\.|t\.me\/|wa\.me\/|bit\.ly\/)/i;

const chatCooldownMap = new Map<string, number>();

type AdminClient = ReturnType<typeof createAdminClient>;

function createAdminClient(url: string, serviceKey: string) {
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function getEnv() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!supabaseUrl || !supabaseAnonKey || !serviceRoleKey) return null;
  return { supabaseUrl, supabaseAnonKey, serviceRoleKey };
}

async function resolveUserId(req: Request, supabaseUrl: string, anonKey: string) {
  const authHeader = req.headers.get("authorization") || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  if (!token) return null;
  const authClient = createClient(supabaseUrl, anonKey);
  const { data, error } = await authClient.auth.getClaims(token);
  if (error || !data?.claims?.sub) return null;
  return data.claims.sub;
}

function checkRoomAccess(
  room: { track_scope?: string | null; is_pro_only?: boolean | null },
  profile: {
    study_track?: string | null;
    plan?: string | null;
    plan_renews_at?: string | null;
  } | null
): string | null {
  const userTrack = profile?.study_track || "university";
  if (
    room.track_scope &&
    room.track_scope !== "all" &&
    room.track_scope !== userTrack
  ) {
    if (room.track_scope === "secondary") {
      return "This arena room is only available to secondary school students.";
    }
    if (room.track_scope === "university") {
      return "This arena room is only available to university students.";
    }
    if (room.track_scope === "scholarship") {
      return "This arena room is only available to aptitude and scholarship candidates.";
    }
    return "This arena room is not available for your study track.";
  }
  if (room.is_pro_only && !isPremiumActive(profile)) {
    return "This arena room requires Sability Pro.";
  }
  return null;
}

function getCorrectIndex(acceptedAnswers: string[]): number {
  const first = String(acceptedAnswers[0] || "A").trim().toUpperCase();
  const idx = LETTERS.indexOf(first as (typeof LETTERS)[number]);
  return idx >= 0 ? idx : 0;
}

async function awardPoints(
  admin: AdminClient,
  roomId: string,
  userId: string,
  handle: string,
  pointsEarned: number,
  wonFullRun: boolean
) {
  if (pointsEarned <= 0 && !wonFullRun) return;
  const [{ data: existingScore }, { data: prof }] = await Promise.all([
    admin
      .from("arena_scores")
      .select("points, wins")
      .eq("room_id", roomId)
      .eq("user_id", userId)
      .maybeSingle(),
    admin.from("profiles").select("xp").eq("id", userId).maybeSingle(),
  ]);

  await Promise.all([
    admin.from("arena_scores").upsert(
      {
        room_id: roomId,
        user_id: userId,
        handle,
        points: (existingScore?.points || 0) + pointsEarned,
        wins: (existingScore?.wins || 0) + (wonFullRun ? 1 : 0),
        updated_at: new Date().toISOString(),
      },
      { onConflict: "room_id,user_id" }
    ),
    pointsEarned > 0
      ? admin
          .from("profiles")
          .update({
            xp: (prof?.xp || 0) + pointsEarned,
            updated_at: new Date().toISOString(),
          })
          .eq("id", userId)
      : Promise.resolve(),
  ]);
}

async function postBotMessage(
  admin: AdminClient,
  roomId: string,
  kind: "oga_bot" | "oga_question",
  body: string,
  meta?: Record<string, unknown>
) {
  await admin.from("arena_messages").insert({
    room_id: roomId,
    user_id: null,
    handle: "Oga Bot",
    kind,
    body,
    meta: meta ?? {},
  });
}

async function issueQuestion(
  admin: AdminClient,
  room: { id: string; slug: string },
  sessionId: string,
  playerUserId: string,
  playerHandle: string,
  qIndex: number,
  points: number,
  safePoints: number,
  usedQuestions: string[],
  lifeline5050Used: boolean,
  lifelineAskUsed: boolean
) {
  const seed = pickOgaQuestion(room.slug, qIndex, usedQuestions);
  const options = seed.options || ["A", "B", "C", "D"];
  const correctIdx = getCorrectIndex(seed.acceptedAnswers);
  const endsAt = new Date(Date.now() + QUESTION_SEC * 1000).toISOString();
  const nextUsed = [...usedQuestions.slice(-39), seed.text];

  const [sessionRes] = await Promise.all([
    admin
      .from("arena_oga_sessions")
      .upsert(
        {
          room_id: room.id,
          session_id: sessionId,
          player_user_id: playerUserId,
          player_handle: playerHandle,
          q_index: qIndex,
          points,
          safe_points: safePoints,
          question_text: seed.text,
          question_image_url: seed.imageUrl ?? null,
          options,
          eliminated_indices: [],
          lifeline_5050_used: lifeline5050Used,
          lifeline_ask_used: lifelineAskUsed,
          ask_ends_at: null,
          question_ends_at: endsAt,
          status: "active",
          used_questions: nextUsed,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "room_id" }
      )
      .select("*")
      .single(),
    admin.from("arena_oga_answers").upsert(
      {
        room_id: room.id,
        session_id: sessionId,
        q_index: qIndex,
        correct_index: correctIdx,
        explanation: seed.explanation || "",
      },
      { onConflict: "room_id" }
    ),
  ]);

  await postBotMessage(admin, room.id, "oga_question", seed.text, {
    session_id: sessionId,
    q_index: qIndex,
    options,
    image_url: seed.imageUrl ?? null,
  });

  return sessionRes.data;
}

async function advanceToNextPlayer(
  admin: AdminClient,
  room: { id: string; slug: string }
) {
  const { data: nextInQueue } = await admin
    .from("arena_oga_queue")
    .select("id, user_id, handle")
    .eq("room_id", room.id)
    .order("joined_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (!nextInQueue) {
    await Promise.all([
      admin.from("arena_oga_answers").delete().eq("room_id", room.id),
      admin
        .from("arena_oga_sessions")
        .upsert(
          {
            room_id: room.id,
            player_user_id: null,
            player_handle: null,
            q_index: 0,
            points: 0,
            safe_points: 0,
            question_text: null,
            question_image_url: null,
            options: null,
            eliminated_indices: [],
            lifeline_5050_used: false,
            lifeline_ask_used: false,
            ask_ends_at: null,
            question_ends_at: null,
            status: "idle",
            used_questions: [],
            updated_at: new Date().toISOString(),
          },
          { onConflict: "room_id" }
        ),
    ]);
    return;
  }

  await admin.from("arena_oga_queue").delete().eq("id", nextInQueue.id);
  const newSessionId = crypto.randomUUID();
  await postBotMessage(
    admin,
    room.id,
    "oga_bot",
    `${nextInQueue.handle} steps up! 20 questions, checkpoints at Q4, Q9, Q14, and Q19. Let's go!`
  );
  await issueQuestion(
    admin,
    room,
    newSessionId,
    nextInQueue.user_id,
    nextInQueue.handle,
    1,
    0,
    0,
    [],
    false,
    false
  );
}

async function settleExpiredTurn(
  admin: AdminClient,
  room: { id: string; slug: string },
  session: {
    session_id: string;
    player_user_id: string | null;
    player_handle: string | null;
    q_index: number;
    safe_points: number;
    options: string[] | null;
    status: string;
    question_ends_at: string | null;
  } | null
): Promise<boolean> {
  if (
    !session ||
    session.status !== "active" ||
    !session.player_user_id ||
    !session.question_ends_at
  ) {
    return false;
  }
  if (Date.parse(session.question_ends_at) > Date.now()) return false;

  // Atomic claim so two simultaneous watchers never double-expire the same question
  const { data: claimed } = await admin
    .from("arena_oga_sessions")
    .update({ status: "idle", updated_at: new Date().toISOString() })
    .eq("room_id", room.id)
    .eq("session_id", session.session_id)
    .eq("q_index", session.q_index)
    .eq("status", "active")
    .select("room_id")
    .maybeSingle();

  if (!claimed) return false;

  const { data: ans } = await admin
    .from("arena_oga_answers")
    .select("correct_index, explanation")
    .eq("room_id", room.id)
    .maybeSingle();

  const opts = Array.isArray(session.options) ? session.options : [];
  const answerLabel =
    ans && opts[ans.correct_index] != null
      ? `${LETTERS[ans.correct_index]}. ${opts[ans.correct_index]}`
      : "";
  const handle = session.player_handle || "Player";

  await Promise.all([
    awardPoints(
      admin,
      room.id,
      session.player_user_id,
      handle,
      session.safe_points,
      false
    ),
    postBotMessage(
      admin,
      room.id,
      "oga_bot",
      `Time's up! ${answerLabel ? `Answer was ${answerLabel}. ` : ""}${handle} drops to safe score: ${session.safe_points} pts.${ans?.explanation ? ` ${ans.explanation}` : ""}`
    ),
  ]);

  await advanceToNextPlayer(admin, room);
  return true;
}

async function fetchOgaPayload(
  admin: AdminClient,
  room: { id: string; slug: string; name: string; description: string; category: string; track_scope: string; is_pro_only: boolean },
  userId: string
) {
  let { data: session } = await admin
    .from("arena_oga_sessions")
    .select("*")
    .eq("room_id", room.id)
    .maybeSingle();

  const settled = await settleExpiredTurn(admin, room, session);
  if (settled) {
    const refreshed = await admin
      .from("arena_oga_sessions")
      .select("*")
      .eq("room_id", room.id)
      .maybeSingle();
    session = refreshed.data;
  }

  const [{ data: queue }, { data: messages }, { data: voteRows }] =
    await Promise.all([
      admin
        .from("arena_oga_queue")
        .select("user_id, handle, joined_at")
        .eq("room_id", room.id)
        .order("joined_at", { ascending: true }),
      admin
        .from("arena_messages")
        .select("id, user_id, handle, body, kind, meta, created_at")
        .eq("room_id", room.id)
        .in("kind", ["oga_bot", "oga_question", "oga_chat", "oga_answer"])
        .order("created_at", { ascending: false })
        .limit(50),
      session?.status === "active" && session.session_id
        ? admin
            .from("arena_oga_votes")
            .select("user_id, choice_index")
            .eq("session_id", session.session_id)
            .eq("q_index", session.q_index)
        : Promise.resolve({ data: [] as { user_id: string; choice_index: number }[] }),
    ]);

  const votes: [number, number, number, number] = [0, 0, 0, 0];
  let myVote: number | null = null;
  for (const row of voteRows || []) {
    if (row.choice_index >= 0 && row.choice_index <= 3) {
      votes[row.choice_index] += 1;
    }
    if (row.user_id === userId) myVote = row.choice_index;
  }
  const totalVotes = votes[0] + votes[1] + votes[2] + votes[3];

  return {
    room,
    session: session || null,
    queue: queue || [],
    messages: (messages || []).reverse(),
    votes,
    totalVotes,
    myVote,
    serverTime: new Date().toISOString(),
  };
}

export async function GET(req: Request) {
  try {
    const env = getEnv();
    if (!env) {
      return NextResponse.json({ error: "Server configuration missing." }, { status: 500 });
    }
    const userId = await resolveUserId(req, env.supabaseUrl, env.supabaseAnonKey);
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const url = new URL(req.url);
    const slug = (url.searchParams.get("slug") || "").trim().toLowerCase();
    if (!slug) {
      return NextResponse.json({ error: "Missing room slug." }, { status: 400 });
    }

    const admin = createAdminClient(env.supabaseUrl, env.serviceRoleKey);
    const [{ data: room }, { data: profile }] = await Promise.all([
      admin
        .from("arena_rooms")
        .select("id, slug, name, description, category, track_scope, is_pro_only")
        .eq("slug", slug)
        .maybeSingle(),
      admin
        .from("profiles")
        .select("study_track, plan, plan_renews_at")
        .eq("id", userId)
        .maybeSingle(),
    ]);

    if (!room) {
      return NextResponse.json({ error: "Arena room not found." }, { status: 404 });
    }
    const denial = checkRoomAccess(room, profile);
    if (denial) {
      return NextResponse.json({ error: denial }, { status: 403 });
    }

    const payload = await fetchOgaPayload(admin, room, userId);
    return NextResponse.json(payload);
  } catch (err) {
    console.error("Sability /api/arena/oga GET error:", err);
    return NextResponse.json({ error: "Unable to load Oga Pass Oga." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const env = getEnv();
    if (!env) {
      return NextResponse.json({ error: "Server configuration missing." }, { status: 500 });
    }

    const [userId, body] = await Promise.all([
      resolveUserId(req, env.supabaseUrl, env.supabaseAnonKey),
      req.json().catch(() => ({})) as Promise<{
        slug?: unknown;
        action?: unknown;
        choiceIndex?: unknown;
        text?: unknown;
      }>,
    ]);

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const slug = typeof body.slug === "string" ? body.slug.trim().toLowerCase() : "";
    const action = typeof body.action === "string" ? body.action.trim() : "";
    if (!slug || !action) {
      return NextResponse.json({ error: "Missing slug or action." }, { status: 400 });
    }

    const admin = createAdminClient(env.supabaseUrl, env.serviceRoleKey);
    const [{ data: room }, { data: profile }] = await Promise.all([
      admin
        .from("arena_rooms")
        .select("id, slug, name, description, category, track_scope, is_pro_only")
        .eq("slug", slug)
        .maybeSingle(),
      admin
        .from("profiles")
        .select("username, preferred_name, study_track, plan, plan_renews_at")
        .eq("id", userId)
        .maybeSingle(),
    ]);

    if (!room) {
      return NextResponse.json({ error: "Arena room not found." }, { status: 404 });
    }
    const denial = checkRoomAccess(room, profile);
    if (denial) {
      return NextResponse.json({ error: denial }, { status: 403 });
    }

    const handle = profile?.username
      ? `@${profile.username}`
      : profile?.preferred_name?.trim() || "Scholar";

    if (action === "chat") {
      const now = Date.now();
      const lastTs = chatCooldownMap.get(userId) || 0;
      if (now - lastTs < CHAT_COOLDOWN_MS) {
        return NextResponse.json(
          { error: "Easy! Wait a split second before sending again." },
          { status: 429 }
        );
      }
      const rawText = typeof body.text === "string" ? body.text.trim().slice(0, 140) : "";
      if (!rawText) {
        return NextResponse.json({ error: "Message cannot be empty." }, { status: 400 });
      }
      if (BAD_URL_RE.test(rawText)) {
        return NextResponse.json({ error: "Links are not allowed in the arena." }, { status: 400 });
      }
      chatCooldownMap.set(userId, now);

      const { data: msg } = await admin
        .from("arena_messages")
        .insert({
          room_id: room.id,
          user_id: userId,
          handle,
          body: rawText,
          kind: "oga_chat",
          meta: {},
        })
        .select("id, user_id, handle, body, kind, meta, created_at")
        .single();

      return NextResponse.json({ ok: true, message: msg || null });
    }

    const { data: session } = await admin
      .from("arena_oga_sessions")
      .select("*")
      .eq("room_id", room.id)
      .maybeSingle();

    if (action === "join_queue") {
      if (session?.status === "active" && session.player_user_id === userId) {
        return NextResponse.json(await fetchOgaPayload(admin, room, userId));
      }
      if (!session || session.status !== "active" || !session.player_user_id) {
        const newSessionId = crypto.randomUUID();
        await postBotMessage(
          admin,
          room.id,
          "oga_bot",
          `${handle} steps up! 20 questions, checkpoints at Q4, Q9, Q14, and Q19. Let's go!`
        );
        await issueQuestion(admin, room, newSessionId, userId, handle, 1, 0, 0, [], false, false);
      } else {
        await admin.from("arena_oga_queue").upsert(
          { room_id: room.id, user_id: userId, handle },
          { onConflict: "room_id,user_id" }
        );
      }
      return NextResponse.json(await fetchOgaPayload(admin, room, userId));
    }

    if (action === "leave_queue") {
      await admin
        .from("arena_oga_queue")
        .delete()
        .eq("room_id", room.id)
        .eq("user_id", userId);
      return NextResponse.json(await fetchOgaPayload(admin, room, userId));
    }

    if (action === "vote") {
      const choiceIndex = typeof body.choiceIndex === "number" ? body.choiceIndex : -1;
      if (
        !session ||
        session.status !== "active" ||
        session.player_user_id === userId ||
        !session.ask_ends_at ||
        Date.parse(session.ask_ends_at) < Date.now() ||
        choiceIndex < 0 ||
        choiceIndex > 3
      ) {
        return NextResponse.json({ error: "Voting is not open right now." }, { status: 400 });
      }
      const elim = Array.isArray(session.eliminated_indices)
        ? (session.eliminated_indices as number[])
        : [];
      if (elim.includes(choiceIndex)) {
        return NextResponse.json({ error: "That option was eliminated." }, { status: 400 });
      }
      await admin.from("arena_oga_votes").upsert(
        {
          session_id: session.session_id,
          q_index: session.q_index,
          user_id: userId,
          choice_index: choiceIndex,
        },
        { onConflict: "session_id,q_index,user_id" }
      );
      return NextResponse.json(await fetchOgaPayload(admin, room, userId));
    }

    // All actions below require being the active player
    if (!session || session.status !== "active" || session.player_user_id !== userId) {
      return NextResponse.json({ error: "It is not your turn right now." }, { status: 403 });
    }

    const expired = await settleExpiredTurn(admin, room, session);
    if (expired) {
      return NextResponse.json(await fetchOgaPayload(admin, room, userId));
    }

    if (action === "walk") {
      const finalPts = session.points || 0;
      await Promise.all([
        awardPoints(admin, room.id, userId, handle, finalPts, false),
        postBotMessage(
          admin,
          room.id,
          "oga_bot",
          `${handle} chose to Walk with ${finalPts} pts! Smart move.`
        ),
      ]);
      await advanceToNextPlayer(admin, room);
      return NextResponse.json(await fetchOgaPayload(admin, room, userId));
    }

    if (action === "lifeline_5050") {
      if (session.lifeline_5050_used) {
        return NextResponse.json({ error: "50:50 already used." }, { status: 400 });
      }
      const { data: ans } = await admin
        .from("arena_oga_answers")
        .select("correct_index")
        .eq("room_id", room.id)
        .maybeSingle();
      if (!ans) {
        return NextResponse.json({ error: "No active question." }, { status: 400 });
      }
      const wrongIndices = [0, 1, 2, 3].filter((i) => i !== ans.correct_index);
      // Shuffle wrong indices and drop 2
      for (let i = wrongIndices.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [wrongIndices[i], wrongIndices[j]] = [wrongIndices[j], wrongIndices[i]];
      }
      const eliminated = wrongIndices.slice(0, 2).sort((a, b) => a - b);

      await Promise.all([
        admin
          .from("arena_oga_sessions")
          .update({
            eliminated_indices: eliminated,
            lifeline_5050_used: true,
            updated_at: new Date().toISOString(),
          })
          .eq("room_id", room.id),
        postBotMessage(
          admin,
          room.id,
          "oga_bot",
          `${handle} used 50:50! Options ${LETTERS[eliminated[0]]} and ${LETTERS[eliminated[1]]} are gone.`
        ),
      ]);
      return NextResponse.json(await fetchOgaPayload(admin, room, userId));
    }

    if (action === "lifeline_ask") {
      if (session.lifeline_ask_used) {
        return NextResponse.json({ error: "Ask the room already used." }, { status: 400 });
      }
      const nowMs = Date.now();
      const askEndsAt = new Date(nowMs + ASK_SEC * 1000).toISOString();
      const extendedQEndsAt = new Date(
        Math.max(
          Date.parse(session.question_ends_at || new Date(nowMs).toISOString()),
          nowMs + (ASK_SEC + 8) * 1000
        )
      ).toISOString();

      await Promise.all([
        admin
          .from("arena_oga_sessions")
          .update({
            lifeline_ask_used: true,
            ask_ends_at: askEndsAt,
            question_ends_at: extendedQEndsAt,
            updated_at: new Date().toISOString(),
          })
          .eq("room_id", room.id),
        postBotMessage(
          admin,
          room.id,
          "oga_bot",
          `${handle} asked the room! Watchers have 15s to vote A, B, C, or D.`
        ),
      ]);
      return NextResponse.json(await fetchOgaPayload(admin, room, userId));
    }

    if (action === "answer") {
      const choiceIndex = typeof body.choiceIndex === "number" ? body.choiceIndex : -1;
      if (choiceIndex < 0 || choiceIndex > 3) {
        return NextResponse.json({ error: "Pick A, B, C, or D." }, { status: 400 });
      }
      const elim = Array.isArray(session.eliminated_indices)
        ? (session.eliminated_indices as number[])
        : [];
      if (elim.includes(choiceIndex)) {
        return NextResponse.json({ error: "That option was eliminated." }, { status: 400 });
      }

      const { data: ans } = await admin
        .from("arena_oga_answers")
        .select("correct_index, explanation")
        .eq("room_id", room.id)
        .eq("session_id", session.session_id)
        .eq("q_index", session.q_index)
        .maybeSingle();

      if (!ans) {
        return NextResponse.json({ error: "Question already closed." }, { status: 409 });
      }

      const opts = Array.isArray(session.options) ? (session.options as string[]) : [];
      const pickedLabel = `${LETTERS[choiceIndex]}. ${opts[choiceIndex] || ""}`.trim();
      const correctLabel = `${LETTERS[ans.correct_index]}. ${opts[ans.correct_index] || ""}`.trim();

      // Persist player's picked answer before bot feedback so chat order is always Question -> Answer -> Feedback
      await admin.from("arena_messages").insert({
        room_id: room.id,
        user_id: userId,
        handle,
        kind: "oga_answer",
        body: pickedLabel,
        meta: {
          session_id: session.session_id,
          q_index: session.q_index,
          choice_index: choiceIndex,
        },
      });

      if (choiceIndex === ans.correct_index) {
        const nextPts = (session.points || 0) + 10;
        const hitCheckpoint = CHECKPOINTS.has(session.q_index);
        const nextSafe = hitCheckpoint ? nextPts : session.safe_points || 0;

        if (session.q_index >= MAX_QUESTIONS) {
          await Promise.all([
            awardPoints(admin, room.id, userId, handle, nextPts, true),
            postBotMessage(
              admin,
              room.id,
              "oga_bot",
              `OGA! ${handle} cleared all 20 questions and finished with ${nextPts} pts! ${ans.explanation || ""}`.trim()
            ),
          ]);
          await advanceToNextPlayer(admin, room);
        } else {
          const cpNote = hitCheckpoint
            ? ` Checkpoint locked! Safe score is now ${nextSafe} pts.`
            : "";
          await postBotMessage(
            admin,
            room.id,
            "oga_bot",
            `Correct! ${handle} now has ${nextPts} points.${cpNote}`
          );
          await issueQuestion(
            admin,
            room,
            session.session_id,
            userId,
            handle,
            session.q_index + 1,
            nextPts,
            nextSafe,
            Array.isArray(session.used_questions) ? (session.used_questions as string[]) : [],
            Boolean(session.lifeline_5050_used),
            Boolean(session.lifeline_ask_used)
          );
        }
      } else {
        const safePts = session.safe_points || 0;
        await Promise.all([
          awardPoints(admin, room.id, userId, handle, safePts, false),
          postBotMessage(
            admin,
            room.id,
            "oga_bot",
            `Wrong! ${handle} picked ${LETTERS[choiceIndex]}. Answer was ${correctLabel}. Drops to safe score: ${safePts} pts.${ans.explanation ? ` ${ans.explanation}` : ""}`
          ),
        ]);
        await advanceToNextPlayer(admin, room);
      }

      return NextResponse.json(await fetchOgaPayload(admin, room, userId));
    }

    return NextResponse.json({ error: "Unknown action." }, { status: 400 });
  } catch (err) {
    console.error("Sability /api/arena/oga POST error:", err);
    return NextResponse.json({ error: "Unexpected arena error." }, { status: 500 });
  }
}
