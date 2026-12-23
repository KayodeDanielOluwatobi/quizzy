import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import {
  formatArenaAnswer,
  isArenaGuessCorrect,
  pickRandomArenaQuestion,
} from "@/lib/arenaQuestions";
import { isPremiumActive } from "@/lib/billing";

const cooldownMap = new Map<string, number>();
const roomCache = new Map<
  string,
  {
    id: string;
    slug: string;
    name: string;
    track_scope: string;
    is_pro_only: boolean;
    ts: number;
  }
>();
const ROOM_CACHE_TTL_MS = 5 * 60 * 1000;
const BAD_URL_RE = /(https?:\/\/|www\.|t\.me\/|wa\.me\/|bit\.ly\/)/i;

const MESSAGE_COLUMNS = "id, user_id, handle, body, kind, meta, created_at";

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

    // Parse body and validate auth token concurrently
    const authClient = createClient(supabaseUrl, supabaseAnonKey);
    const [userRes, body] = await Promise.all([
      authClient.auth.getClaims(token),
      req.json().catch(() => ({})) as Promise<{
        slug?: unknown;
        roundId?: unknown;
        text?: unknown;
      }>,
    ]);

    if (userRes.error || !userRes.data?.claims?.sub) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }
    const userId = userRes.data.claims.sub;

    // 0.4s anti-spam cooldown per user
    const now = Date.now();
    const lastTs = cooldownMap.get(userId) || 0;
    if (now - lastTs < 400) {
      return NextResponse.json(
        { error: "Easy! Wait a second before sending again." },
        { status: 429 }
      );
    }

    const slug =
      typeof body.slug === "string" ? body.slug.trim().toLowerCase() : "";
    const roundId = typeof body.roundId === "string" ? body.roundId.trim() : "";
    const rawText =
      typeof body.text === "string" ? body.text.trim().slice(0, 140) : "";

    if (!slug || !rawText) {
      return NextResponse.json(
        { error: "Message cannot be empty." },
        { status: 400 }
      );
    }

    if (BAD_URL_RE.test(rawText)) {
      return NextResponse.json(
        { error: "Links are not allowed inside quiz arenas." },
        { status: 400 }
      );
    }

    cooldownMap.set(userId, now);

    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    // Check in-memory room cache first to skip a DB lookup on every message
    const cachedRoom = roomCache.get(slug);
    const roomPromise =
      cachedRoom && now - cachedRoom.ts < ROOM_CACHE_TTL_MS
        ? Promise.resolve({ data: cachedRoom })
        : adminClient
            .from("arena_rooms")
            .select("id, slug, name, track_scope, is_pro_only")
            .eq("slug", slug)
            .maybeSingle();

    // Fetch room (if uncached), profile, and active round in a single parallel wave
    const [roomRes, profileRes, roundRes] = await Promise.all([
      roomPromise,
      adminClient
        .from("profiles")
        .select("username, preferred_name, xp, study_track, plan, plan_renews_at")
        .eq("id", userId)
        .maybeSingle(),
      roundId
        ? adminClient
            .from("arena_rounds")
            .select(
              "id, room_id, question_text, mode, options, accepted_answers, explanation, starts_at, ends_at, status, winner_user_id"
            )
            .eq("id", roundId)
            .maybeSingle()
        : Promise.resolve({ data: null }),
    ]);

    const room = roomRes.data;
    if (!room) {
      return NextResponse.json({ error: "Room not found." }, { status: 404 });
    }
    if (!cachedRoom || now - cachedRoom.ts >= ROOM_CACHE_TTL_MS) {
      roomCache.set(slug, {
        id: room.id,
        slug: room.slug,
        name: room.name,
        track_scope: room.track_scope || "all",
        is_pro_only: Boolean(room.is_pro_only),
        ts: now,
      });
    }

    const profile = profileRes.data;
    const userTrack = profile?.study_track || "university";
    if (
      room.track_scope &&
      room.track_scope !== "all" &&
      room.track_scope !== userTrack
    ) {
      const error =
        room.track_scope === "secondary"
          ? "This arena room is only available to secondary school students."
          : room.track_scope === "university"
            ? "This arena room is only available to university students."
            : room.track_scope === "scholarship"
              ? "This arena room is only available to aptitude and scholarship candidates."
              : "This arena room is not available for your study track.";
      return NextResponse.json({ error }, { status: 403 });
    }
    if (room.is_pro_only && !isPremiumActive(profile)) {
      return NextResponse.json(
        { error: "This arena room is only available to Sability Pro." },
        { status: 403 }
      );
    }
    const handle = profile?.username
      ? `@${profile.username}`
      : profile?.preferred_name?.trim() || "Scholar";

    const round =
      roundRes.data && roundRes.data.room_id === room.id ? roundRes.data : null;

    const accepted = Array.isArray(round?.accepted_answers)
      ? (round.accepted_answers as string[])
      : [];

    const isRoundOpen = Boolean(
      round &&
        round.status === "live" &&
        !round.winner_user_id &&
        Date.parse(round.ends_at) >= now
    );

    const correct = isRoundOpen
      ? isArenaGuessCorrect(
          rawText,
          accepted,
          round!.mode === "mcq" ? "mcq" : "type"
        )
      : false;

    // Fast path: non-winning message completes in just 2 total DB waves
    if (!correct || !round) {
      const { data: insertedMsg } = await adminClient
        .from("arena_messages")
        .insert({
          room_id: room.id,
          user_id: userId,
          handle,
          body: rawText,
          kind: "chat",
        })
        .select(MESSAGE_COLUMNS)
        .single();

      return NextResponse.json({
        ok: true,
        won: false,
        expired: Boolean(round && Date.parse(round.ends_at) < now),
        message: insertedMsg || null,
      });
    }

    // Winning path: lock round, save chat message, and read existing score in parallel
    const winnerMs = Math.max(0, now - Date.parse(round.starts_at));
    const [wonRes, msgRes, scoreRes] = await Promise.all([
      adminClient
        .from("arena_rounds")
        .update({
          status: "won",
          winner_user_id: userId,
          winner_handle: handle,
          winner_ms: winnerMs,
        })
        .eq("id", round.id)
        .is("winner_user_id", null)
        .select("id")
        .maybeSingle(),
      adminClient
        .from("arena_messages")
        .insert({
          room_id: room.id,
          user_id: userId,
          handle,
          body: rawText,
          kind: "chat",
        })
        .select(MESSAGE_COLUMNS)
        .single(),
      adminClient
        .from("arena_scores")
        .select("points, wins")
        .eq("room_id", room.id)
        .eq("user_id", userId)
        .maybeSingle(),
    ]);

    const insertedMsg = msgRes.data || null;
    if (!wonRes.data) {
      return NextResponse.json({
        ok: true,
        won: false,
        alreadyWon: true,
        message: insertedMsg,
      });
    }

    const timeSec = (winnerMs / 1000).toFixed(1);
    const { data: past } = await adminClient
      .from("arena_rounds")
      .select("question_text")
      .eq("room_id", room.id)
      .order("starts_at", { ascending: false })
      .limit(200);
    const recent = (past || []).map((r) => r.question_text as string);
    const nextSeed = pickRandomArenaQuestion(room.slug, recent, "type");
    const nextDuration = nextSeed.durationSec ?? 22;
    const nextEndsAt = new Date(Date.now() + nextDuration * 1000).toISOString();
    const existingScore = scoreRes.data;

    // Parallelize winner announcement, next round creation, score update, and XP award
    const [winnerMsgRes, nextRoundRes] = await Promise.all([
      adminClient
        .from("arena_messages")
        .insert({
          room_id: room.id,
          user_id: null,
          handle: "Sability Bot",
          kind: "bot_winner",
          body: `${handle} got it first in ${timeSec}s! (+10 pts) ${round.explanation || ""}`.trim(),
          meta: {
            winner_handle: handle,
            winner_ms: winnerMs,
            answer: formatArenaAnswer(
              round.accepted_answers,
              round.options,
              round.mode
            ),
            explanation: round.explanation || "",
            points: 10,
            xp: 10,
          },
        })
        .select(MESSAGE_COLUMNS)
        .single(),
      adminClient
        .from("arena_rounds")
        .insert({
          room_id: room.id,
          question_text: nextSeed.text,
          mode: nextSeed.mode,
          options: nextSeed.options ?? null,
          accepted_answers: nextSeed.acceptedAnswers,
          explanation: nextSeed.explanation,
          ends_at: nextEndsAt,
          status: "live",
        })
        .select("id, question_text, mode, options, starts_at, ends_at, status")
        .single(),
      adminClient.from("arena_scores").upsert(
        {
          room_id: room.id,
          user_id: userId,
          handle,
          points: (existingScore?.points || 0) + 10,
          wins: (existingScore?.wins || 0) + 1,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "room_id,user_id" }
      ),
      adminClient
        .from("profiles")
        .update({
          xp: (profile?.xp || 0) + 10,
          updated_at: new Date().toISOString(),
        })
        .eq("id", userId),
    ]);

    const nextRound = nextRoundRes.data || null;
    let nextQuestionMessage = null;
    if (nextRound) {
      const { data: qMsg } = await adminClient
        .from("arena_messages")
        .insert({
          room_id: room.id,
          user_id: null,
          handle: "Sability Bot",
          kind: "bot_question",
          body: nextSeed.text,
          meta: {
            round_id: nextRound.id,
            mode: nextSeed.mode,
            options: nextSeed.options ?? null,
          },
        })
        .select(MESSAGE_COLUMNS)
        .single();
      nextQuestionMessage = qMsg || null;
    }

    return NextResponse.json({
      ok: true,
      won: true,
      pointsAwarded: 10,
      winnerMs,
      message: insertedMsg,
      winnerMessage: winnerMsgRes.data || null,
      nextRound,
      nextQuestionMessage,
    });
  } catch (err) {
    console.error("Sability /api/arena/submit error:", err);
    return NextResponse.json(
      { error: "Unexpected error sending message." },
      { status: 500 }
    );
  }
}
