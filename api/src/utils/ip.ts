/**
 * IP Range Utilities (Campus Pass)
 */

import type { Bindings } from '../types';
import { address, campusAddressStatus } from './ipRanges.js';

/**
 * Get the client IP for authorization decisions (Campus Pass eligibility).
 *
 * Trusts ONLY `CF-Connecting-IP` (set by Cloudflare, which strips client
 * attempts to forge it). Returns null when absent, so callers fail closed.
 *
 * Local dev (no Cloudflare edge, no CF-Connecting-IP): set DEV_LOOPBACK_AUTH="true"
 * in .dev.vars to fall back to 127.0.0.1. Never set in production — doing so
 * re-introduces the CWE-290 fail-open this function exists to prevent.
 *
 * See issue #52: getClientIP()'s softer chain (X-Forwarded-For → 127.0.0.1)
 * is spoofable and must not gate authorization, only rate-limit accounting.
 */
export function getAuthIP(request: Request, env: Bindings): string | null {
  const cfIP = request.headers.get('CF-Connecting-IP');
  if (cfIP) return cfIP;
  if (env.DEV_LOOPBACK_AUTH === 'true') return '127.0.0.1';
  return null;
}

/**
 * Best-effort client IP for non-auth purposes (rate-limit bucketing, error
 * context). NOT for authorization — the X-Forwarded-For fallback is
 * client-spoofable. For auth decisions, use getAuthIP().
 *
 * In production behind Cloudflare, CF-Connecting-IP is always present, so the
 * softer fallbacks are never reached — but correct-by-construction means we
 * don't rely on that ambient property for access control.
 */
export function getClientIP(request: Request): string {
  return request.headers.get('CF-Connecting-IP')
    || request.headers.get('X-Forwarded-For')?.split(',')[0]?.trim()
    || '127.0.0.1';
}

/**
 * Check if request qualifies for Campus Pass (keyless on-campus access).
 *
 * Uses getAuthIP() — trusts only CF-Connecting-IP, fails closed when absent.
 * Never consults X-Forwarded-For for the authorization decision.
 */
export function isCampusPassEligible(request: Request, env: Bindings): boolean {
  if (!env.CAMPUS_IP_RANGES || !env.CAMPUS_POOL_KEY) return false;
  return campusNetworkStatus(request, env) === true;
}

/** Network membership independent of provider configuration; null means unknown. */
export function campusNetworkStatus(request: Request, env: Bindings): boolean | null {
  const ip = getAuthIP(request, env);
  if (!ip || !env.CAMPUS_IP_RANGES) return null;
  return campusAddressStatus(ip, env.CAMPUS_IP_RANGES);
}

/**
 * Bucket an IP address into a stable key for per-client rate limiting.
 *
 * IPv4: returned verbatim (one bucket per address).
 * IPv4-mapped IPv6 (`::ffff:a.b.c.d` or `::ffff:xxxx:xxxx`): bucketed as the
 * dotted IPv4 address, so a dual-stack client shares its IPv4 bucket.
 * IPv6: aggregated to /64 (the standard end-site allocation), so a single
 * device's randomized addresses within its /64 share one bucket. The bucket
 * key is the first four hextets, lowercase without leading zeros, joined
 * with ":" (e.g. "2607:f5f0:0:0").
 *
 * Returns the input unchanged for malformed IPs, and never throws. Parsing is
 * shared with campus membership (`address` in ipRanges.js). The contract is
 * pinned by property tests in scripts/test-ip.mjs (issue #181).
 */
export function bucketKey(ip: string): string {
  const parsed = address(ip);
  if (!parsed) return ip;
  if (parsed.bits === 32) return ip;
  const { value } = parsed;
  if (value >> 32n === 0xffffn) {
    return [24n, 16n, 8n, 0n].map(s => ((value >> s) & 0xffn).toString()).join('.');
  }
  return [112n, 96n, 80n, 64n].map(s => ((value >> s) & 0xffffn).toString(16)).join(':');
}
