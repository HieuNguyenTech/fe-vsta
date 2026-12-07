import {
  apiClient,
  fetchAllPages,
  listQuery,
  type ListParams,
  type PaginatedResponse
} from '@/lib/api-client';
import type { ResearchProject, ResearchProjectPayload, ResearchReviewPayload } from './types';

export {
  MAX_LARGE_FILE_SIZE as MAX_RESEARCH_FILE_SIZE,
  uploadLargeFile as uploadResearchFile
} from '@/lib/upload-large-file';

const PROJECTS = '/research/projects/manage';

/** Every project, page after page: the backend pages this list. */
export function getResearchProjects() {
  return fetchAllPages<ResearchProject>(PROJECTS);
}

export function getResearchProjectPage(params: ListParams) {
  return apiClient<PaginatedResponse<ResearchProject>>(`${PROJECTS}${listQuery(params)}`);
}

export async function createResearchProject(payload: ResearchProjectPayload) {
  return apiClient(PROJECTS, { method: 'POST', body: JSON.stringify(payload) });
}

export async function updateResearchProject(id: string, payload: Partial<ResearchProjectPayload>) {
  return apiClient(`${PROJECTS}/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload)
  });
}

export async function reviewResearchProject(id: string, payload: ResearchReviewPayload) {
  return apiClient(`${PROJECTS}/${id}/review`, {
    method: 'PATCH',
    body: JSON.stringify(payload)
  });
}

export async function deleteResearchProject(id: string) {
  return apiClient(`${PROJECTS}/${id}`, { method: 'DELETE' });
}
