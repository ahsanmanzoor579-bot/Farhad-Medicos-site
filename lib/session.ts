// Signed, expiring session tokens and a login rate limit. No Next.js imports, so it is testable with plain node.
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

export type Role = 'user' | 'admin';

export const SESSION_COOKIE = 'auth_token';
export const ADMIN_COOKIE = 'admin_token';
export const SESSION_TTL = 60 * 60 * 12; // one long shift
export const ADMIN_TTL = 60 * 15;

function secret(): string | null {
  const value = process.env.SESSION_SECRET;
  return value && value.length >= 32 ? value : null;
}

const sign = (data: string, key: string) => createHmac('sha256', key).update(data).digest('base64url');

/** Constant-time string comparison; hashing first hides the length. */
export function safeEqual(a: string, b: string): boolean {
  const hash = (s: string) => createHash('sha256').update(s).digest();
  return timingSafeEqual(hash(a), hash(b));
}

export function createToken(role: Role, ttlSeconds: number, now = Date.now()): string {
  const key = secret();
  if (!key) throw new Error('SESSION_SECRET must be set to at least 32 characters.');
  const payload = `${role}.${now + ttlSeconds * 1000}`;
  return `${payload}.${sign(payload, key)}`;
}

export function verifyToken(token: string | undefined, role: Role, now = Date.now()): boolean {
  const key = secret();
  if (!key || !token) return false;
  const [tokenRole, expires, mac, ...rest] = token.split('.');
  if (rest.length || !mac || tokenRole !== role || !(Number(expires) > now)) return false;
  return safeEqual(mac, sign(`${tokenRole}.${expires}`, key));
}

// shortcut: counters live in one process, so each serverless instance counts separately; move to a shared store if abused.
const attempts = new Map<string, { count: number; resetAt: number }>();

export function rateLimit(key: string, max = 5, windowMs = 15 * 60 * 1000, now = Date.now()): boolean {
  if (attempts.size > 10_000) attempts.clear();
  const entry = attempts.get(key);
  if (!entry || entry.resetAt <= now) {
    attempts.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  entry.count += 1;
  return entry.count <= max;
}

export const clearRateLimit = (key: string) => { attempts.delete(key); };

/** Checks credentials against a pair of environment variables. Fails closed when either is unset. */
export function checkCredentials(
  username: unknown,
  password: unknown,
  expectedUser: string | undefined,
  expectedPassword: string | undefined,
): boolean {
  if (!expectedUser || !expectedPassword || typeof username !== 'string' || typeof password !== 'string') return false;
  const userOk = safeEqual(username, expectedUser);
  const passwordOk = safeEqual(password, expectedPassword);
  return userOk && passwordOk;
}
