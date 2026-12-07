import {
  apiClient,
  listQuery,
  type ApiResponse,
  type ListParams,
  type PaginatedResponse
} from '@/lib/api-client';
import { uploadImage } from '@/lib/upload-image';
import type { Publication, PublicationPayload } from './types';

export {
  MAX_LARGE_FILE_SIZE as MAX_PDF_SIZE,
  uploadLargeFile as uploadPdf
} from '@/lib/upload-large-file';

const PUBLICATIONS = '/association/publications';

export function uploadPublicationCover(file: File) {
  return uploadImage(file, 'publications');
}

export async function getPublications() {
  return (await apiClient<ApiResponse<Publication[]>>(PUBLICATIONS)).data;
}

export async function createPublication(payload: PublicationPayload) {
  return apiClient(PUBLICATIONS, { method: 'POST', body: JSON.stringify(payload) });
}

export async function updatePublication(id: string, payload: PublicationPayload) {
  return apiClient(`${PUBLICATIONS}/${id}`, { method: 'PATCH', body: JSON.stringify(payload) });
}

export async function deletePublication(id: string) {
  return apiClient(`${PUBLICATIONS}/${id}`, { method: 'DELETE' });
}

export function getPublicationPage(params: ListParams) {
  return apiClient<PaginatedResponse<Publication>>(`${PUBLICATIONS}/search${listQuery(params)}`);
}
