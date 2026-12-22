import { createClient } from "@supabase/supabase-js";

export interface AiHealthInput {
  endpoint: string;
  provider: string;
  status: "ok" | "fallback" | "error";
  latencyMs: number;
  fallbackUsed: boolean;
  errorCode?: string | null;
}

export function logAiHealth(input: AiHealthInput): void {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!supabaseUrl || !serviceRoleKey) return;

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  void Promise.resolve(
    adminClient.from("ai_health_logs").insert({
      endpoint: input.endpoint.slice(0, 80),
      provider: input.provider.slice(0, 40),
      status: input.status,
      latency_ms: Math.max(0, Math.round(input.latencyMs)),
      fallback_used: Boolean(input.fallbackUsed),
      error_code: input.errorCode ? input.errorCode.slice(0, 80) : null,
    })
  ).catch(() => undefined);
}
