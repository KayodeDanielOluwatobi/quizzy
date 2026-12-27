import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { sendPushToUser } from "@/lib/pushServer";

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
      return NextResponse.json({ error: "Session expired." }, { status: 401 });
    }

    const devEmail = (
      process.env.DEV_ALERT_EMAIL?.trim() || "dkayode61@gmail.com"
    ).toLowerCase();
    if ((userData.user.email || "").toLowerCase() !== devEmail) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    const userId = userData.user.id;
    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { data: profile } = await adminClient
      .from("profiles")
      .select("pidgin_mode")
      .eq("id", userId)
      .maybeSingle();

    const pidgin = Boolean(profile?.pidgin_mode);
    const title = pidgin ? "Sharp! Push dey work" : "Notifications are live";
    const body = pidgin
      ? "Your reminders and Sability Pro alerts go land right here."
      : "Your study reminders and Sability Pro alerts will arrive right here.";
    const nowIso = new Date().toISOString();

    const pushRes = await sendPushToUser(adminClient, userId, {
      title,
      body,
      deep_link: "/settings/notifications",
      type: "announcement",
    });

    await adminClient.from("notification_log").insert({
      user_id: userId,
      type: "announcement",
      title,
      body,
      deep_link: "/settings/notifications",
      status: pushRes.sentDevices > 0 ? "pushed" : "sent",
      sent_at: nowIso,
      delivered_at: pushRes.sentDevices > 0 ? nowIso : null,
    });

    return NextResponse.json({
      ok: true,
      pushConfigured: pushRes.configured,
      attemptedDevices: pushRes.attemptedDevices,
      sentDevices: pushRes.sentDevices,
      prunedDevices: pushRes.prunedDevices,
      lastError: pushRes.transientErrors.get(userId) || null,
    });
  } catch (err) {
    console.error("Sability /api/notifications/test error:", err);
    return NextResponse.json(
      { error: "Could not send test notification." },
      { status: 500 }
    );
  }
}
