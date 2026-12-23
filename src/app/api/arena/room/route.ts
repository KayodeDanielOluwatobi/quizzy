import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { formatArenaAnswer, pickRandomArenaQuestion } from "@/lib/arenaQuestions";
import { isPremiumActive } from "@/lib/billing";
import { normalizeHandle, validateHandle } from "@/lib/arenaHandle";

function getClients() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!supabaseUrl || !supabaseAnonKey || !serviceRoleKey) return null;
  return {
    authClient: createClient(supabaseUrl, supabaseAnonKey),
    adminClient: createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    }),
  };
}

async function resolveUser(
  req: Request,
  authClient: NonNullable<ReturnType<typeof getClients>>["authClient"]
) {
  const authHeader = req.headers.get("authorization") || "";
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : "";
  if (!token) return null;
  const { data, error } = await authClient.auth.getUser(token);
  if (error || !data?.user) return null;
  return data.user;
}

export async function GET(req: Request) {
  try {
    const clients = getClients();
    if (!clients) {
      return NextResponse.json(
        { error: "Server configuration missing." },
        { status: 500 }
      );
    }

    const user = await resolveUser(req, clients.authClient);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const url = new URL(req.url);
    const slug = (url.searchParams.get("slug") || "").trim().toLowerCase();
    if (!slug) {
      return NextResponse.json({ error: "Missing room slug." }, { status: 400 });
    }

    const { adminClient } = clients;

    const [{ data: room }, { data: profileRow }] = await Promise.all([
      adminClient
        .from("arena_rooms")
        .select("id, slug, name, description, category, mode, track_scope, is_pro_only")
        .eq("slug", slug)
        .maybeSingle(),
      adminClient
        .from("profiles")
        .select("study_track, plan, plan_renews_at")
        .eq("id", user.id)
        .maybeSingle(),
    ]);

    if (!room) {
      return NextResponse.json({ error: "Arena room not found." }, { status: 404 });
    }

    const userTrack = profileRow?.study_track || "university";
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
    if (room.is_pro_only && !isPremiumActive(profileRow)) {
      return NextResponse.json(
        { error: "This arena room requires Sability Pro." },
        { status: 403 }
      );
    }

    // Check current live round
    let { data: liveRound } = await adminClient
      .from("arena_rounds")
      .select(
        "id, room_id, question_text, mode, options, accepted_answers, explanation, starts_at, ends_at, status"
      )
      .eq("room_id", room.id)
      .eq("status", "live")
      .order("starts_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    const nowMs = Date.now();
    if (liveRound && Date.parse(liveRound.ends_at) <= nowMs) {
      const { data: expired } = await adminClient
        .from("arena_rounds")
        .update({ status: "expired" })
        .eq("id", liveRound.id)
        .eq("status", "live")
        .select("id")
        .maybeSingle();

      if (expired) {
        const answer = formatArenaAnswer(
          liveRound.accepted_answers,
          liveRound.options,
          liveRound.mode
        );
        await adminClient.from("arena_messages").insert({
          room_id: room.id,
          user_id: null,
          handle: "Sability Bot",
          kind: "bot_timeout",
          body: `Time's up! Answer: ${answer}. ${liveRound.explanation || ""}`.trim(),
          meta: { answer, explanation: liveRound.explanation || "" },
        });
      }
      liveRound = null;
    }

    // Spawn a fresh round if none is live (Live Multiplayer rooms are pure Fast-Type)
    if (!liveRound) {
      const { data: past } = await adminClient
        .from("arena_rounds")
        .select("question_text")
        .eq("room_id", room.id)
        .order("starts_at", { ascending: false })
        .limit(200);
      const recent = (past || []).map((r) => r.question_text as string);
      const seed = pickRandomArenaQuestion(room.slug, recent, "type");
      const durationSec = seed.durationSec ?? 22;
      const endsAt = new Date(Date.now() + durationSec * 1000).toISOString();
      const { data: created } = await adminClient
        .from("arena_rounds")
        .insert({
          room_id: room.id,
          question_text: seed.text,
          mode: seed.mode,
          options: seed.options ?? null,
          accepted_answers: seed.acceptedAnswers,
          explanation: seed.explanation,
          ends_at: endsAt,
          status: "live",
        })
        .select(
          "id, room_id, question_text, mode, options, accepted_answers, explanation, starts_at, ends_at, status"
        )
        .single();

      if (created) {
        liveRound = created;
        await adminClient.from("arena_messages").insert({
          room_id: room.id,
          user_id: null,
          handle: "Sability Bot",
          kind: "bot_question",
          body: seed.text,
          meta: {
            round_id: created.id,
            mode: seed.mode,
            options: seed.options ?? null,
          },
        });
      } else {
        // Another player's request created the round first. Use theirs.
        const { data: winnerRound } = await adminClient
          .from("arena_rounds")
          .select(
            "id, room_id, question_text, mode, options, accepted_answers, explanation, starts_at, ends_at, status"
          )
          .eq("room_id", room.id)
          .eq("status", "live")
          .limit(1)
          .maybeSingle();
        liveRound = winnerRound;
      }
    }

    const [{ data: messages }, { data: scores }, { data: mine }, { count: roundNumber }] = await Promise.all([
      adminClient
        .from("arena_messages")
        .select("id, room_id, user_id, handle, body, kind, meta, created_at")
        .eq("room_id", room.id)
        .in("kind", ["chat", "bot_question", "bot_winner", "bot_timeout"])
        .order("created_at", { ascending: false })
        .limit(40),
      adminClient
        .from("arena_scores")
        .select("user_id, handle, points, wins")
        .eq("room_id", room.id)
        .order("points", { ascending: false })
        .order("wins", { ascending: false })
        .limit(10),
      adminClient
        .from("arena_scores")
        .select("points, wins")
        .eq("room_id", room.id)
        .eq("user_id", user.id)
        .maybeSingle(),
      adminClient
        .from("arena_rounds")
        .select("id", { count: "exact", head: true })
        .eq("room_id", room.id),
    ]);

    let me = null;
    if (mine) {
      const { count: ahead } = await adminClient
        .from("arena_scores")
        .select("user_id", { count: "exact", head: true })
        .eq("room_id", room.id)
        .gt("points", mine.points);
      me = { ...mine, rank: (ahead ?? 0) + 1 };
    }

    // NEVER send accepted_answers to the client while a round is live
    const safeRound = liveRound
      ? {
          id: liveRound.id,
          question_text: liveRound.question_text,
          mode: liveRound.mode,
          options: liveRound.options,
          starts_at: liveRound.starts_at,
          ends_at: liveRound.ends_at,
          status: liveRound.status,
        }
      : null;

    return NextResponse.json({
      room,
      round: safeRound,
      messages: (messages || []).reverse(),
      scores: scores || [],
      me,
      roundNumber: roundNumber ?? null,
      serverTime: new Date().toISOString(),
    });
  } catch (err) {
    console.error("Sability /api/arena/room GET error:", err);
    return NextResponse.json(
      { error: "Unable to load arena room." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const clients = getClients();
    if (!clients) {
      return NextResponse.json(
        { error: "Server configuration missing." },
        { status: 500 }
      );
    }

    const user = await resolveUser(req, clients.authClient);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const body = (await req.json().catch(() => ({}))) as { username?: unknown };
    const raw =
      typeof body.username === "string" ? normalizeHandle(body.username) : "";

    const problem = validateHandle(raw);
    if (problem) {
      return NextResponse.json({ error: problem }, { status: 400 });
    }

    const { error } = await clients.adminClient
      .from("profiles")
      .update({ username: raw, updated_at: new Date().toISOString() })
      .eq("id", user.id);

    if (error) {
      if (error.code === "23505") {
        return NextResponse.json(
          { error: `@${raw} is already taken. Try another one.` },
          { status: 409 }
        );
      }
      return NextResponse.json(
        { error: "Could not save handle." },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true, username: raw });
  } catch (err) {
    console.error("Sability /api/arena/room POST error:", err);
    return NextResponse.json(
      { error: "Unexpected error saving handle." },
      { status: 500 }
    );
  }
}
