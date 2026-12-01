import { apiClient, type ApiResponse } from '@/lib/api-client';
import { uploadImage } from '@/lib/upload-image';
import type { ContentPageKey } from '../pages';
import type { PageContent, PageContentPayload } from './types';

const PAGES = '/association/pages';

export async function getPageContent(key: ContentPageKey) {
  return (await apiClient<ApiResponse<PageContent>>(`${PAGES}/${key}`)).data;
}

/** Creates the content of the page, or replaces it. */
export async function savePageContent(key: ContentPageKey, payload: PageContentPayload) {
  return apiClient(`${PAGES}/${key}`, {
    method: 'PUT',
    body: JSON.stringify(payload)
  });
}

export function uploadPageCover(file: File) {
  return uploadImage(file, 'pages');
}
