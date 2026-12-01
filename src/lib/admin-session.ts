import crypto from 'node:crypto';
import { cookies } from 'next/headers';

/**
 * Shared-credential organizer login, as a fallback to the per-person Google
 * admin path.
 *
 * Trade-off worth remembering: a shared password cannot tell you WHO viewed a
 * participant's blood pressure. Prefer `npm run make-admin -- <nickname>` to
 * give each organizer their own Google-backed admin account, and treat this
 * login as a break-glass option. Rotate it after the symposium.
 *
 * The password is stored only as a scrypt hash. The session is an HMAC-signed,
 * httpOnly cookie, so nothing sensitive is readable by page scripts.
 */

export const ADMIN_COOKIE = 'vrc_organizer';
const SESSION_HOURS = 8;

function secret(): string | null {
  return process.env.ADMIN_SESSION_SECRET || null;
}

/** Timing-safe equality that tolerates differing lengths. */
function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ab.length !== bb.length) {
    // Still burn a comparison so failures take a similar amount of time.
    crypto.timingSafeEqual(ab, ab);
    return false;
  }
  return crypto.timingSafeEqual(ab, bb);
}

/** Verify a username/password pair against the configured credentials. */
export function verifyCredentials(username: string, password: string): boolean {
  const expectedUser = process.env.ADMIN_USERNAME;
  const stored = process.env.ADMIN_PASSWORD_HASH;
  if (!expectedUser || !stored || !secret()) return false;

  // ':' separators, not '$': Next.js expands $NAME inside .env values.
  const [scheme, salt, hash] = stored.split(':');
  if (scheme !== 'scrypt' || !salt || !hash) return false;

  // Compare both factors every time, so a wrong username and a wrong password
  // are indistinguishable from the outside.
  const userOk = safeEqual(username.trim().toLowerCase(), expectedUser.trim().toLowerCase());
  const candidate = crypto.scryptSync(password, salt, 64).toString('hex');
  const passOk = safeEqual(candidate, hash);
  return userOk && passOk;
}

function sign(payload: string): string {
  return crypto.createHmac('sha256', secret()!).update(payload).digest('hex');
}

/** Issue the organizer session cookie. */
export async function createAdminSession(username: string) {
  const expires = Date.now() + SESSION_HOURS * 3600_000;
  const payload = `${username}.${expires}`;
  const token = `${payload}.${sign(payload)}`;
  const jar = await cookies();
  jar.set(ADMIN_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_HOURS * 3600,
  });
}

export async function clearAdminSession() {
  const jar = await cookies();
  jar.delete(ADMIN_COOKIE);
}

/** True when the request carries a valid, unexpired organizer session. */
export async function hasAdminSession(): Promise<boolean> {
  if (!secret()) return false;
  const jar = await cookies();
  const token = jar.get(ADMIN_COOKIE)?.value;
  if (!token) return false;

  const parts = token.split('.');
  if (parts.length !== 3) return false;
  const [username, expires, mac] = parts;
  if (!safeEqual(mac, sign(`${username}.${expires}`))) return false;
  return Number(expires) > Date.now();
}
