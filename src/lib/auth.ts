import "server-only";

import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import {
  SESSION_COOKIE_NAME,
  SESSION_TTL_SECONDS,
  verifyAdminSession,
  type AdminSessionPayload,
} from "./session";

// Precomputed valid bcrypt hash used to keep verification constant-time when email mismatches.
const DUMMY_BCRYPT_HASH =
  "$2b$12$C6UzMDM.H6dfI/f/IKcEeO9p1x0z8W8dG1Q1Y2L3wH5z5V6K7J8L.";

const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const RATE_LIMIT_MAX_ATTEMPTS = 5;

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const loginAttempts = new Map<string, RateLimitEntry>();

function pruneExpiredEntries(now: number): void {
  if (loginAttempts.size < 200) {
    return;
  }
  for (const [key, entry] of loginAttempts.entries()) {
    if (entry.resetAt <= now) {
      loginAttempts.delete(key);
    }
  }
}

export function checkLoginRateLimit(clientKey: string): {
  allowed: boolean;
  retryAfterSeconds: number;
} {
  const now = Date.now();
  pruneExpiredEntries(now);
  const existing = loginAttempts.get(clientKey);
  if (!existing || existing.resetAt <= now) {
    return { allowed: true, retryAfterSeconds: 0 };
  }
  if (existing.count >= RATE_LIMIT_MAX_ATTEMPTS) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }
  return { allowed: true, retryAfterSeconds: 0 };
}

export function recordFailedLoginAttempt(clientKey: string): void {
  const now = Date.now();
  const existing = loginAttempts.get(clientKey);
  if (!existing || existing.resetAt <= now) {
    loginAttempts.set(clientKey, {
      count: 1,
      resetAt: now + RATE_LIMIT_WINDOW_MS,
    });
    return;
  }
  existing.count += 1;
}

export function clearLoginRateLimit(clientKey: string): void {
  loginAttempts.delete(clientKey);
}

export async function verifyAdminCredentials(
  email: string,
  password: string
): Promise<boolean> {
  const configuredEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const configuredHash = process.env.ADMIN_PASSWORD_HASH?.trim();

  if (!configuredEmail || !configuredHash) {
    throw new Error(
      "ADMIN_EMAIL and ADMIN_PASSWORD_HASH must be configured in environment variables."
    );
  }

  if (!configuredHash.startsWith("$2") || configuredHash.length < 50) {
    throw new Error(
      'ADMIN_PASSWORD_HASH appears invalid or truncated by .env variable expansion. In local .env files, escape each $ as \\$ (e.g. ADMIN_PASSWORD_HASH="\\$2b\\$12\\$...").'
    );
  }

  const normalizedInputEmail = email.trim().toLowerCase();
  const emailMatches = normalizedInputEmail === configuredEmail;

  const passwordMatches = await bcrypt.compare(
    password,
    emailMatches ? configuredHash : DUMMY_BCRYPT_HASH
  );

  return emailMatches && passwordMatches;
}

export async function setSessionCookie(token: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: 0,
  });
}

export async function getAdminSession(): Promise<AdminSessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return verifyAdminSession(token);
}

export async function requireAdminSession(): Promise<AdminSessionPayload> {
  const session = await getAdminSession();
  if (!session) {
    throw new Error("UNAUTHORIZED: Admin authentication required.");
  }
  return session;
}
