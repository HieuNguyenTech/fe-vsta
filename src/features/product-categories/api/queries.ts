import { mutationOptions, queryOptions } from '@tanstack/react-query';
import { deleteProductCategory, getProductCategories, saveProductCategory } from './service';

export const productCategoryQueries = {
  // Shares its prefix with the list that members pick from, so a change refreshes both.
  all: () => ['product-categories'] as const,
  list: () =>
    queryOptions({
      queryKey: [...productCategoryQueries.all(), 'manage'] as const,
      queryFn: getProductCategories
    })
};

export const productCategoryMutations = {
  save: () => mutationOptions({ mutationFn: saveProductCategory }),
  delete: () => mutationOptions({ mutationFn: deleteProductCategory })
};
