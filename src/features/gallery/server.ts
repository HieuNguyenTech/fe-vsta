import { cache } from 'react';
import { backendFetch } from '@/features/auth/server/backend';
import type { ApiResponse } from '@/lib/api-client';
import type { GalleryImage } from './api/types';

export const getPublicGallery = cache(async (): Promise<GalleryImage[]> => {
  const response = await backendFetch('/association/gallery');
  if (!response.ok) throw new Error(`Cannot load the photo gallery (${response.status})`);
  return ((await response.json()) as ApiResponse<GalleryImage[]>).data;
});
