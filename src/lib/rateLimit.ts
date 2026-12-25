export function getClientIp(req: Request): string {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) {
    const first = xff.split(",")[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp.slice(0, 64);
  const cfIp = req.headers.get("cf-connecting-ip")?.trim();
  if (cfIp) return cfIp.slice(0, 64);
  return "unknown";
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
}

interface RpcAdminClient {
  rpc: (
    fn: string,
    args: Record<string, unknown>
  ) => PromiseLike<{
    data: unknown;
    error: { message?: string } | null;
  }>;
}

export async function checkRateLimit(
  adminClient: RpcAdminClient,
  bucket: string,
  limit: number,
  windowSec: number
): Promise<RateLimitResult> {
  try {
    const { data, error } = await adminClient.rpc("check_rate_limit", {
      p_bucket: bucket.slice(0, 180),
      p_limit: limit,
      p_window_sec: windowSec,
    });

    if (error) {
      console.error("[rateLimit] check_rate_limit rpc error:", error.message);
      return { allowed: true, remaining: limit, retryAfterSec: 0 };
    }

    const row = Array.isArray(data) ? data[0] : data;
    if (!row || typeof row !== "object") {
      return { allowed: true, remaining: limit, retryAfterSec: 0 };
    }

    const obj = row as {
      allowed?: boolean;
      remaining?: number;
      retry_after_sec?: number;
    };

    return {
      allowed: obj.allowed !== false,
      remaining: typeof obj.remaining === "number" ? obj.remaining : 0,
      retryAfterSec:
        typeof obj.retry_after_sec === "number" ? obj.retry_after_sec : 0,
    };
  } catch (err) {
    console.error("[rateLimit] unexpected error:", err);
    return { allowed: true, remaining: limit, retryAfterSec: 0 };
  }
}
