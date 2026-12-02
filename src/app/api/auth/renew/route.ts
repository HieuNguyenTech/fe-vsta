import { NextRequest, NextResponse } from 'next/server';
import { unavailableResponse } from '@/features/auth/server/backend';
import { ACCESS_COOKIE, REFRESH_COOKIE, tokenCookies } from '@/features/auth/server/cookies';
import { refreshSession } from '@/features/auth/server/refresh';

/**
 * Renews the session for a page that could not load the user, then goes back to it: pages
 * cannot set cookies themselves.
 */
export async function GET(request: NextRequest) {
  const next = request.nextUrl.searchParams.get('next') ?? '';
  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
  if (!refreshToken) return redirectTo('/login');

  const session = await refreshSession(refreshToken, request.headers.get('x-forwarded-for'));
  // The cookies are kept: reloading tries again.
  if (session.status === 'unavailable') return unavailableResponse();

  if (session.status === 'expired') {
    const response = redirectTo('/login');
    response.cookies.delete(ACCESS_COOKIE);
    response.cookies.delete(REFRESH_COOKIE);
    return response;
  }

  // Only back to a page behind the login, never to another site.
  const response = redirectTo(/^\/(dashboard|portal)([/?]|$)/.test(next) ? next : '/dashboard');
  tokenCookies(session.tokens).forEach((cookie) => response.cookies.set(cookie));
  return response;
}

/** A relative address: behind a reverse proxy, `request.url` may name an internal host. */
function redirectTo(location: string) {
  return new NextResponse(null, { status: 303, headers: { location } });
}
