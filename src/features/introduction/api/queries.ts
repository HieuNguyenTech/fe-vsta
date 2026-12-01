import { mutationOptions, queryOptions } from '@tanstack/react-query';
import {
  createIntroductionCategory,
  deleteIntroductionCategory,
  getIntroduction,
  reorderIntroductionCategories,
  updateIntroductionCategory,
  uploadIntroductionCover
} from './service';
import type { IntroductionCategory, IntroductionCategoryPayload } from './types';

export const introductionQueries = {
  all: () => ['introduction'] as const,
  detail: () => queryOptions({ queryKey: introductionQueries.all(), queryFn: getIntroduction })
};

export const introductionMutations = {
  create: () =>
    mutationOptions({
      mutationFn: (data: IntroductionCategoryPayload) => createIntroductionCategory(data)
    }),
  update: () =>
    mutationOptions({
      mutationFn: ({ id, values }: { id: string; values: IntroductionCategoryPayload }) =>
        updateIntroductionCategory(id, values)
    }),
  delete: () => mutationOptions({ mutationFn: (id: string) => deleteIntroductionCategory(id) }),
  uploadCover: () => mutationOptions({ mutationFn: (file: File) => uploadIntroductionCover(file) }),
  reorder: () =>
    mutationOptions({
      mutationFn: (categories: IntroductionCategory[]) => reorderIntroductionCategories(categories)
    })
};
