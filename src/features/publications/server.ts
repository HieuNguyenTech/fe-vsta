import { cache } from 'react';
import { backendFetch } from '@/features/auth/server/backend';
import type { ApiResponse } from '@/lib/api-client';
import { withFileType } from '@/lib/file-type-server';
import type { Publication } from './api/types';

const withFileTypes = async (item: Publication): Promise<Publication> => ({
  ...item,
  pdfUrl: await withFileType(item.pdfUrl)
});

export const getPublicPublications = cache(async (): Promise<Publication[]> => {
  const response = await backendFetch('/association/publications');
  if (!response.ok) throw new Error(`Cannot load the publications (${response.status})`);
  const { data } = (await response.json()) as ApiResponse<Publication[]>;
  return Promise.all(data.map(withFileTypes));
});

export const getPublicPublication = cache(async (slug: string) => {
  if (!/^[a-z0-9-]{1,100}$/.test(slug)) return null;
  const response = await backendFetch(`/association/publications/slug/${slug}`);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Cannot load the publication (${response.status})`);
  return withFileTypes(((await response.json()) as ApiResponse<Publication>).data);
});
