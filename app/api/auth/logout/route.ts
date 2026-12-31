import { NextResponse } from 'next/server';
import { ADMIN_COOKIE, SESSION_COOKIE } from '@/lib/session';

export async function POST() {
  const response = NextResponse.json({ success: true });

  // Clear the cookies
  response.cookies.delete(SESSION_COOKIE);
  response.cookies.delete(ADMIN_COOKIE);

  return response;
}
