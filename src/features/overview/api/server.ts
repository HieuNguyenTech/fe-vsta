// Server only: the figures of the dashboard.
import { cookies, headers } from 'next/headers';
import { cache } from 'react';
import { backendFetch } from '@/features/auth/server/backend';
import { ACCESS_COOKIE } from '@/features/auth/server/cookies';
import type { ApiResponse } from '@/lib/api-client';
import type { DashboardReport } from './types';

/** Fetched once per request, however many slots of the page ask. */
export const getDashboardReport = cache(async () => {
  const response = await backendFetch('/reports/dashboard', {
    accessToken: (await cookies()).get(ACCESS_COOKIE)?.value,
    forwardedFor: (await headers()).get('x-forwarded-for')
  });
  if (!response.ok) throw new Error(`Cannot load the dashboard (${response.status})`);
  return ((await response.json()) as ApiResponse<DashboardReport>).data;
});
