import { mutationOptions, queryOptions } from '@tanstack/react-query';
import type { ContentPageKey } from '../pages';
import { getPageContent, savePageContent, uploadPageCover } from './service';
import type { PageContentPayload } from './types';

export const pageContentQueries = {
  all: () => ['page-content'] as const,
  detail: (key: ContentPageKey) =>
    queryOptions({
      queryKey: [...pageContentQueries.all(), key] as const,
      queryFn: () => getPageContent(key)
    })
};

export const pageContentMutations = {
  save: () =>
    mutationOptions({
      mutationFn: ({ key, values }: { key: ContentPageKey; values: PageContentPayload }) =>
        savePageContent(key, values)
    }),
  uploadCover: () => mutationOptions({ mutationFn: (file: File) => uploadPageCover(file) })
};
