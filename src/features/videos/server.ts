import { cache } from 'react';
import { backendFetch } from '@/features/auth/server/backend';
import type { ApiResponse } from '@/lib/api-client';
import type { Video } from './api/types';

export const getPublicVideos = cache(async (): Promise<Video[]> => {
  const response = await backendFetch('/association/videos');
  if (!response.ok) throw new Error(`Cannot load the videos (${response.status})`);
  return ((await response.json()) as ApiResponse<Video[]>).data;
});
