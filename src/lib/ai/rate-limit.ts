import {
  AI_RATE_LIMIT_MAX,
  AI_RATE_LIMIT_WINDOW_MS,
} from "@/lib/ai/config";

type Bucket = {
  count: number;
  resetAt: number;
};

const buckets = new Map<string, Bucket>();

/** Simple in-memory per-user rate limit. Fine for local learning; not multi-instance safe. */
export function checkAiRateLimit(userId: string): {
  ok: boolean;
  remaining: number;
  retryAfterMs: number;
} {
  const now = Date.now();
  const existing = buckets.get(userId);

  if (!existing || existing.resetAt <= now) {
    buckets.set(userId, { count: 1, resetAt: now + AI_RATE_LIMIT_WINDOW_MS });
    return {
      ok: true,
      remaining: AI_RATE_LIMIT_MAX - 1,
      retryAfterMs: 0,
    };
  }

  if (existing.count >= AI_RATE_LIMIT_MAX) {
    return {
      ok: false,
      remaining: 0,
      retryAfterMs: Math.max(0, existing.resetAt - now),
    };
  }

  existing.count += 1;
  return {
    ok: true,
    remaining: AI_RATE_LIMIT_MAX - existing.count,
    retryAfterMs: 0,
  };
}
