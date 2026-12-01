// Server only: reads the content of the fixed pages for the public website.
import { cache } from 'react';
import { backendFetch } from '@/features/auth/server/backend';
import type { ApiResponse } from '@/lib/api-client';
import type { PageContent } from './api/types';
import type { ContentPageKey } from './pages';

/**
 * `null` while nothing has been written. Throws when the backend cannot answer. Fetched once
 * per request.
 */
export const getPublicPageContent = cache(
  async (key: ContentPageKey): Promise<PageContent | null> => {
    const response = await backendFetch(`/association/pages/${key}`);
    if (response.status === 404) return null;
    if (!response.ok) throw new Error(`Cannot load the page ${key} (${response.status})`);
    const page = ((await response.json()) as ApiResponse<PageContent>).data;
    return page.updatedAt ? page : null;
  }
);
