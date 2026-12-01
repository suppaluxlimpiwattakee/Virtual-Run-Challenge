import { NextRequest, NextResponse } from 'next/server';
import { createAdminSession, hasAdminSession, verifyCredentials } from '@/lib/admin-session';

// Small in-process throttle. Serverless instances are short-lived so this is
// a speed bump rather than a guarantee, but it blunts naive guessing.
const attempts = new Map<string, { count: number; first: number }>();
const WINDOW_MS = 15 * 60_000;
const MAX_ATTEMPTS = 8;

function tooManyAttempts(ip: string): boolean {
  const now = Date.now();
  const rec = attempts.get(ip);
  if (!rec || now - rec.first > WINDOW_MS) {
    attempts.set(ip, { count: 1, first: now });
    return false;
  }
  rec.count++;
  return rec.count > MAX_ATTEMPTS;
}

export async function POST(req: NextRequest) {
  const ip =
    req.headers.get('x-forwarded-for')?.split(',')[0].trim() ??
    req.headers.get('x-real-ip') ??
    'unknown';

  if (tooManyAttempts(ip))
    return NextResponse.json(
      { error: 'Too many attempts. Please wait 15 minutes and try again.' },
      { status: 429 }
    );

  if (!process.env.ADMIN_USERNAME || !process.env.ADMIN_PASSWORD_HASH)
    return NextResponse.json({ error: 'Organizer login is not configured.' }, { status: 503 });

  const body = await req.json().catch(() => null);
  const username = typeof body?.username === 'string' ? body.username : '';
  const password = typeof body?.password === 'string' ? body.password : '';

  if (!verifyCredentials(username, password)) {
    console.warn(`[admin] failed organizer login for "${username.slice(0, 40)}" from ${ip}`);
    return NextResponse.json({ error: 'Incorrect username or password.' }, { status: 401 });
  }

  await createAdminSession(username);
  console.info(`[admin] organizer login succeeded from ${ip}`);
  return NextResponse.json({ ok: true });
}

/** Reports whether the caller currently holds a valid organizer session. */
export async function GET() {
  return NextResponse.json({ authenticated: await hasAdminSession() });
}
