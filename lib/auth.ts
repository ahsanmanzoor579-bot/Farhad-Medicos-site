// Server-only guards. Every Server Action is a public POST endpoint, so each one calls these.
import { cookies } from 'next/headers';
import { ADMIN_COOKIE, SESSION_COOKIE, verifyToken } from './session';

export async function requireSession() {
  const jar = await cookies();
  if (!verifyToken(jar.get(SESSION_COOKIE)?.value, 'user')) throw new Error('Not signed in.');
}

export async function requireAdmin() {
  await requireSession();
  const jar = await cookies();
  if (!verifyToken(jar.get(ADMIN_COOKIE)?.value, 'admin')) throw new Error('Admin unlock required.');
}
