import { cache } from 'react';
import { backendFetch } from '@/features/auth/server/backend';
import type { ApiResponse } from '@/lib/api-client';
import type { Publication } from './api/types';

export const getPublicPublications = cache(async (): Promise<Publication[]> => {
  const response = await backendFetch('/association/publications');
  if (!response.ok) throw new Error(`Cannot load the publications (${response.status})`);
  return ((await response.json()) as ApiResponse<Publication[]>).data;
});

export const getPublicPublication = cache(async (slug: string) => {
  if (!/^[a-z0-9-]{1,100}$/.test(slug)) return null;
  const response = await backendFetch(`/association/publications/slug/${slug}`);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Cannot load the publication (${response.status})`);
  return ((await response.json()) as ApiResponse<Publication>).data;
});
