import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { SESSION_COOKIE, verifyToken } from '@/lib/session';

export function proxy(request: NextRequest) {
  const signedIn = verifyToken(request.cookies.get(SESSION_COOKIE)?.value, 'user');
  const isLoginPage = request.nextUrl.pathname === '/login';

  // If user has no valid session and is NOT on login page, redirect to login
  if (!signedIn && !isLoginPage) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  // If user is signed in and IS on login page, redirect to dashboard
  if (signedIn && isLoginPage) {
    return NextResponse.redirect(new URL('/', request.url));
  }

  return NextResponse.next();
}

// See "Matching Paths" below to learn more
export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico, icon.svg, sitemap.xml, robots.txt (metadata files)
     */
    '/((?!api|_next/static|_next/image|favicon.ico|icon.svg|sitemap.xml|robots.txt).*)',
  ],
};
