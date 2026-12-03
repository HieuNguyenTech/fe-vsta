import { apiClient, type ApiResponse } from '@/lib/api-client';
import { uploadImage } from '@/lib/upload-image';
import type { CouncilPage, CouncilPayload } from './types';

const COUNCIL = '/association/council';

export async function getCouncil() {
  return (await apiClient<ApiResponse<CouncilPage>>(COUNCIL)).data;
}

/** Creates the content of the page, or replaces it. */
export async function saveCouncil(payload: CouncilPayload) {
  return apiClient(COUNCIL, { method: 'PUT', body: JSON.stringify(payload) });
}

/** Stores the photo of an expert and returns its address. */
export function uploadExpertAvatar(file: File) {
  return uploadImage(file, 'council');
}
