import { mutationOptions, queryOptions } from '@tanstack/react-query';
import {
  createPublication,
  deletePublication,
  getPublications,
  updatePublication,
  uploadPdf,
  uploadPublicationCover
} from './service';
import type { PublicationPayload } from './types';

export const publicationQueries = {
  all: () => ['publications'] as const,
  list: () => queryOptions({ queryKey: publicationQueries.all(), queryFn: getPublications })
};

export const publicationMutations = {
  create: () =>
    mutationOptions({ mutationFn: (data: PublicationPayload) => createPublication(data) }),
  update: () =>
    mutationOptions({
      mutationFn: ({ id, values }: { id: string; values: PublicationPayload }) =>
        updatePublication(id, values)
    }),
  delete: () => mutationOptions({ mutationFn: (id: string) => deletePublication(id) }),
  uploadCover: () => mutationOptions({ mutationFn: (file: File) => uploadPublicationCover(file) }),
  uploadPdf: () =>
    mutationOptions({
      mutationFn: ({ file, onProgress }: { file: File; onProgress?: (share: number) => void }) =>
        uploadPdf(file, onProgress)
    })
};
