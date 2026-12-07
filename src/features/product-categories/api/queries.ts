import { keepPreviousData, mutationOptions, queryOptions } from '@tanstack/react-query';
import type { ListParams } from '@/lib/api-client';
import {
  deleteProductCategory,
  getProductCategories,
  getProductCategoryPage,
  saveProductCategory
} from './service';

export const productCategoryQueries = {
  // Shares its prefix with the list that members pick from, so a change refreshes both.
  all: () => ['product-categories'] as const,
  list: () =>
    queryOptions({
      queryKey: [...productCategoryQueries.all(), 'manage'] as const,
      queryFn: getProductCategories
    }),
  page: (params: ListParams) =>
    queryOptions({
      queryKey: [...productCategoryQueries.all(), 'page', params] as const,
      queryFn: () => getProductCategoryPage(params),
      placeholderData: keepPreviousData
    })
};

export const productCategoryMutations = {
  save: () => mutationOptions({ mutationFn: saveProductCategory }),
  delete: () => mutationOptions({ mutationFn: deleteProductCategory })
};
