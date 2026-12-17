import { cache } from 'react';
import { backendFetch } from '@/features/auth/server/backend';
import type { ApiResponse } from '@/lib/api-client';
import { withFileType } from '@/lib/file-type-server';
import type { ResearchProject } from './api/types';

const withFileTypes = async (item: ResearchProject): Promise<ResearchProject> => ({
  ...item,
  pdfUrl: await withFileType(item.pdfUrl)
});

/** Only the projects an admin approved and the editor published. */
export const getPublicResearchProjects = cache(async (): Promise<ResearchProject[]> => {
  const response = await backendFetch('/research/projects');
  if (!response.ok) throw new Error(`Cannot load the research projects (${response.status})`);
  const { data } = (await response.json()) as ApiResponse<ResearchProject[]>;
  return Promise.all(data.map(withFileTypes));
});

export const getPublicResearchProject = cache(async (slug: string) => {
  if (!/^[a-z0-9-]{1,100}$/.test(slug)) return null;
  const response = await backendFetch(`/research/projects/slug/${slug}`);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Cannot load the research project (${response.status})`);
  return withFileTypes(((await response.json()) as ApiResponse<ResearchProject>).data);
});
