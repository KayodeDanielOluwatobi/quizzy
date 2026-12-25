import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { checkRateLimit } from "@/lib/rateLimit";
import { isWebPushConfigured, sendPushToUsers } from "@/lib/pushServer";

export async function POST(req: Request) {
  try {
    if (!isWebPushConfigured()) {
      return NextResponse.json({ ok: true, skipped: "vapid_not_configured" });
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
    if (!supabaseUrl || !supabaseAnonKey || !serviceRoleKey) {
      return NextResponse.json({ ok: true, skipped: "missing_config" });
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

    const body = (await req.json().catch(() => ({}))) as {
      roomId?: unknown;
      eventType?: unknown;
      preview?: unknown;
    };
    const roomId = typeof body.roomId === "string" ? body.roomId.trim() : "";
    const eventType = body.eventType === "round_started" ? "round_started" : "chat";
    const preview =
      typeof body.preview === "string" ? body.preview.trim().slice(0, 100) : "";

    if (!roomId) {
      return NextResponse.json({ error: "Missing roomId." }, { status: 400 });
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    // At most 1 push blast per room every 180s to avoid spam
    const rl = await checkRateLimit(adminClient, `arena:notify:${roomId}`, 1, 180);
    if (!rl.allowed) {
      return NextResponse.json({ ok: true, throttled: true });
    }

    const { data: room } = await adminClient
      .from("arena_rooms")
      .select("id, slug, name, track_scope")
      .eq("id", roomId)
      .maybeSingle();
    if (!room) {
      return NextResponse.json({ error: "Room not found." }, { status: 404 });
    }

    const { data: mutedRows } = await adminClient
      .from("arena_room_mutes")
      .select("user_id")
      .eq("room_id", room.id)
      .eq("muted", true);
    const mutedSet = new Set((mutedRows || []).map((r) => String(r.user_id)));
    mutedSet.add(userData.user.id);

    const { data: tokenUsers } = await adminClient
      .from("device_tokens")
      .select("user_id")
      .eq("is_active", true);
    const candidateIds = Array.from(
      new Set((tokenUsers || []).map((r) => String(r.user_id)))
    ).filter((uid) => !mutedSet.has(uid));

    if (candidateIds.length === 0) {
      return NextResponse.json({ ok: true, sent: 0 });
    }

    // Filter to matching study_track if the room is track-scoped
    let targetIds = candidateIds;
    if (room.track_scope && room.track_scope !== "all") {
      const { data: profiles } = await adminClient
        .from("profiles")
        .select("id, study_track")
        .in("id", candidateIds);
      targetIds = (profiles || [])
        .filter((p) => (p.study_track || "university") === room.track_scope)
        .map((p) => String(p.id));
    }

    if (targetIds.length === 0) {
      return NextResponse.json({ ok: true, sent: 0 });
    }

    const title =
      eventType === "round_started"
        ? `${room.name} is live!`
        : `New chat in ${room.name}`;
    const messageBody =
      eventType === "round_started"
        ? "Someone just kicked off a Speed Race. Tap to jump in!"
        : preview || "Tap to join the conversation.";

    const summary = await sendPushToUsers(adminClient, targetIds, {
      title,
      body: messageBody,
      deep_link: `/arenas/${room.slug}`,
      type: "arena",
    });

    return NextResponse.json({ ok: true, sent: summary.sentDevices });
  } catch (err) {
    console.error("[api/arena/notify] error:", err);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
