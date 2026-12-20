import crypto from 'crypto';
import type { AdminRole } from '../types.ts';

// Stable session signing key: prefer process.env, fall back to CSPRNG in memory (never hardcoded).
const SESSION_SECRET =
  process.env.ADMIN_SESSION_SECRET && process.env.ADMIN_SESSION_SECRET.trim().length >= 16
    ? process.env.ADMIN_SESSION_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

const DEFAULT_TOKEN_TTL_SECONDS = 60 * 60 * 12; // 12 hours

export interface SessionTokenPayload {
  sub: string;
  email: string;
  role: AdminRole;
  tv: number; // token_version for instant revocation
  iat: number;
  exp: number;
}

export function normalizeEmail(email: string): string {
  return String(email || '').trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizeEmail(email));
}

export function validatePasswordStrength(password: string): string | null {
  if (typeof password !== 'string') {
    return 'Password is required.';
  }
  const trimmed = password.trim();
  if (trimmed.length < 10) {
    return 'Password must be at least 10 characters long.';
  }
  if (!/[a-zA-Z]/.test(trimmed) || !/[0-9]/.test(trimmed)) {
    return 'Password must include both letters and numbers.';
  }
  return null;
}

/**
 * Hash a password using Node.js scrypt with a unique random per-user salt.
 */
export function hashPassword(password: string): { hash: string; salt: string } {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 });
  return {
    hash: derived.toString('hex'),
    salt,
  };
}

/**
 * Verify a plain password against a stored salt + scrypt hex hash in constant time.
 */
export function verifyPassword(password: string, storedHash: string, storedSalt: string): boolean {
  if (!password || !storedHash || !storedSalt) return false;
  try {
    const derived = crypto.scryptSync(password, storedSalt, 64, { N: 16384, r: 8, p: 1 });
    const storedBuf = Buffer.from(storedHash, 'hex');
    if (derived.length !== storedBuf.length) return false;
    return crypto.timingSafeEqual(derived, storedBuf);
  } catch {
    return false;
  }
}

/**
 * Timing-safe string comparison for passcodes/secrets.
 */
export function safeEqualStrings(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf-8');
  const bufB = Buffer.from(b, 'utf-8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function base64UrlEncode(input: Buffer | string): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function base64UrlDecode(input: string): string {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  const pad = normalized.length % 4;
  const padded = pad ? normalized + '='.repeat(4 - pad) : normalized;
  return Buffer.from(padded, 'base64').toString('utf-8');
}

export function signSessionToken(params: {
  id: string;
  email: string;
  role: AdminRole;
  tokenVersion: number;
  ttlSeconds?: number;
}): string {
  const now = Math.floor(Date.now() / 1000);
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = base64UrlEncode(
    JSON.stringify({
      sub: params.id,
      email: normalizeEmail(params.email),
      role: params.role,
      tv: params.tokenVersion,
      iat: now,
      exp: now + (params.ttlSeconds || DEFAULT_TOKEN_TTL_SECONDS),
    } satisfies SessionTokenPayload)
  );
  const data = `${header}.${payload}`;
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(data).digest();
  return `${data}.${base64UrlEncode(sig)}`;
}

export function verifySessionToken(token: string): SessionTokenPayload | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  const [header, payload, signature] = parts;
  if (!header || !payload || !signature) return null;

  const data = `${header}.${payload}`;
  const expectedSig = base64UrlEncode(
    crypto.createHmac('sha256', SESSION_SECRET).update(data).digest()
  );

  if (!safeEqualStrings(signature, expectedSig)) {
    return null;
  }

  try {
    const decoded = JSON.parse(base64UrlDecode(payload)) as SessionTokenPayload;
    const now = Math.floor(Date.now() / 1000);
    if (
      !decoded.sub ||
      !decoded.email ||
      (decoded.role !== 'owner' && decoded.role !== 'editor') ||
      typeof decoded.tv !== 'number' ||
      typeof decoded.exp !== 'number' ||
      decoded.exp <= now
    ) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

/**
 * Parse comma-separated ADMIN_ALLOWED_EMAILS environment variable.
 */
export function getEnvAllowedEmails(): string[] {
  const raw = process.env.ADMIN_ALLOWED_EMAILS || '';
  if (!raw.trim()) return [];
  return Array.from(
    new Set(
      raw
        .split(',')
        .map((e) => normalizeEmail(e))
        .filter((e) => isValidEmail(e))
    )
  );
}

export function isEmailInEnvAllowlist(email: string): boolean {
  const normalized = normalizeEmail(email);
  return getEnvAllowedEmails().includes(normalized);
}

export function getBootstrapPasscode(): string {
  return (process.env.ADMIN_BOOTSTRAP_PASSCODE || '').trim();
}

export function isBootstrapPasscodeConfigured(): boolean {
  return getBootstrapPasscode().length > 0;
}

/**
 * Lightweight in-memory rate limiter for auth routes (login / setup).
 */
interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const authAttempts = new Map<string, RateLimitEntry>();
const MAX_ATTEMPTS = 8;
const WINDOW_MS = 10 * 60 * 1000; // 10 minutes

export function checkRateLimit(key: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const entry = authAttempts.get(key);
  if (!entry || entry.resetAt <= now) {
    return { allowed: true, retryAfterSec: 0 };
  }
  if (entry.count >= MAX_ATTEMPTS) {
    return { allowed: false, retryAfterSec: Math.ceil((entry.resetAt - now) / 1000) };
  }
  return { allowed: true, retryAfterSec: 0 };
}

export function recordFailedAttempt(key: string): void {
  const now = Date.now();
  const entry = authAttempts.get(key);
  if (!entry || entry.resetAt <= now) {
    authAttempts.set(key, { count: 1, resetAt: now + WINDOW_MS });
  } else {
    entry.count += 1;
    authAttempts.set(key, entry);
  }
}

export function clearFailedAttempts(key: string): void {
  authAttempts.delete(key);
}
