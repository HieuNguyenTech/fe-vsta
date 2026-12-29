// Server only: the members and their varieties, for the public website.
import { cache } from 'react';
import { backendFetch } from '@/features/auth/server/backend';
import type { Variety } from '@/features/varieties/api/types';
import type { ApiResponse, PaginatedResponse } from '@/lib/api-client';
import type { DirectoryMember, PublicProfile } from './api/types';

/** How many members a page of the directory can list; the first is the default. */
export const DIRECTORY_PAGE_SIZES = [12, 24, 48] as const;

async function fetchDirectory(path: string): Promise<Response> {
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    try {
      const response = await backendFetch(path);
      if (response.status < 500 || attempt === 2) return response;
    } catch (error) {
      if (attempt === 2) throw error;
    }
  }
  throw new Error('Cannot load the member directory');
}

/** Throws when the backend cannot answer: that is an error, not an empty directory. */
export async function getMemberDirectory(
  page: number,
  search?: string,
  limit = 12,
  branch?: string
) {
  const query = new URLSearchParams({
    page: String(page),
    limit: String(limit)
  });
  if (search) query.set('search', search);
  if (branch) query.set('branch', branch);
  const response = await fetchDirectory(`/members/directory?${query}`);
  if (!response.ok) throw new Error(`Cannot load the member directory (${response.status})`);
  return (await response.json()) as PaginatedResponse<DirectoryMember>;
}

/** Null when there is no such member. Fetched once per request. */
export const getPublicProfile = cache(async (id: string): Promise<PublicProfile | null> => {
  // Public profiles support both legacy Mongo IDs and SEO-friendly slugs.
  if (!/^[a-z\d]+(?:-[a-z\d]+)*$/i.test(id)) return null;
  const response = await backendFetch(`/members/directory/${id}`);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Cannot load the member (${response.status})`);
  return ((await response.json()) as ApiResponse<PublicProfile>).data;
});

export async function getMemberVarieties(id: string) {
  const response = await backendFetch(`/products?memberId=${id}&limit=100`);
  if (!response.ok) throw new Error(`Cannot load the varieties (${response.status})`);
  return ((await response.json()) as ApiResponse<Variety[]>).data;
}
