import { keepPreviousData, mutationOptions, queryOptions } from '@tanstack/react-query';
import type { ListParams } from '@/lib/api-client';
import {
  createLegalDocument,
  deleteLegalDocument,
  getLegalDocuments,
  getLegalDocumentPage,
  updateLegalDocument,
  uploadLegalFile
} from './service';
import type { LegalDocumentPayload } from './types';

export const legalDocumentQueries = {
  all: () => ['legal-documents'] as const,
  page: (params: ListParams) =>
    queryOptions({
      queryKey: [...legalDocumentQueries.all(), 'page', params] as const,
      queryFn: () => getLegalDocumentPage(params),
      placeholderData: keepPreviousData
    }),
  list: () =>
    queryOptions({
      queryKey: legalDocumentQueries.all(),
      queryFn: getLegalDocuments
    })
};

export const legalDocumentMutations = {
  create: () =>
    mutationOptions({
      mutationFn: (data: LegalDocumentPayload) => createLegalDocument(data)
    }),
  update: () =>
    mutationOptions({
      mutationFn: ({ id, values }: { id: string; values: LegalDocumentPayload }) =>
        updateLegalDocument(id, values)
    }),
  delete: () => mutationOptions({ mutationFn: (id: string) => deleteLegalDocument(id) }),
  uploadFile: () =>
    mutationOptions({
      mutationFn: ({ file, onProgress }: { file: File; onProgress?: (share: number) => void }) =>
        uploadLegalFile(file, onProgress)
    })
};
