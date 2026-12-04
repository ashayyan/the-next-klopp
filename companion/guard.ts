// The request guard of the companion service (ADR 0030, T-17-01..T-17-05). Pure functions, so each
// rule has a unit test: Host check (DNS rebinding), Origin allowlist, bearer token parse and
// constant-time compare, and a per-origin token bucket.
import { createHash, timingSafeEqual } from "node:crypto";

/**
 * True when the Host header names this service on loopback. A DNS-rebinding page reaches
 * 127.0.0.1 under its own hostname, so its Host header gives it away (T-17-02).
 */
export function hostAllowed(host: string | undefined, port: number): boolean {
  if (host === undefined) return false;
  const value = host.trim().toLowerCase();
  return value === `127.0.0.1:${port}` || value === `localhost:${port}`;
}

/** True when the Origin header is one of the allowed origins. Exact match, never a pattern. */
export function originAllowed(origin: string | undefined, allowed: ReadonlySet<string>): boolean {
  return origin !== undefined && allowed.has(origin);
}

/** The token of an `Authorization: Bearer <token>` header, or null for anything else. */
export function bearerToken(header: string | undefined): string | null {
  if (header === undefined) return null;
  const match = /^Bearer ([A-Za-z0-9_-]{1,200})$/.exec(header.trim());
  return match ? (match[1] as string) : null;
}

const digest = (value: string): Buffer => createHash("sha256").update(value, "utf8").digest();

/** Constant-time comparison over SHA-256 digests, so neither the content nor the length leaks by timing. */
export function tokensEqual(given: string, expected: string): boolean {
  return timingSafeEqual(digest(given), digest(expected));
}

/** True when the URL query carries something that looks like a credential; the service refuses it. */
export function credentialInQuery(search: URLSearchParams): boolean {
  for (const key of search.keys()) {
    if (/token|auth|key|secret/i.test(key)) return true;
  }
  return false;
}

/**
 * A token bucket per key (the request's origin, or `local` for a client with no Origin). The keys
 * are the allowlisted origins plus one, so the map cannot grow without bound.
 */
export class RateLimiter {
  private readonly buckets = new Map<string, { tokens: number; at: number }>();
  private readonly capacity: number;
  private readonly perSecond: number;
  private readonly now: () => number;

  constructor(capacity: number, perSecond: number, now: () => number = Date.now) {
    this.capacity = capacity;
    this.perSecond = perSecond;
    this.now = now;
  }

  /** Take one token for `key`; false when the bucket is empty. */
  take(key: string): boolean {
    const t = this.now();
    const bucket = this.buckets.get(key) ?? { tokens: this.capacity, at: t };
    const refill = ((t - bucket.at) / 1000) * this.perSecond;
    bucket.tokens = Math.min(this.capacity, bucket.tokens + refill);
    bucket.at = t;
    const ok = bucket.tokens >= 1;
    if (ok) bucket.tokens -= 1;
    this.buckets.set(key, bucket);
    return ok;
  }
}
