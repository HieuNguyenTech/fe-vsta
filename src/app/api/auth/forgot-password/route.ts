import { NextRequest, NextResponse } from 'next/server';
import { backendFetch, unavailableResponse } from '@/features/auth/server/backend';

export async function POST(request: NextRequest) {
  try {
    const res = await backendFetch('/auth/forgot-password', {
      method: 'POST',
      body: await request.text(),
      forwardedFor: request.headers.get('x-forwarded-for')
    });
    return NextResponse.json(await res.json(), { status: res.status });
  } catch {
    return unavailableResponse();
  }
}
