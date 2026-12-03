// Server only: reads the council page for the public website.
import { cache } from 'react';
import { backendFetch } from '@/features/auth/server/backend';
import type { ApiResponse } from '@/lib/api-client';
import type { CouncilPage } from './api/types';

/** `null` while nothing has been written. Throws when the backend cannot answer. */
export const getPublicCouncil = cache(async (): Promise<CouncilPage | null> => {
  const response = await backendFetch('/association/council');
  if (!response.ok) throw new Error(`Cannot load the council page (${response.status})`);
  const page = ((await response.json()) as ApiResponse<CouncilPage>).data;
  return page.updatedAt ? page : null;
});
