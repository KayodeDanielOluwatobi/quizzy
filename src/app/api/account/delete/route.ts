import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function POST(req: Request) {
  try {
    const authHeader = req.headers.get("authorization") || "";
    const token = authHeader.startsWith("Bearer ")
      ? authHeader.slice(7).trim()
      : "";

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

    if (!supabaseUrl || !supabaseAnonKey) {
      return NextResponse.json(
        { error: "Server Supabase configuration is missing." },
        { status: 500 }
      );
    }

    if (!serviceRoleKey) {
      return NextResponse.json(
        {
          error:
            "Account deletion is not configured yet. Add SUPABASE_SERVICE_ROLE_KEY on the server.",
        },
        { status: 503 }
      );
    }

    if (!token) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const authClient = createClient(supabaseUrl, supabaseAnonKey);
    const { data: userData, error: userError } = await authClient.auth.getUser(token);
    if (userError || !userData?.user) {
      return NextResponse.json(
        {
          error:
            "Your session expired. Please sign in again before deleting your account.",
        },
        { status: 401 }
      );
    }

    const body = (await req.json().catch(() => ({}))) as {
      reason?: unknown;
      details?: unknown;
    };
    const reason =
      typeof body.reason === "string" ? body.reason.trim().slice(0, 120) : "";
    const details =
      typeof body.details === "string" ? body.details.trim().slice(0, 600) : "";

    const userId = userData.user.id;
    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    if (reason || details) {
      try {
        const { data: profileSnapshot } = await adminClient
          .from("profiles")
          .select("school, department, level, study_track, plan")
          .eq("id", userId)
          .maybeSingle();

        await adminClient.from("account_deletion_feedback").insert({
          reason: reason || "No reason provided",
          details: details || null,
          school: profileSnapshot?.school ?? null,
          department: profileSnapshot?.department ?? null,
          level: profileSnapshot?.level ?? null,
          study_track: profileSnapshot?.study_track ?? null,
          plan: profileSnapshot?.plan ?? null,
        });
      } catch (feedbackErr) {
        console.error(
          "Sability /api/account/delete feedback insert failed:",
          feedbackErr
        );
      }
    }

    // Anonymize Arena chat handles before removing profile/auth (frees username for reuse)
    await Promise.allSettled([
      adminClient
        .from("arena_messages")
        .update({ handle: "Deleted user" })
        .eq("user_id", userId),
      adminClient
        .from("arena_oga_sessions")
        .update({ player_handle: "Deleted user" })
        .eq("player_user_id", userId),
    ]);

    await adminClient.from("quiz_sessions").delete().eq("user_id", userId);
    await adminClient.from("question_attempts").delete().eq("user_id", userId);
    await adminClient.from("profiles").delete().eq("id", userId);

    const { error: deleteErr } = await adminClient.auth.admin.deleteUser(userId);
    if (deleteErr) {
      return NextResponse.json(
        { error: deleteErr.message || "Could not remove auth account." },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Sability /api/account/delete error:", err);
    return NextResponse.json(
      { error: "Unexpected error deleting account." },
      { status: 500 }
    );
  }
}
