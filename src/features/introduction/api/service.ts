import { apiClient, type ApiResponse } from '@/lib/api-client';
import { uploadImage } from '@/lib/upload-image';
import type { Introduction, IntroductionCategory, IntroductionCategoryPayload } from './types';

const CATEGORIES = '/association/introduction-categories';

export async function getIntroduction() {
  return (await apiClient<ApiResponse<Introduction>>('/association/introduction')).data;
}

export function uploadIntroductionCover(file: File) {
  return uploadImage(file, 'introduction');
}

export async function createIntroductionCategory(payload: IntroductionCategoryPayload) {
  return apiClient(CATEGORIES, { method: 'POST', body: JSON.stringify(payload) });
}

export async function updateIntroductionCategory(id: string, payload: IntroductionCategoryPayload) {
  return apiClient(`${CATEGORIES}/${id}`, { method: 'PATCH', body: JSON.stringify(payload) });
}

/** Saves the list order as the menu order, writing only the categories that moved. */
export async function reorderIntroductionCategories(categories: IntroductionCategory[]) {
  const results = await Promise.allSettled(
    categories.flatMap((category, order) =>
      category.order === order
        ? []
        : [
            apiClient(`${CATEGORIES}/${category.id}`, {
              method: 'PATCH',
              body: JSON.stringify({ order })
            })
          ]
    )
  );
  // Reported only once every request has finished, so a refetch sees the final order.
  const failed = results.find((result) => result.status === 'rejected');
  if (failed) throw failed.reason;
}

export async function deleteIntroductionCategory(id: string) {
  return apiClient(`${CATEGORIES}/${id}`, { method: 'DELETE' });
}
