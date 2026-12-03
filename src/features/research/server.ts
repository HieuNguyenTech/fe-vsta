import { cache } from 'react';
import { backendFetch } from '@/features/auth/server/backend';
import type { ApiResponse } from '@/lib/api-client';
import type { ResearchProject } from './api/types';

/** Only the projects an admin approved and the editor published. */
export const getPublicResearchProjects = cache(async (): Promise<ResearchProject[]> => {
  const response = await backendFetch('/research/projects');
  if (!response.ok) throw new Error(`Cannot load the research projects (${response.status})`);
  return ((await response.json()) as ApiResponse<ResearchProject[]>).data;
});

export const getPublicResearchProject = cache(async (slug: string) => {
  if (!/^[a-z0-9-]{1,100}$/.test(slug)) return null;
  const response = await backendFetch(`/research/projects/slug/${slug}`);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Cannot load the research project (${response.status})`);
  return ((await response.json()) as ApiResponse<ResearchProject>).data;
});
