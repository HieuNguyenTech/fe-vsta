import { mutationOptions, queryOptions } from '@tanstack/react-query';
import {
  createLegalDocument,
  deleteLegalDocument,
  getLegalDocuments,
  updateLegalDocument,
  uploadLegalFile
} from './service';
import type { LegalDocumentPayload } from './types';

export const legalDocumentQueries = {
  all: () => ['legal-documents'] as const,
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
