import { apiClient, type ApiResponse } from '@/lib/api-client';
import { uploadImage } from '@/lib/upload-image';
import type { Banner, BannerPayload } from './types';

const BANNERS = '/association/banners';

export function uploadBannerImage(file: File) {
  return uploadImage(file, 'banners');
}

export async function getBanners() {
  return (await apiClient<ApiResponse<Banner[]>>(BANNERS)).data;
}

export async function createBanner(payload: BannerPayload) {
  return apiClient(BANNERS, { method: 'POST', body: JSON.stringify(payload) });
}

export async function updateBanner(id: string, payload: BannerPayload) {
  return apiClient(`${BANNERS}/${id}`, { method: 'PATCH', body: JSON.stringify(payload) });
}

export async function deleteBanner(id: string) {
  return apiClient(`${BANNERS}/${id}`, { method: 'DELETE' });
}

export async function reorderBanners(banners: Banner[]) {
  await Promise.all(
    banners.map((banner, index) =>
      updateBanner(banner.id, { imageUrl: banner.imageUrl, order: index + 1 })
    )
  );
}
