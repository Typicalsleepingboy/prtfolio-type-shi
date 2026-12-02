import { getServerConfig } from './env';

export interface RateLimitPolicy {
  bucket: string;
  limit: number;
  windowMs: number;
}

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  retryAfterSeconds: number;
}

interface CounterEntry {
  count: number;
  resetAt: number;
}

const MAX_STORE_ENTRIES = 10_000;
const store = new Map<string, CounterEntry>();
let lastPruneAt = Date.now();

function pruneExpired(now: number): void {
  if (now - lastPruneAt < 60_000 && store.size < MAX_STORE_ENTRIES) return;
  lastPruneAt = now;
  for (const [key, entry] of store.entries()) {
    if (entry.resetAt <= now) {
      store.delete(key);
    }
  }
  if (store.size >= MAX_STORE_ENTRIES) {
    const excess = store.size - Math.floor(MAX_STORE_ENTRIES * 0.75);
    let removed = 0;
    for (const key of store.keys()) {
      store.delete(key);
      removed += 1;
      if (removed >= excess) break;
    }
  }
}

export function getClientIp(request: Request, fallbackAddress?: string): string {
  const { trustProxy } = getServerConfig();
  if (trustProxy) {
    const cfIp = request.headers.get('cf-connecting-ip')?.trim();
    if (cfIp) return cfIp.slice(0, 64);
    const forwarded = request.headers.get('x-forwarded-for');
    if (forwarded) {
      const first = forwarded.split(',')[0]?.trim();
      if (first) return first.slice(0, 64);
    }
  }
  return (fallbackAddress ?? '127.0.0.1').slice(0, 64);
}

export function checkRateLimit(ip: string, policy: RateLimitPolicy): RateLimitResult {
  const now = Date.now();
  pruneExpired(now);
  const key = `${policy.bucket}:${ip}`;
  const existing = store.get(key);

  if (!existing || existing.resetAt <= now) {
    store.set(key, { count: 1, resetAt: now + policy.windowMs });
    return {
      allowed: true,
      limit: policy.limit,
      remaining: Math.max(0, policy.limit - 1),
      retryAfterSeconds: Math.ceil(policy.windowMs / 1000),
    };
  }

  existing.count += 1;
  const retryAfterSeconds = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
  const allowed = existing.count <= policy.limit;

  return {
    allowed,
    limit: policy.limit,
    remaining: Math.max(0, policy.limit - existing.count),
    retryAfterSeconds,
  };
}

export function resetRateLimitKey(ip: string, bucket: string): void {
  store.delete(`${bucket}:${ip}`);
}

export const RATE_LIMITS = {
  publicPage: { bucket: 'public-page', limit: 60, windowMs: 60_000 },
  publicImage: { bucket: 'public-image', limit: 120, windowMs: 60_000 },
  adminLogin: { bucket: 'admin-login', limit: 5, windowMs: 15 * 60_000 },
  adminApi: { bucket: 'admin-api', limit: 40, windowMs: 60_000 },
  secretProbe: { bucket: 'secret-probe', limit: 20, windowMs: 5 * 60_000 },
} as const satisfies Record<string, RateLimitPolicy>;
