"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  checkLoginRateLimit,
  clearLoginRateLimit,
  clearSessionCookie,
  recordFailedLoginAttempt,
  setSessionCookie,
  verifyAdminCredentials,
} from "@/lib/auth";
import { signAdminSession } from "@/lib/session";
import { loginSchema } from "@/lib/validation";

export interface AuthActionResult {
  ok: boolean;
  error?: string;
}

async function getClientIp(): Promise<string> {
  const headerStore = await headers();
  const forwarded = headerStore.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return headerStore.get("x-real-ip")?.trim() || "local";
}

export async function loginAction(input: {
  email: string;
  password: string;
}): Promise<AuthActionResult> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid login credentials.",
    };
  }

  const clientIp = await getClientIp();
  const rateCheck = checkLoginRateLimit(clientIp);
  if (!rateCheck.allowed) {
    return {
      ok: false,
      error: `Too many login attempts. Try again in ${Math.ceil(
        rateCheck.retryAfterSeconds / 60
      )} minute(s).`,
    };
  }

  try {
    const valid = await verifyAdminCredentials(
      parsed.data.email,
      parsed.data.password
    );
    if (!valid) {
      recordFailedLoginAttempt(clientIp);
      return {
        ok: false,
        error: "Invalid admin email or password.",
      };
    }

    clearLoginRateLimit(clientIp);
    const token = await signAdminSession(parsed.data.email);
    await setSessionCookie(token);
    return { ok: true };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Authentication service error.";
    return { ok: false, error: message };
  }
}

export async function logoutAction(): Promise<void> {
  await clearSessionCookie();
  redirect("/login");
}
