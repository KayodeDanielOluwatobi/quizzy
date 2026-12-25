import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";

const MAX_BATCH = 30;
const EVENT_NAME_RE = /^[a-z][a-z0-9_]{1,63}$/;
const ALLOWED_PLATFORMS = new Set(["web", "pwa", "android", "ios"]);
const ALLOWED_THEMES = new Set(["light", "dark"]);
const FORBIDDEN_PROP_KEYS = new Set([
  "email",
  "name",
  "full_name",
  "first_name",
  "last_name",
  "google_name",
  "preferred_name",
  "phone",
  "whatsapp",
  "password",
  "answer",
  "typed_answer",
  "selected_answer",
  "token",
  "access_token",
]);

interface IncomingEvent {
  event_name?: unknown;
  anonymous_id?: unknown;
  app_version?: unknown;
  platform?: unknown;
  theme?: unknown;
  props?: unknown;
  occurred_at?: unknown;
}

function sanitizeProps(raw: unknown): Record<string, unknown> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const clean: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    const low = key.trim().toLowerCase();
    if (!low || FORBIDDEN_PROP_KEYS.has(low)) continue;
    if (
      typeof value === "string" ||
      typeof value === "number" ||
      typeof value === "boolean" ||
      value === null
    ) {
      clean[key.slice(0, 64)] =
        typeof value === "string" ? value.slice(0, 180) : value;
    }
  }
  return clean;
}

export async function POST(req: Request) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

    if (!supabaseUrl || !supabaseAnonKey || !serviceRoleKey) {
      return NextResponse.json({ ok: true, accepted: 0 });
    }

    const body = (await req.json().catch(() => ({}))) as {
      events?: unknown;
    };
    if (!Array.isArray(body.events) || body.events.length === 0) {
      return NextResponse.json(
        { error: "No events provided." },
        { status: 400 }
      );
    }

    let userId: string | null = null;
    const authHeader = req.headers.get("authorization") || "";
    const token = authHeader.startsWith("Bearer ")
      ? authHeader.slice(7).trim()
      : "";
    if (token) {
      const authClient = createClient(supabaseUrl, supabaseAnonKey);
      const { data } = await authClient.auth.getUser(token);
      if (data?.user?.id) {
        userId = data.user.id;
      }
    }

    const rows = (body.events as IncomingEvent[])
      .slice(0, MAX_BATCH)
      .map((item) => {
        const name =
          typeof item.event_name === "string"
            ? item.event_name.trim().toLowerCase()
            : "";
        if (!EVENT_NAME_RE.test(name)) return null;

        const anonymousId =
          typeof item.anonymous_id === "string" && item.anonymous_id.trim()
            ? item.anonymous_id.trim().slice(0, 80)
            : "unknown";
        const appVersion =
          typeof item.app_version === "string" && item.app_version.trim()
            ? item.app_version.trim().slice(0, 32)
            : "1.0.0";
        const platform =
          typeof item.platform === "string" &&
          ALLOWED_PLATFORMS.has(item.platform)
            ? item.platform
            : "web";
        const theme =
          typeof item.theme === "string" && ALLOWED_THEMES.has(item.theme)
            ? item.theme
            : "light";
        const occurredAt =
          typeof item.occurred_at === "string" &&
          !Number.isNaN(Date.parse(item.occurred_at))
            ? new Date(item.occurred_at).toISOString()
            : new Date().toISOString();

        return {
          event_name: name,
          user_id: userId,
          anonymous_id: anonymousId,
          app_version: appVersion,
          platform,
          theme,
          props: sanitizeProps(item.props),
          occurred_at: occurredAt,
        };
      })
      .filter((row): row is NonNullable<typeof row> => row !== null);

    if (rows.length === 0) {
      return NextResponse.json({ ok: true, accepted: 0 });
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const ip = getClientIp(req);
    const rl = await checkRateLimit(
      adminClient,
      `telemetry:${userId || ip}`,
      40,
      60
    );
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Rate limit exceeded." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
      );
    }

    const { error } = await adminClient.from("telemetry_events").insert(rows);
    if (error) {
      console.error("Sability /api/telemetry insert error:", error.message);
      return NextResponse.json(
        { error: "Could not store telemetry batch." },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true, accepted: rows.length });
  } catch (err) {
    console.error("Sability /api/telemetry error:", err);
    return NextResponse.json(
      { error: "Unexpected telemetry error." },
      { status: 500 }
    );
  }
}
