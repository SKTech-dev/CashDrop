import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE_NAME = "campus_pawn_admin_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 8; // 8 hours

export interface AdminSessionPayload {
  sub: string;
  role: "ADMIN";
  iat?: number;
  exp?: number;
}

const JWT_ISSUER = "campus-micropawn-thrift";
const JWT_AUDIENCE = "campus-micropawn-admin";

function getJwtSecretBytes(): Uint8Array {
  const secret = process.env.JWT_SECRET?.trim();
  if (!secret || secret.length < 16) {
    throw new Error(
      "JWT_SECRET must be set to a random string of at least 16 characters."
    );
  }
  return new TextEncoder().encode(secret);
}

export async function signAdminSession(email: string): Promise<string> {
  const secret = getJwtSecretBytes();
  return new SignJWT({ role: "ADMIN" })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setSubject(email.toLowerCase())
    .setIssuer(JWT_ISSUER)
    .setAudience(JWT_AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(secret);
}

export async function verifyAdminSession(
  token: string | undefined | null
): Promise<AdminSessionPayload | null> {
  if (!token) {
    return null;
  }
  try {
    const secret = getJwtSecretBytes();
    const { payload } = await jwtVerify(token, secret, {
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    });
    if (
      typeof payload.sub !== "string" ||
      payload.role !== "ADMIN" ||
      !payload.sub
    ) {
      return null;
    }
    return {
      sub: payload.sub,
      role: "ADMIN",
      iat: payload.iat,
      exp: payload.exp,
    };
  } catch {
    return null;
  }
}
