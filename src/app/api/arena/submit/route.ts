import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import {
  formatArenaAnswer,
  isArenaGuessCorrect,
  pickRandomArenaQuestion,
} from "@/lib/arenaQuestions";

const cooldownMap = new Map<string, number>();
const BAD_URL_RE = /(https?:\/\/|www\.|t\.me\/|wa\.me\/|bit\.ly\/)/i;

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

    // 1.5s anti-spam cooldown per user
    const now = Date.now();
    const lastTs = cooldownMap.get(userId) || 0;
    if (now - lastTs < 1200) {
      return NextResponse.json(
        { error: "Easy! Wait a second before sending again." },
        { status: 429 }
      );
    }
    cooldownMap.set(userId, now);

    const body = (await req.json().catch(() => ({}))) as {
      slug?: unknown;
      roundId?: unknown;
      text?: unknown;
    };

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

    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const [{ data: room }, { data: profile }] = await Promise.all([
      adminClient
        .from("arena_rooms")
        .select("id, slug, name")
        .eq("slug", slug)
        .maybeSingle(),
      adminClient
        .from("profiles")
        .select("username, preferred_name, xp")
        .eq("id", userId)
        .maybeSingle(),
    ]);

    if (!room) {
      return NextResponse.json({ error: "Room not found." }, { status: 404 });
    }

    const handle = profile?.username
      ? `@${profile.username}`
      : profile?.preferred_name?.trim() || "Scholar";

    // Always record the student's chat guess so everyone sees the live race
    await adminClient.from("arena_messages").insert({
      room_id: room.id,
      user_id: userId,
      handle,
      body: rawText,
      kind: "chat",
    });

    if (!roundId) {
      return NextResponse.json({ ok: true, won: false });
    }

    const { data: round } = await adminClient
      .from("arena_rounds")
      .select(
        "id, room_id, question_text, mode, options, accepted_answers, explanation, starts_at, ends_at, status, winner_user_id"
      )
      .eq("id", roundId)
      .eq("room_id", room.id)
      .maybeSingle();

    if (!round || round.status !== "live" || round.winner_user_id) {
      return NextResponse.json({ ok: true, won: false });
    }

    if (Date.parse(round.ends_at) < now) {
      return NextResponse.json({ ok: true, won: false, expired: true });
    }

    const accepted = Array.isArray(round.accepted_answers)
      ? (round.accepted_answers as string[])
      : [];
    const correct = isArenaGuessCorrect(
      rawText,
      accepted,
      round.mode === "mcq" ? "mcq" : "type"
    );

    if (!correct) {
      return NextResponse.json({ ok: true, won: false });
    }

    // Atomic first-winner lock so two simultaneous answers never double-win
    const winnerMs = Math.max(0, now - Date.parse(round.starts_at));
    const { data: wonRow } = await adminClient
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
      .maybeSingle();

    if (!wonRow) {
      return NextResponse.json({ ok: true, won: false, alreadyWon: true });
    }

    // Increment room leaderboard score
    const { data: existingScore } = await adminClient
      .from("arena_scores")
      .select("points, wins")
      .eq("room_id", room.id)
      .eq("user_id", userId)
      .maybeSingle();

    await adminClient.from("arena_scores").upsert(
      {
        room_id: room.id,
        user_id: userId,
        handle,
        points: (existingScore?.points || 0) + 10,
        wins: (existingScore?.wins || 0) + 1,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "room_id,user_id" }
    );

    // Award global XP (+10)
    await adminClient
      .from("profiles")
      .update({
        xp: (profile?.xp || 0) + 10,
        updated_at: new Date().toISOString(),
      })
      .eq("id", userId);

    const timeSec = (winnerMs / 1000).toFixed(1);
    await adminClient.from("arena_messages").insert({
      room_id: room.id,
      user_id: null,
      handle: "Sability Bot",
      kind: "bot_winner",
      body: `${handle} got it first in ${timeSec}s! (+10 pts) ${round.explanation || ""}`.trim(),
      meta: {
        winner_handle: handle,
        winner_ms: winnerMs,
        answer: formatArenaAnswer(round.accepted_answers, round.options, round.mode),
        explanation: round.explanation || "",
        points: 10,
        xp: 10,
      },
    });

    // Spawn the next round right away
    const nextSeed = pickRandomArenaQuestion(room.slug, round.question_text);
    const nextDuration = nextSeed.durationSec ?? 22;
    const nextEndsAt = new Date(Date.now() + nextDuration * 1000).toISOString();
    const { data: nextRound } = await adminClient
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
      .single();

    if (nextRound) {
      await adminClient.from("arena_messages").insert({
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
      });
    }

    return NextResponse.json({
      ok: true,
      won: true,
      pointsAwarded: 10,
      winnerMs,
      nextRound: nextRound || null,
    });
  } catch (err) {
    console.error("Sability /api/arena/submit error:", err);
    return NextResponse.json(
      { error: "Unexpected error submitting answer." },
      { status: 500 }
    );
  }
}
