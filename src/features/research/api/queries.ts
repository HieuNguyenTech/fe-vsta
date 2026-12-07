import { keepPreviousData, mutationOptions, queryOptions } from '@tanstack/react-query';
import type { ListParams } from '@/lib/api-client';
import {
  createResearchProject,
  deleteResearchProject,
  getResearchProjects,
  getResearchProjectPage,
  reviewResearchProject,
  updateResearchProject,
  uploadResearchFile
} from './service';
import type { ResearchProjectPayload, ResearchReviewPayload } from './types';

export const researchQueries = {
  all: () => ['research-projects'] as const,
  page: (params: ListParams) =>
    queryOptions({
      queryKey: [...researchQueries.all(), 'page', params] as const,
      queryFn: () => getResearchProjectPage(params),
      placeholderData: keepPreviousData
    }),
  list: () =>
    queryOptions({
      queryKey: researchQueries.all(),
      queryFn: getResearchProjects
    })
};

export const researchMutations = {
  create: () =>
    mutationOptions({
      mutationFn: (data: ResearchProjectPayload) => createResearchProject(data)
    }),
  update: () =>
    mutationOptions({
      mutationFn: ({ id, values }: { id: string; values: Partial<ResearchProjectPayload> }) =>
        updateResearchProject(id, values)
    }),
  review: () =>
    mutationOptions({
      mutationFn: ({ id, values }: { id: string; values: ResearchReviewPayload }) =>
        reviewResearchProject(id, values)
    }),
  delete: () => mutationOptions({ mutationFn: (id: string) => deleteResearchProject(id) }),
  uploadFile: () =>
    mutationOptions({
      mutationFn: ({ file, onProgress }: { file: File; onProgress?: (share: number) => void }) =>
        uploadResearchFile(file, onProgress)
    })
};
