// Server only: the members and their varieties, for the public website.
import { cache } from 'react';
import { backendFetch } from '@/features/auth/server/backend';
import type { Variety } from '@/features/varieties/api/types';
import type { ApiResponse, PaginatedResponse } from '@/lib/api-client';
import type { DirectoryMember, PublicProfile } from './api/types';

/** Throws when the backend cannot answer: that is an error, not an empty directory. */
export async function getMemberDirectory(page: number) {
  const response = await backendFetch(`/members/directory?page=${page}&limit=20`);
  if (!response.ok) throw new Error(`Cannot load the member directory (${response.status})`);
  return (await response.json()) as PaginatedResponse<DirectoryMember>;
}

/** Null when there is no such member. Fetched once per request. */
export const getPublicProfile = cache(async (id: string): Promise<PublicProfile | null> => {
  // Anything else is not an id, and the backend would refuse it.
  if (!/^[a-f\d]{24}$/i.test(id)) return null;
  const response = await backendFetch(`/members/directory/${id}`);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Cannot load the member (${response.status})`);
  return ((await response.json()) as ApiResponse<PublicProfile>).data;
});

export async function getMemberVarieties(id: string) {
  const response = await backendFetch(`/varieties?memberId=${id}`);
  if (!response.ok) throw new Error(`Cannot load the varieties (${response.status})`);
  return ((await response.json()) as ApiResponse<Variety[]>).data;
}
