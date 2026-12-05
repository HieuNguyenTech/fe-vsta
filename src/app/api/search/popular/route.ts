import { NextResponse, type NextRequest } from 'next/server';
import { backendFetch, unavailableResponse } from '@/features/auth/server/backend';

/** The searches the backend offers as popular, and the report of a new one. */
async function forward(request: NextRequest, path: string, body?: string) {
  try {
    const response = await backendFetch(path, {
      method: body ? 'POST' : 'GET',
      body,
      // So the backend can rate limit per visitor, not per web server.
      forwardedFor: request.headers.get('x-forwarded-for')
    });
    if (response.status === 204) return new NextResponse(null, { status: 204 });
    return NextResponse.json(await response.json(), { status: response.status });
  } catch (error) {
    console.error(error);
    return unavailableResponse();
  }
}

export function GET(request: NextRequest) {
  return forward(request, '/search/popular');
}

export async function POST(request: NextRequest) {
  return forward(request, '/search/terms', (await request.text()).slice(0, 500));
}
