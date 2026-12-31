import { NextResponse } from 'next/server';
import { SESSION_COOKIE, SESSION_TTL, checkCredentials, clearRateLimit, createToken, rateLimit } from '@/lib/session';

export async function POST(request: Request) {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'local';
  if (!rateLimit(`login:${ip}`)) {
    return NextResponse.json({ error: 'Too many attempts. Try again in 15 minutes.' }, { status: 429 });
  }

  const { ADMIN_USER, ADMIN_PASSWORD, SESSION_SECRET } = process.env;
  if (!ADMIN_USER || !ADMIN_PASSWORD || !SESSION_SECRET || SESSION_SECRET.length < 32) {
    console.error('Login disabled: set ADMIN_USER, ADMIN_PASSWORD and SESSION_SECRET (32+ characters).');
    return NextResponse.json({ error: 'Login is not configured on the server.' }, { status: 503 });
  }

  const body = await request.json().catch(() => null);
  if (!checkCredentials(body?.username, body?.password, ADMIN_USER, ADMIN_PASSWORD)) {
    return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
  }

  clearRateLimit(`login:${ip}`);
  const response = NextResponse.json({ success: true });
  response.cookies.set({
    name: SESSION_COOKIE,
    value: createToken('user', SESSION_TTL),
    httpOnly: true,
    path: '/',
    maxAge: SESSION_TTL,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
  });
  return response;
}
