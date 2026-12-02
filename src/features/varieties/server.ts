// Server only: the varieties and their categories, for the public website.
import { cache } from 'react';
import { backendFetch } from '@/features/auth/server/backend';
import type { ApiResponse, PaginatedResponse } from '@/lib/api-client';
import type { CirculationForm, ProductCategory, Validity, Variety } from './api/types';

/** How many varieties a page of the lookup can list; the first is the default. */
export const LOOKUP_PAGE_SIZES = [20, 40, 60] as const;

export type LookupFilters = {
  page: number;
  limit?: number;
  search?: string;
  categoryId?: string;
  form?: CirculationForm;
  validity?: Validity;
};

/** Throws when the backend cannot answer: that is an error, not an empty list. */
export async function searchVarieties({
  page,
  limit = LOOKUP_PAGE_SIZES[0],
  search,
  categoryId,
  form,
  validity
}: LookupFilters) {
  const query = new URLSearchParams({
    page: String(page),
    limit: String(limit)
  });
  if (search) query.set('search', search);
  if (categoryId) query.set('categoryId', categoryId);
  if (form) query.set('form', form);
  if (validity) query.set('validity', validity);
  const response = await backendFetch(`/products?${query}`);
  if (!response.ok) throw new Error(`Cannot load the varieties (${response.status})`);
  return (await response.json()) as PaginatedResponse<Variety>;
}

/** The categories are one level: there are no sub-categories. Fetched once per request. */
export const getVarietyCategories = cache(async () => {
  const response = await backendFetch('/product-categories');
  if (!response.ok) throw new Error(`Cannot load the categories (${response.status})`);
  const body = (await response.json()) as ProductCategory[] | ApiResponse<ProductCategory[]>;
  return Array.isArray(body) ? body : body.data;
});
