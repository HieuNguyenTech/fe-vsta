import { apiClient, type ApiResponse } from '@/lib/api-client';
import { uploadImage } from '@/lib/upload-image';
import type { GalleryImage, GalleryImagePayload } from './types';

const GALLERY = '/association/gallery';

export function uploadGalleryImage(file: File) {
  return uploadImage(file, 'gallery');
}

export async function getGalleryImages() {
  return (await apiClient<ApiResponse<GalleryImage[]>>(GALLERY)).data;
}

export async function createGalleryImage(payload: GalleryImagePayload) {
  return apiClient(GALLERY, { method: 'POST', body: JSON.stringify(payload) });
}

export async function updateGalleryImage(id: string, payload: GalleryImagePayload) {
  return apiClient(`${GALLERY}/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload)
  });
}

export async function deleteGalleryImage(id: string) {
  return apiClient(`${GALLERY}/${id}`, { method: 'DELETE' });
}
