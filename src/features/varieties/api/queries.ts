import { keepPreviousData, mutationOptions, queryOptions } from '@tanstack/react-query';
import {
  deleteOwnVariety,
  createProductCategory,
  deleteVariety,
  getProductCategories,
  getManagedVarieties,
  getOwnVarieties,
  reviewVariety,
  updateManagedVariety,
  saveOwnVariety,
  setVarietyVisibility,
  submitOwnVariety
} from './service';
import type { ListParams } from '@/lib/api-client';
import type { VarietyFilters } from './types';

export const varietyQueries = {
  all: () => ['varieties'] as const,
  categories: () =>
    queryOptions({
      queryKey: ['product-categories'] as const,
      queryFn: getProductCategories
    }),
  own: (params: ListParams) =>
    queryOptions({
      queryKey: [...varietyQueries.all(), 'own', params] as const,
      queryFn: () => getOwnVarieties(params),
      placeholderData: keepPreviousData
    }),
  managed: (filters: VarietyFilters) =>
    queryOptions({
      queryKey: [...varietyQueries.all(), 'managed', filters] as const,
      queryFn: () => getManagedVarieties(filters),
      placeholderData: keepPreviousData
    })
};

export const varietyMutations = {
  createCategory: () => mutationOptions({ mutationFn: createProductCategory }),
  saveOwn: () => mutationOptions({ mutationFn: saveOwnVariety }),
  submitOwn: () => mutationOptions({ mutationFn: submitOwnVariety }),
  deleteOwn: () => mutationOptions({ mutationFn: deleteOwnVariety }),
  setVisibility: () => mutationOptions({ mutationFn: setVarietyVisibility }),
  review: () => mutationOptions({ mutationFn: reviewVariety }),
  updateManaged: () => mutationOptions({ mutationFn: updateManagedVariety }),
  delete: () => mutationOptions({ mutationFn: deleteVariety })
};
