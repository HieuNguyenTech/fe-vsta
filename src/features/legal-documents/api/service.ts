import {
  apiClient,
  listQuery,
  type ApiResponse,
  type ListParams,
  type PaginatedResponse
} from '@/lib/api-client';
import type { LegalDocument, LegalDocumentPayload } from './types';

export {
  MAX_LARGE_FILE_SIZE as MAX_LEGAL_FILE_SIZE,
  uploadLargeFile as uploadLegalFile
} from '@/lib/upload-large-file';

const DOCUMENTS = '/legal/documents';

export async function getLegalDocuments() {
  return (await apiClient<ApiResponse<LegalDocument[]>>(DOCUMENTS)).data;
}

export async function createLegalDocument(payload: LegalDocumentPayload) {
  return apiClient(DOCUMENTS, {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export async function updateLegalDocument(id: string, payload: LegalDocumentPayload) {
  return apiClient(`${DOCUMENTS}/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload)
  });
}

export async function deleteLegalDocument(id: string) {
  return apiClient(`${DOCUMENTS}/${id}`, { method: 'DELETE' });
}

export function getLegalDocumentPage(params: ListParams) {
  return apiClient<PaginatedResponse<LegalDocument>>(`${DOCUMENTS}/search${listQuery(params)}`);
}
