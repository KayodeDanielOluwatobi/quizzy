import crypto from "crypto";
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { isPremiumActive } from "@/lib/billing";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";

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

async function fetchOgaPayload(
  admin: AdminClient,
  room: {
    id: string;
    slug: string;
    name: string;
    description: string;
    category: string;
    track_scope: string;
    is_pro_only: boolean;
  },
  userId: string
) {
  const { data: session } = await admin
    .from("arena_oga_sessions")
    .select("*")
    .eq("room_id", room.id)
    .maybeSingle();

  const [{ data: queue }, { data: messages }, { data: voteRows }] =
    await Promise.all([
      admin
        .from("arena_oga_queue")
        .select("id, user_id, handle, joined_at")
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
    voteRows: voteRows || [],
    totalVotes,
    myVote,
    serverTime: new Date().toISOString(),
  };
}

export async function GET(req: Request) {
  const t0 = performance.now();
  try {
    const env = getEnv();
    if (!env) {
      return NextResponse.json({ error: "Server configuration missing." }, { status: 500 });
    }
    const tAuth = performance.now();
    const userId = await resolveUserId(req, env.supabaseUrl, env.supabaseAnonKey);
    const authMs = Math.round(performance.now() - tAuth);
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const url = new URL(req.url);
    const slug = (url.searchParams.get("slug") || "").trim().toLowerCase();
    if (!slug) {
      return NextResponse.json({ error: "Missing room slug." }, { status: 400 });
    }

    const tDb = performance.now();
    const admin = createAdminClient(env.supabaseUrl, env.serviceRoleKey);
    const rl = await checkRateLimit(admin, `arena:oga:get:${userId}`, 45, 60);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many requests. Please wait a moment." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
      );
    }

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

    // If current turn is already expired on initial load, settle atomically via RPC
    if (
      payload.session?.status === "active" &&
      payload.session.question_ends_at &&
      Date.parse(payload.session.question_ends_at) <= Date.now()
    ) {
      const authHeader = req.headers.get("authorization") || "";
      const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
      if (token) {
        const userClient = createClient(env.supabaseUrl, env.supabaseAnonKey, {
          global: { headers: { Authorization: `Bearer ${token}` } },
          auth: { persistSession: false, autoRefreshToken: false },
        });
        const { data: settled } = await userClient.rpc("arena_oga_act", {
          p_slug: slug,
          p_action: "settle_timeout",
          p_choice_index: null,
          p_text: null,
        });
        const settledObj = (settled || {}) as {
          ok?: boolean;
          session?: unknown;
          queue?: unknown;
          newMessages?: unknown[];
          votes?: unknown;
          totalVotes?: number;
          myVote?: number | null;
          serverTime?: string;
        };
        if (settledObj.ok) {
          const dbMs = Math.round(performance.now() - tDb);
          const totalMs = Math.round(performance.now() - t0);
          return NextResponse.json(
            {
              ...payload,
              session: settledObj.session ?? payload.session,
              queue: settledObj.queue ?? payload.queue,
              messages: Array.isArray(settledObj.newMessages)
                ? [...payload.messages, ...settledObj.newMessages]
                : payload.messages,
              votes: settledObj.votes ?? payload.votes,
              voteRows: [],
              totalVotes: settledObj.totalVotes ?? 0,
              myVote: settledObj.myVote ?? null,
              serverTime: settledObj.serverTime ?? payload.serverTime,
            },
            {
              headers: {
                "Server-Timing": `auth;dur=${authMs}, db;dur=${dbMs}, total;dur=${totalMs}`,
              },
            }
          );
        }
      }
    }

    const dbMs = Math.round(performance.now() - tDb);
    const totalMs = Math.round(performance.now() - t0);
    return NextResponse.json(payload, {
      headers: {
        "Server-Timing": `auth;dur=${authMs}, db;dur=${dbMs}, total;dur=${totalMs}`,
      },
    });
  } catch (err) {
    console.error("Sability /api/arena/oga GET error:", err);
    return NextResponse.json({ error: "Unable to load Oga Pass Oga." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const t0 = performance.now();
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
    if (!supabaseUrl || !supabaseAnonKey) {
      return NextResponse.json({ error: "Server configuration missing." }, { status: 500 });
    }

    const authHeader = req.headers.get("authorization") || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
    if (!token) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
    if (serviceRoleKey) {
      const admin = createAdminClient(supabaseUrl, serviceRoleKey);
      const tokHash = crypto
        .createHash("sha256")
        .update(token)
        .digest("hex")
        .slice(0, 16);
      const rl = await checkRateLimit(
        admin,
        `arena:oga:post:${getClientIp(req)}:${tokHash}`,
        45,
        60
      );
      if (!rl.allowed) {
        return NextResponse.json(
          { error: "Slow down a bit before tapping again." },
          { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
        );
      }
    }

    const body = (await req.json().catch(() => ({}))) as {
      slug?: unknown;
      action?: unknown;
      choiceIndex?: unknown;
      text?: unknown;
    };
    const slug = typeof body.slug === "string" ? body.slug.trim().toLowerCase() : "";
    const action = typeof body.action === "string" ? body.action.trim() : "";
    const choiceIndex = typeof body.choiceIndex === "number" ? body.choiceIndex : null;
    const text = typeof body.text === "string" ? body.text : null;

    const userClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const tRpc = performance.now();
    const { data, error } = await userClient.rpc("arena_oga_act", {
      p_slug: slug,
      p_action: action,
      p_choice_index: choiceIndex,
      p_text: text,
    });
    const rpcMs = Math.round(performance.now() - tRpc);
    const totalMs = Math.round(performance.now() - t0);
    const headers = {
      "Server-Timing": `rpc;dur=${rpcMs}, total;dur=${totalMs}`,
    };

    if (error) {
      console.error("Sability /api/arena/oga rpc error:", error);
      return NextResponse.json(
        { error: error.message || "Unexpected arena error." },
        { status: error.code === "42501" ? 401 : 500, headers }
      );
    }

    const payload = (data || {}) as {
      ok?: boolean;
      status?: number;
      error?: string;
    };
    if (payload.ok === false) {
      return NextResponse.json(
        { error: payload.error || "Action failed." },
        { status: payload.status || 400, headers }
      );
    }

    return NextResponse.json(payload, { headers });
  } catch (err) {
    console.error("Sability /api/arena/oga POST error:", err);
    return NextResponse.json({ error: "Unexpected arena error." }, { status: 500 });
  }
}
