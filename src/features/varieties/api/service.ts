import {
  apiClient,
  listQuery,
  type ApiResponse,
  type ListParams,
  type PaginatedResponse
} from '@/lib/api-client';
import { fileToBase64 } from '@/lib/file-to-base64';
import type {
  ProductCategory,
  ReviewedVariety,
  VarietyFilters,
  VarietyPayload,
  VarietyReview
} from './types';

const OWN = '/member-portal/products';
const MANAGE = '/products/manage';

/** One page of the member's own varieties, with the same filters as the office's list. */
export function getOwnVarieties(params: ListParams) {
  return apiClient<PaginatedResponse<ReviewedVariety>>(`${OWN}${listQuery(params)}`);
}

/** Creates a variety, or saves the one of `id`. Returns its id. */
export async function saveOwnVariety({ id, values }: { id?: string; values: VarietyPayload }) {
  const saved = await apiClient<ApiResponse<{ id: string }>>(id ? `${OWN}/${id}` : OWN, {
    method: id ? 'PUT' : 'POST',
    body: await varietyBody(values)
  });
  return saved.data.id;
}

/** The office corrects a variety of a member, also while it waits for review. */
export async function updateManagedVariety({ id, values }: { id: string; values: VarietyPayload }) {
  await apiClient(`${MANAGE}/${id}`, { method: 'PUT', body: await varietyBody(values) });
}

async function varietyBody({ file, ...variety }: VarietyPayload) {
  const document = file ? { filename: file.name, data: await fileToBase64(file) } : undefined;
  return JSON.stringify({ ...variety, document });
}

/** Sends a draft to the office. */
export async function submitOwnVariety(id: string) {
  await apiClient(`${OWN}/${id}/submit`, { method: 'POST' });
}

export async function deleteOwnVariety(id: string) {
  await apiClient(`${OWN}/${id}`, { method: 'DELETE' });
}

export function getManagedVarieties({ page, limit, ...filters }: VarietyFilters) {
  const query = new URLSearchParams({
    page: String(page),
    limit: String(limit)
  });
  for (const [name, value] of Object.entries(filters)) {
    if (value) query.set(name, value);
  }
  return apiClient<PaginatedResponse<ReviewedVariety>>(`${MANAGE}?${query}`);
}

export async function reviewVariety({ id, ...review }: VarietyReview) {
  await apiClient(`${MANAGE}/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(review)
  });
}

export async function setVarietyVisibility({
  id,
  isPublished,
  own
}: {
  id: string;
  isPublished: boolean;
  own: boolean;
}) {
  await apiClient(`${own ? OWN : MANAGE}/${id}/visibility`, {
    method: 'PATCH',
    body: JSON.stringify({ isPublished })
  });
}

export async function deleteVariety(id: string) {
  await apiClient(`${MANAGE}/${id}`, { method: 'DELETE' });
}

/** The categories are shared by all members. */
export async function getProductCategories() {
  return (await apiClient<ApiResponse<ProductCategory[]>>('/member-portal/product-categories'))
    .data;
}

export async function createProductCategory(name: string) {
  return (
    await apiClient<ApiResponse<ProductCategory>>('/member-portal/product-categories', {
      method: 'POST',
      body: JSON.stringify({ name })
    })
  ).data;
}
