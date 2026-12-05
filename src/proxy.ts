import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import {
  ACCESS_COOKIE,
  PATH_HEADER,
  REFRESH_COOKIE,
  tokenCookies
} from '@/features/auth/server/cookies';
import { refreshSession } from '@/features/auth/server/refresh';
import { DEFAULT_LOCALE, isLocale, LOCALE_COOKIE, LOCALE_HEADER, type Locale } from '@/i18n/config';
import {
  FORGOT_PASSWORD_SLUG,
  localePath,
  LOGIN_SLUG,
  RESET_PASSWORD_SLUG,
  searchPath,
  SEARCH_SLUG
} from '@/i18n/routes';

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const [, first, second] = pathname.split('/');
  // Only this proxy sets these headers, never the client.
  request.headers.delete(LOCALE_HEADER);
  request.headers.delete(PATH_HEADER);

  // The URLs behind the login have no language: it is the one chosen there.
  const signedInArea = first === 'dashboard' || first === 'portal';
  if (signedInArea) {
    request.headers.set(LOCALE_HEADER, preferredLocale(request));
    request.headers.set(PATH_HEADER, `${pathname}${request.nextUrl.search}`);
  }

  if (signedInArea || first === 'api') {
    return withSession(request, () => nextOrLogin(request));
  }

  // A URL without a language is in the default one: `/gioi-thieu` -> `/vi/gioi-thieu`.
  if (!isLocale(first)) {
    if (pathname === '/login') {
      return redirectTo(request, localePath(preferredLocale(request), 'login'));
    }
    const path = pathname === '/' ? '' : pathname;
    return redirectTo(request, `${localePath(DEFAULT_LOCALE)}${path}`);
  }

  request.headers.set(LOCALE_HEADER, first);

  if (second === LOGIN_SLUG[first]) {
    return withSession(request, () => showPage(request, first, 'login'));
  }
  if (second === 'login') return redirectTo(request, localePath(first, 'login'));

  if (second === FORGOT_PASSWORD_SLUG[first]) return showPage(request, first, 'forgot-password');
  if (second === RESET_PASSWORD_SLUG[first]) return showPage(request, first, 'reset-password');

  if (second === SEARCH_SLUG[first]) return showPage(request, first, 'search');
  if (second === 'search') return redirectTo(request, searchPath(first));

  return NextResponse.next({ request: { headers: request.headers } });
}

/**
 * Renews an expired access token before pages and API calls run. Whether a token is actually
 * valid is checked by the backend: `app/api/backend` renews one that it rejects.
 */
async function withSession(request: NextRequest, respond: () => NextResponse) {
  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;

  if (!request.cookies.has(ACCESS_COOKIE) && refreshToken) {
    const result = await refreshSession(refreshToken, request.headers.get('x-forwarded-for'));

    if (result.status === 'ok') {
      const cookies = tokenCookies(result.tokens);
      // Updating the request lets this same render see the new token.
      cookies.forEach(({ name, value }) => request.cookies.set(name, value));
      const response = respond();
      cookies.forEach((cookie) => response.cookies.set(cookie));
      return response;
    }

    if (result.status === 'expired') {
      request.cookies.delete(REFRESH_COOKIE);
      const response = respond();
      response.cookies.delete(REFRESH_COOKIE);
      return response;
    }
  }

  return respond();
}

/** The language last chosen in the dashboard. */
function preferredLocale(request: NextRequest): Locale {
  const value = request.cookies.get(LOCALE_COOKIE)?.value;
  return isLocale(value) ? value : DEFAULT_LOCALE;
}

function redirectTo(request: NextRequest, pathname: string) {
  const url = request.nextUrl.clone();
  url.pathname = pathname;
  return NextResponse.redirect(url);
}

/** For a page with its own URL in each language, all of which render `app/[locale]/<folder>`. */
function showPage(
  request: NextRequest,
  locale: Locale,
  folder: 'login' | 'search' | 'forgot-password' | 'reset-password'
) {
  const url = request.nextUrl.clone();
  url.pathname = `/${locale}/${folder}`;
  const init = { request: { headers: request.headers } };

  return url.pathname === request.nextUrl.pathname
    ? NextResponse.next(init)
    : NextResponse.rewrite(url, init);
}

/** Sends visitors without any token away from the pages behind the login. */
function nextOrLogin(request: NextRequest) {
  const signedOut = !request.cookies.has(ACCESS_COOKIE) && !request.cookies.has(REFRESH_COOKIE);
  if (signedOut && /^\/(dashboard|portal)(\/|$)/.test(request.nextUrl.pathname)) {
    return NextResponse.redirect(
      new URL(localePath(preferredLocale(request), 'login'), request.url)
    );
  }
  return NextResponse.next({ request: { headers: request.headers } });
}

// Pages and the backend proxy. Files, Next internals, the Sentry tunnel and the other API routes
// are left out; `/api/auth/*` sets the cookies itself.
export const config = {
  matcher: ['/((?!_next|api|monitoring|.*\\..*).*)', '/api/backend/:path*']
};
