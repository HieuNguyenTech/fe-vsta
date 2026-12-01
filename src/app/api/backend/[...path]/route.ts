import { NextRequest, NextResponse } from 'next/server';
import { backendFetch, unavailableResponse } from '@/features/auth/server/backend';
import { ACCESS_COOKIE } from '@/features/auth/server/cookies';

/** Only these backend resources are reachable from the browser. Add new modules here. */
const ALLOWED = new Set([
  'users',
  'roles',
  'permissions',
  'contacts',
  'media',
  'association',
  'blog',
  'members',
  'settings',
  'member-portal',
  'varieties',
  'events',
  'event-categories'
]);

async function forward(request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params;
  if (!ALLOWED.has(path[0]) || path.some((segment) => segment === '.' || segment === '..')) {
    return NextResponse.json({ statusCode: 404, message: 'Not found' }, { status: 404 });
  }

  const isPublicContactSubmission =
    path[0] === 'contacts' && request.method === 'POST' && path.length === 1;
  const isPublicBannerList =
    path[0] === 'association' && path[1] === 'banners' && request.method === 'GET';
  const accessToken = request.cookies.get(ACCESS_COOKIE)?.value;
  if (!isPublicContactSubmission && !isPublicBannerList && !accessToken) {
    return NextResponse.json(
      { statusCode: 401, message: 'Authentication required' },
      { status: 401 }
    );
  }

  const target = `/${path.map(encodeURIComponent).join('/')}${request.nextUrl.search}`;
  try {
    const res = await backendFetch(target, {
      method: request.method,
      body: request.method === 'GET' ? undefined : await request.text(),
      accessToken,
      forwardedFor: request.headers.get('x-forwarded-for')
    });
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
    return new NextResponse(await res.arrayBuffer(), { status: res.status, headers });
  } catch {
    return unavailableResponse();
  }
}

export { forward as GET, forward as POST, forward as PUT, forward as PATCH, forward as DELETE };
