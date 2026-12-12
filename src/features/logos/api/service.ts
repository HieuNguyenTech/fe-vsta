import { apiClient, type ApiResponse } from '@/lib/api-client';
import { uploadImage } from '@/lib/upload-image';
import type { Logo, LogoKind, LogoPayload } from './types';

const LOGOS = '/association/logos';

export function uploadLogoImage(file: File) {
  return uploadImage(file, 'logos');
}

export async function getLogos(kind: LogoKind = 'carousel') {
  return (await apiClient<ApiResponse<Logo[]>>(`${LOGOS}?kind=${kind}`)).data;
}

export async function createLogo(payload: LogoPayload) {
  return apiClient(LOGOS, { method: 'POST', body: JSON.stringify(payload) });
}

export async function updateLogo(id: string, payload: LogoPayload) {
  return apiClient(`${LOGOS}/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload)
  });
}

export async function deleteLogo(id: string) {
  return apiClient(`${LOGOS}/${id}`, { method: 'DELETE' });
}

export async function reorderLogos(logos: Logo[]) {
  await Promise.all(
    logos.map((logo, index) =>
      updateLogo(logo.id, {
        name: logo.name,
        imageUrl: logo.imageUrl,
        linkUrl: logo.linkUrl ?? null,
        order: index + 1,
        kind: logo.kind
      })
    )
  );
}
