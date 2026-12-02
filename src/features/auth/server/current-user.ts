// Server only.
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import { hasPermissions } from '../permissions';
import type { CurrentUser } from '../types';
import { backendFetch } from './backend';
import { ACCESS_COOKIE, PATH_HEADER, REFRESH_COOKIE } from './cookies';

/** The signed-in user, or null. Fetched once per request. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const accessToken = (await cookies()).get(ACCESS_COOKIE)?.value;
  if (!accessToken) return null;

  const forwardedFor = (await headers()).get('x-forwarded-for');
  const res = await backendFetch('/auth/me', { accessToken, forwardedFor });
  if (res.status === 401) return null;
  if (!res.ok) throw new Error(`Cannot load the current user (${res.status})`);

  const { data } = (await res.json()) as { data: CurrentUser };
  return data;
});

export async function requireUser() {
  const user = await getCurrentUser();
  if (user) return user;

  // The access token was rejected, or the proxy could not renew it: the session may still be
  // fine, so only a failed renewal leads to the login page.
  if (!(await cookies()).has(REFRESH_COOKIE)) redirect('/login');
  const path = (await headers()).get(PATH_HEADER) ?? '/dashboard';
  redirect(`/api/auth/renew?next=${encodeURIComponent(path)}`);
}

/** For pages: pass the result to `<PageContainer access={...}>`. */
export async function canAccess(...permissions: string[]) {
  return hasPermissions(await requireUser(), ...permissions);
}
