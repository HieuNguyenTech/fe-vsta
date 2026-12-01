import { apiClient, type ApiResponse, type PaginatedResponse } from '@/lib/api-client';
import { fileToBase64 } from '@/lib/file-to-base64';
import type { ReviewedVariety, VarietyFilters, VarietyPayload, VarietyReview } from './types';

const OWN = '/member-portal/varieties';
const MANAGE = '/varieties/manage';

export async function getOwnVarieties() {
  return (await apiClient<ApiResponse<ReviewedVariety[]>>(OWN)).data;
}

/** Creates a variety, or saves the one of `id`. */
export async function saveOwnVariety({ id, values }: { id?: string; values: VarietyPayload }) {
  const { file, ...variety } = values;
  const document = file ? { filename: file.name, data: await fileToBase64(file) } : undefined;
  await apiClient(id ? `${OWN}/${id}` : OWN, {
    method: id ? 'PUT' : 'POST',
    body: JSON.stringify({ ...variety, document })
  });
}

export async function deleteOwnVariety(id: string) {
  await apiClient(`${OWN}/${id}`, { method: 'DELETE' });
}

export function getManagedVarieties({ page, limit, status }: VarietyFilters) {
  const query = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (status) query.set('status', status);
  return apiClient<PaginatedResponse<ReviewedVariety>>(`${MANAGE}?${query}`);
}

export async function reviewVariety({ id, ...review }: VarietyReview) {
  await apiClient(`${MANAGE}/${id}`, { method: 'PATCH', body: JSON.stringify(review) });
}

export async function deleteVariety(id: string) {
  await apiClient(`${MANAGE}/${id}`, { method: 'DELETE' });
}
