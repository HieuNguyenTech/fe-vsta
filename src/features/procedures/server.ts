// Server only: reads the procedure pages for the public website.
import { cache } from 'react';
import { backendFetch } from '@/features/auth/server/backend';
import type { ApiResponse } from '@/lib/api-client';
import { withFileType } from '@/lib/file-type-server';
import type { ProcedurePage } from './api/types';
import type { ProcedureKey } from './keys';

/** `null` while nothing has been written. Throws when the backend cannot answer. */
export const getPublicProcedure = cache(
  async (key: ProcedureKey): Promise<ProcedurePage | null> => {
    const response = await backendFetch(`/association/procedures/${key}`);
    if (response.status === 404) return null;
    if (!response.ok) throw new Error(`Cannot load the procedure ${key} (${response.status})`);
    const page = ((await response.json()) as ApiResponse<ProcedurePage>).data;
    if (!page.updatedAt) return null;
    const files = await Promise.all(
      page.files.map(async (file) => ({
        ...file,
        url: {
          ...file.url,
          vi: await withFileType(file.url.vi),
          en: await withFileType(file.url.en)
        }
      }))
    );
    return { ...page, files };
  }
);
