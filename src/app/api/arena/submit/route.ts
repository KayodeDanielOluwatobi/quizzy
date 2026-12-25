import crypto from "crypto";
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";

export async function POST(req: Request) {
  const t0 = performance.now();
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

    if (!supabaseUrl || !supabaseAnonKey) {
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

    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
    if (serviceRoleKey) {
      const adminClient = createClient(supabaseUrl, serviceRoleKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
      const tokHash = crypto
        .createHash("sha256")
        .update(token)
        .digest("hex")
        .slice(0, 16);
      const rl = await checkRateLimit(
        adminClient,
        `arena:submit:${getClientIp(req)}:${tokHash}`,
        40,
        60
      );
      if (!rl.allowed) {
        return NextResponse.json(
          { error: "Slow down a bit before sending another guess." },
          { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
        );
      }
    }

    const body = (await req.json().catch(() => ({}))) as {
      slug?: unknown;
      roundId?: unknown;
      text?: unknown;
    };
    const slug =
      typeof body.slug === "string" ? body.slug.trim().toLowerCase() : "";
    const roundId =
      typeof body.roundId === "string" && body.roundId.trim()
        ? body.roundId.trim()
        : null;
    const text = typeof body.text === "string" ? body.text : "";

    const userClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const tRpc = performance.now();
    const { data, error } = await userClient.rpc("arena_submit_guess", {
      p_slug: slug,
      p_round_id: roundId,
      p_text: text,
    });
    const rpcMs = Math.round(performance.now() - tRpc);
    const totalMs = Math.round(performance.now() - t0);
    const headers = {
      "Server-Timing": `rpc;dur=${rpcMs}, total;dur=${totalMs}`,
    };

    if (error) {
      console.error("Sability /api/arena/submit rpc error:", error);
      return NextResponse.json(
        { error: error.message || "Unexpected error sending message." },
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
        { error: payload.error || "Could not send message." },
        { status: payload.status || 400, headers }
      );
    }

    return NextResponse.json(payload, { headers });
  } catch (err) {
    console.error("Sability /api/arena/submit error:", err);
    return NextResponse.json(
      { error: "Unexpected error sending message." },
      { status: 500 }
    );
  }
}
