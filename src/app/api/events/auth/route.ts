import { after, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { dispatchAuthEvent } from "@/lib/events/dispatcher";
import { checkRateLimit } from "@/lib/rateLimit";

export async function POST(req: Request) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

    if (!supabaseUrl || !supabaseAnonKey || !serviceRoleKey) {
      return NextResponse.json({ ok: false, skipped: true }, { status: 200 });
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

    const user = userData.user;
    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const rl = await checkRateLimit(adminClient, `events:auth:${user.id}`, 6, 60);
    if (!rl.allowed) {
      return NextResponse.json({ ok: true, throttled: true });
    }

    const provider =
      typeof user.app_metadata?.provider === "string"
        ? user.app_metadata.provider
        : "email";

    after(async () => {
      await dispatchAuthEvent(adminClient, {
        userId: user.id,
        email: user.email || "",
        createdAt: user.created_at || null,
        provider,
      });
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[events/auth] error:", err);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
