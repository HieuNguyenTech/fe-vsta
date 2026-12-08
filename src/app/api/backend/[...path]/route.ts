import { NextRequest, NextResponse } from 'next/server';
import { backendFetch, unavailableResponse } from '@/features/auth/server/backend';
import { ACCESS_COOKIE, REFRESH_COOKIE, tokenCookies } from '@/features/auth/server/cookies';
import { refreshSession } from '@/features/auth/server/refresh';

/** Only these backend resources are reachable from the browser. Add new modules here. */
const ALLOWED = new Set([
  'approvals',
  'users',
  'roles',
  'permissions',
  'contacts',
  'media',
  'association',
  'legal',
  'research',
  'blog',
  'members',
  'branches',
  'settings',
  'member-portal',
  'products',
  'product-categories',
  'events',
  'event-registrations',
  'publishing'
]);

async function forward(request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params;
  // Of `/auth`, only what users change about themselves. The rest hands out tokens.
  const isOwnAccount =
    path.length === 2 &&
    path[0] === 'auth' &&
    ((path[1] === 'me' && request.method === 'PATCH') ||
      (path[1] === 'password' && request.method === 'PUT'));
  if (
    (!ALLOWED.has(path[0]) && !isOwnAccount) ||
    path.some((segment) => segment === '.' || segment === '..')
  ) {
    return NextResponse.json({ statusCode: 404, message: 'Not found' }, { status: 404 });
  }

  // The contact form (`/contacts`) and the newsletter sign-up (`/contacts/newsletter`).
  const isPublicContactSubmission =
    path[0] === 'contacts' &&
    request.method === 'POST' &&
    (path.length === 1 || (path.length === 2 && path[1] === 'newsletter'));
  const isPublicBannerOrLogoList =
    path[0] === 'association' &&
    (path[1] === 'banners' ||
      path[1] === 'logos' ||
      path[1] === 'gallery' ||
      path[1] === 'videos' ||
      path[1] === 'publications') &&
    request.method === 'GET';
  const isPublicBranchList =
    path[0] === 'branches' && path[1] === 'public' && request.method === 'GET';
  const isPublicBranchDetail =
    path[0] === 'branches' && path[1] === 'public' && path.length === 3 && request.method === 'GET';
  const isPublic =
    isPublicContactSubmission ||
    isPublicBannerOrLogoList ||
    isPublicBranchList ||
    isPublicBranchDetail;
  const accessToken = request.cookies.get(ACCESS_COOKIE)?.value;
  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
  const forwardedFor = request.headers.get('x-forwarded-for');
  const target = `/${path.map(encodeURIComponent).join('/')}${request.nextUrl.search}`;
  // Read once: a retry sends the same body again.
  const body = request.method === 'GET' ? undefined : await request.text();

  async function send(token: string | undefined) {
    try {
      const res = await backendFetch(target, {
        method: request.method,
        body,
        accessToken: token,
        forwardedFor
      });
      return await relay(request, res);
    } catch {
      return unavailableResponse();
    }
  }

  const first = isPublic || accessToken ? await send(accessToken) : authRequired();
  if (first.status !== 401 || isPublic || !refreshToken) return first;

  // The access token is missing or was rejected: renew it and try once more. The backend
  // answers 401 before doing anything, so sending a write again is safe.
  const session = await refreshSession(refreshToken, forwardedFor);
  // Not a 401: the browser would sign out although the session may still be fine.
  if (session.status === 'unavailable') return unavailableResponse();
  if (session.status === 'expired') {
    first.cookies.delete(ACCESS_COOKIE);
    first.cookies.delete(REFRESH_COOKIE);
    return first;
  }

  const response = await send(session.tokens.accessToken);
  // The old refresh token is used up: the new ones must be saved even if the retry failed.
  tokenCookies(session.tokens).forEach((cookie) => response.cookies.set(cookie));
  return response;
}

function authRequired() {
  return NextResponse.json(
    { statusCode: 401, message: 'Authentication required' },
    { status: 401 }
  );
}

/** The backend response, with only the headers the browser needs. */
async function relay(request: NextRequest, res: Response) {
  const headers = new Headers({
    'content-type': res.headers.get('content-type') ?? 'application/json'
  });
  // File downloads: their name and caching rules.
  for (const name of ['content-disposition', 'cache-control']) {
    const value = res.headers.get(name);
    if (value) headers.set(name, value);
  }
  // `?inline=1` shows a PDF in the browser instead of saving it. PDFs only: other files
  // opened on this origin could run scripts with the session of the user.
  const disposition = headers.get('content-disposition');
  if (
    disposition &&
    request.nextUrl.searchParams.has('inline') &&
    headers.get('content-type')?.startsWith('application/pdf')
  ) {
    headers.set('content-disposition', disposition.replace(/^attachment/i, 'inline'));
    headers.set('x-content-type-options', 'nosniff');
  }
  // Read as bytes: decoding a file as text would corrupt it.
  return new NextResponse(await res.arrayBuffer(), {
    status: res.status,
    headers
  });
}

export { forward as GET, forward as POST, forward as PUT, forward as PATCH, forward as DELETE };
