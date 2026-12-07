import {
  apiClient,
  listQuery,
  type ApiResponse,
  type ListParams,
  type PaginatedResponse
} from '@/lib/api-client';
import type { ProductCategory, ProductCategoryPayload } from './types';

const MANAGE = '/product-categories/manage';

export async function getProductCategories() {
  return (await apiClient<ApiResponse<ProductCategory[]>>(MANAGE)).data;
}

/** An emptied description is sent as `null`, which erases the stored one. */
const toBody = ({ description, ...values }: ProductCategoryPayload) =>
  JSON.stringify({ ...values, description: description.trim() || null });

/** Creates a category, or saves the one of `id`. */
export async function saveProductCategory({
  id,
  values
}: {
  id?: string;
  values: ProductCategoryPayload;
}) {
  await apiClient(id ? `${MANAGE}/${id}` : MANAGE, {
    method: id ? 'PATCH' : 'POST',
    body: toBody(values)
  });
}

export async function deleteProductCategory(id: string) {
  await apiClient(`${MANAGE}/${id}`, { method: 'DELETE' });
}

/** One page of the dashboard table, with the number of products in each category. */
export function getProductCategoryPage(params: ListParams) {
  return apiClient<PaginatedResponse<ProductCategory>>(`${MANAGE}/search${listQuery(params)}`);
}
