import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { dispatchPassExpiring3d } from "@/lib/events/dispatcher";
import { sendPushToUser } from "@/lib/pushServer";

interface ScheduledRow {
  id: string;
  user_id: string;
  type: string;
  title: string;
  body: string;
  deep_link: string | null;
  scheduled_for: string;
  attempts: number | null;
}

interface PrefRow {
  user_id: string;
  enabled: boolean;
  classes_enabled: boolean;
  assignments_enabled: boolean;
  streak_enabled: boolean;
  exams_enabled: boolean;
  weak_topic_enabled: boolean;
  marketing_enabled: boolean;
  quiet_hours_start: string;
  quiet_hours_end: string;
  daily_cap: number;
  timezone: string;
}

const MAX_ATTEMPTS = 3;

function isTypeAllowed(type: string, pref?: PrefRow): boolean {
  if (!pref) return true;
  if (!pref.enabled) return false;
  switch (type) {
    case "class":
    case "classes":
      return pref.classes_enabled;
    case "assignment":
    case "assignments":
      return pref.assignments_enabled;
    case "streak":
      return pref.streak_enabled;
    case "exam":
    case "exams":
      return pref.exams_enabled;
    case "weak_topic":
      return pref.weak_topic_enabled;
    case "announcement":
    case "marketing":
      return pref.marketing_enabled;
    default:
      return true;
  }
}

function parseMinutes(hhmm: string): number | null {
  const match = hhmm.match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h < 0 || h > 23 || m < 0 || m > 59) return null;
  return h * 60 + m;
}

function isInQuietHours(now: Date, pref?: PrefRow): boolean {
  if (!pref) return false;
  const start = parseMinutes(pref.quiet_hours_start);
  const end = parseMinutes(pref.quiet_hours_end);
  if (start === null || end === null || start === end) return false;

  let localHour = now.getUTCHours();
  let localMinute = now.getUTCMinutes();
  try {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: pref.timezone || "Africa/Lagos",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).formatToParts(now);
    const hPart = parts.find((p) => p.type === "hour")?.value;
    const mPart = parts.find((p) => p.type === "minute")?.value;
    if (hPart && mPart) {
      localHour = Number(hPart) % 24;
      localMinute = Number(mPart);
    }
  } catch {
    // Fallback to UTC if timezone string is unrecognized
  }

  const current = localHour * 60 + localMinute;
  if (start < end) {
    return current >= start && current < end;
  }
  return current >= start || current < end;
}

async function runDispatch(req: Request) {
  const cronSecret = process.env.CRON_SECRET?.trim();
  const authHeader = req.headers.get("authorization") || "";
  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!supabaseUrl || !serviceRoleKey) {
    return NextResponse.json(
      { error: "Supabase service credentials missing." },
      { status: 500 }
    );
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const now = new Date();
  const nowIso = now.toISOString();
  const dayAgoIso = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString();

  await adminClient
    .from("profiles")
    .update({ plan: "free" })
    .eq("plan", "premium")
    .not("plan_renews_at", "is", null)
    .lte("plan_renews_at", nowIso);

  // 3-day Pro pass expiration heads-up (window: 48h to 84h from now)
  const expFromIso = new Date(now.getTime() + 48 * 60 * 60 * 1000).toISOString();
  const expToIso = new Date(now.getTime() + 84 * 60 * 60 * 1000).toISOString();
  let expiringAlerts = 0;

  const { data: expiringProfiles } = await adminClient
    .from("profiles")
    .select("id, preferred_name, google_name, plan_renews_at")
    .eq("plan", "premium")
    .gte("plan_renews_at", expFromIso)
    .lte("plan_renews_at", expToIso)
    .limit(50);

  if (expiringProfiles && expiringProfiles.length > 0) {
    for (const expProfile of expiringProfiles as Array<{
      id: string;
      preferred_name: string | null;
      google_name: string | null;
      plan_renews_at: string | null;
    }>) {
      if (!expProfile.plan_renews_at) continue;
      const authLookup = await adminClient.auth.admin
        .getUserById(expProfile.id)
        .catch(() => ({ data: null }));
      const email = authLookup?.data?.user?.email?.trim() || "";
      const name =
        expProfile.preferred_name?.trim() ||
        expProfile.google_name?.trim() ||
        "Scholar";
      await dispatchPassExpiring3d(adminClient, {
        userId: expProfile.id,
        email,
        name,
        planRenewsAt: expProfile.plan_renews_at,
      });
      expiringAlerts += 1;
    }
  }

  // Evening danger-window check (19:00 to 22:59 Africa/Lagos) for active streaks not yet lit today
  const url = new URL(req.url);
  const forceStreakCheck = url.searchParams.get("includeStreakCheck") === "1";
  let lagosHour = now.getUTCHours();
  let lagosToday = nowIso.slice(0, 10);
  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Africa/Lagos",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      hour12: false,
    }).formatToParts(now);
    const yr = parts.find((p) => p.type === "year")?.value;
    const mo = parts.find((p) => p.type === "month")?.value;
    const dy = parts.find((p) => p.type === "day")?.value;
    const hr = parts.find((p) => p.type === "hour")?.value;
    if (yr && mo && dy) lagosToday = `${yr}-${mo}-${dy}`;
    if (hr) lagosHour = Number(hr) % 24;
  } catch {
    // Fallback to UTC values
  }

  let queuedStreakNudges = 0;
  if (forceStreakCheck || (lagosHour >= 19 && lagosHour <= 22)) {
    const yDate = new Date(Date.parse(`${lagosToday}T12:00:00Z`) - 86_400_000);
    const lagosYesterday = yDate.toISOString().slice(0, 10);
    const eighteenHoursAgo = new Date(
      now.getTime() - 18 * 60 * 60 * 1000
    ).toISOString();

    const { data: atRiskProfiles } = await adminClient
      .from("profiles")
      .select("id, streak_count, pidgin_mode")
      .gte("streak_count", 2)
      .eq("last_study_date", lagosYesterday)
      .limit(150);

    const candidates = (atRiskProfiles || []) as {
      id: string;
      streak_count: number;
      pidgin_mode: boolean;
    }[];

    if (candidates.length > 0) {
      const candidateIds = candidates.map((c) => c.id);
      const dedupeKeys = candidates.map((c) => `streak:${c.id}:${lagosToday}`);

      const [{ data: recentStreakLogs }, { data: existingKeys }] =
        await Promise.all([
          adminClient
            .from("notification_log")
            .select("user_id")
            .in("user_id", candidateIds)
            .eq("type", "streak")
            .gte("sent_at", eighteenHoursAgo),
          adminClient
            .from("scheduled_notifications")
            .select("dedupe_key")
            .in("dedupe_key", dedupeKeys),
        ]);

      const alreadySent = new Set(
        ((recentStreakLogs || []) as { user_id: string }[]).map(
          (r) => r.user_id
        )
      );
      const alreadyQueued = new Set(
        ((existingKeys || []) as { dedupe_key: string | null }[])
          .map((r) => r.dedupe_key)
          .filter((k): k is string => Boolean(k))
      );

      const toInsert = candidates
        .filter(
          (c) =>
            !alreadySent.has(c.id) &&
            !alreadyQueued.has(`streak:${c.id}:${lagosToday}`)
        )
        .map((c) => ({
          user_id: c.id,
          type: "streak",
          dedupe_key: `streak:${c.id}:${lagosToday}`,
          title: c.pidgin_mode
            ? `Your ${c.streak_count}-day streak dey risk!`
            : `Keep your ${c.streak_count}-day streak alive`,
          body: c.pidgin_mode
            ? "Quick 3 questions before midnight so your flame no quench."
            : "Answer 1 quick question before midnight to keep your flame lit.",
          deep_link: "/",
          scheduled_for: nowIso,
          status: "pending",
          attempts: 0,
        }));

      if (toInsert.length > 0) {
        const { error: insErr } = await adminClient
          .from("scheduled_notifications")
          .insert(toInsert);
        if (!insErr) queuedStreakNudges = toInsert.length;
      }
    }
  }

  const { data: dueRows, error: dueErr } = await adminClient
    .from("scheduled_notifications")
    .select("id, user_id, type, title, body, deep_link, scheduled_for, attempts")
    .eq("status", "pending")
    .lt("attempts", MAX_ATTEMPTS)
    .lte("scheduled_for", nowIso)
    .order("scheduled_for", { ascending: true })
    .limit(100);

  if (dueErr) {
    return NextResponse.json(
      { error: dueErr.message || "Failed to fetch scheduled notifications." },
      { status: 500 }
    );
  }

  const rows = (dueRows || []) as ScheduledRow[];
  if (rows.length === 0) {
    return NextResponse.json({
      ok: true,
      processed: 0,
      sent: 0,
      pushedDevices: 0,
      prunedDevices: 0,
      retried: 0,
      skipped: 0,
      queuedStreakNudges,
      expiringAlerts,
    });
  }

  const rowIds = rows.map((r) => r.id);
  await adminClient
    .from("scheduled_notifications")
    .update({ locked_at: nowIso })
    .in("id", rowIds);

  const userIds = Array.from(new Set(rows.map((r) => r.user_id)));
  const hasPaymentRow = rows.some((r) => r.type === "payment");
  const [{ data: prefRows }, { data: recentLogs }, activePremiumRes] =
    await Promise.all([
      adminClient
        .from("notification_preferences")
        .select(
          "user_id, enabled, classes_enabled, assignments_enabled, streak_enabled, exams_enabled, weak_topic_enabled, marketing_enabled, quiet_hours_start, quiet_hours_end, daily_cap, timezone"
        )
        .in("user_id", userIds),
      adminClient
        .from("notification_log")
        .select("user_id")
        .in("user_id", userIds)
        .gte("sent_at", dayAgoIso),
      hasPaymentRow
        ? adminClient
            .from("profiles")
            .select("id, plan, plan_renews_at")
            .in("id", userIds)
            .eq("plan", "premium")
        : Promise.resolve({ data: [] }),
    ]);

  const activePremiumUsers = new Set<string>();
  ((activePremiumRes.data || []) as Array<{
    id: string;
    plan: string | null;
    plan_renews_at: string | null;
  }>).forEach((p) => {
    if (
      p.plan === "premium" &&
      (!p.plan_renews_at || Date.parse(p.plan_renews_at) > now.getTime())
    ) {
      activePremiumUsers.add(p.id);
    }
  });

  const prefMap = new Map<string, PrefRow>();
  ((prefRows || []) as PrefRow[]).forEach((p) => prefMap.set(p.user_id, p));

  const dailyCounts = new Map<string, number>();
  ((recentLogs || []) as { user_id: string }[]).forEach((entry) => {
    dailyCounts.set(entry.user_id, (dailyCounts.get(entry.user_id) || 0) + 1);
  });

  let sent = 0;
  let pushedDevices = 0;
  let prunedDevices = 0;
  let retried = 0;
  let skipped = 0;

  for (const row of rows) {
    const pref = prefMap.get(row.user_id);
    const cap = pref?.daily_cap ?? 2;
    const countToday = dailyCounts.get(row.user_id) || 0;

    if (row.type === "payment" && activePremiumUsers.has(row.user_id)) {
      await adminClient
        .from("scheduled_notifications")
        .update({ status: "cancelled", locked_at: null })
        .eq("id", row.id);
      skipped += 1;
      continue;
    }

    if (!isTypeAllowed(row.type, pref) || countToday >= cap) {
      await adminClient
        .from("scheduled_notifications")
        .update({ status: "cancelled", locked_at: null })
        .eq("id", row.id);
      skipped += 1;
      continue;
    }

    if (isInQuietHours(now, pref)) {
      // Leave pending for the next cron tick outside quiet hours
      await adminClient
        .from("scheduled_notifications")
        .update({ locked_at: null })
        .eq("id", row.id);
      skipped += 1;
      continue;
    }

    const pushRes = await sendPushToUser(adminClient, row.user_id, {
      title: row.title,
      body: row.body,
      deep_link: row.deep_link || "/",
      type: row.type,
    });
    pushedDevices += pushRes.sentDevices;
    prunedDevices += pushRes.prunedDevices;

    const transientErr = pushRes.transientErrors.get(row.user_id);
    if (pushRes.sentDevices === 0 && transientErr) {
      const nextAttempts = (row.attempts || 0) + 1;
      if (nextAttempts < MAX_ATTEMPTS) {
        const retryAt = new Date(
          now.getTime() + nextAttempts * 15 * 60_000
        ).toISOString();
        await adminClient
          .from("scheduled_notifications")
          .update({
            attempts: nextAttempts,
            last_error: transientErr,
            scheduled_for: retryAt,
            locked_at: null,
          })
          .eq("id", row.id);
        retried += 1;
      } else {
        await adminClient
          .from("scheduled_notifications")
          .update({
            status: "failed",
            attempts: nextAttempts,
            last_error: transientErr,
            locked_at: null,
          })
          .eq("id", row.id);
        skipped += 1;
      }
      continue;
    }

    const { error: logErr } = await adminClient.from("notification_log").insert({
      user_id: row.user_id,
      type: row.type,
      title: row.title,
      body: row.body,
      deep_link: row.deep_link,
      status: pushRes.sentDevices > 0 ? "pushed" : "sent",
      sent_at: nowIso,
      delivered_at: pushRes.sentDevices > 0 ? nowIso : null,
    });

    if (logErr) {
      await adminClient
        .from("scheduled_notifications")
        .update({ last_error: logErr.message, locked_at: null })
        .eq("id", row.id);
      skipped += 1;
      continue;
    }

    await adminClient
      .from("scheduled_notifications")
      .update({
        status: "sent",
        attempts: (row.attempts || 0) + 1,
        last_error: null,
        locked_at: null,
      })
      .eq("id", row.id);

    dailyCounts.set(row.user_id, countToday + 1);
    sent += 1;
  }

  return NextResponse.json({
    ok: true,
    processed: rows.length,
    sent,
    pushedDevices,
    prunedDevices,
    retried,
    skipped,
    queuedStreakNudges,
    expiringAlerts,
  });
}

export async function GET(req: Request) {
  return runDispatch(req);
}

export async function POST(req: Request) {
  return runDispatch(req);
}
