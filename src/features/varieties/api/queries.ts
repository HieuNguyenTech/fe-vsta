import { keepPreviousData, mutationOptions, queryOptions } from '@tanstack/react-query';
import {
  deleteOwnVariety,
  deleteVariety,
  getManagedVarieties,
  getOwnVarieties,
  reviewVariety,
  saveOwnVariety
} from './service';
import type { VarietyFilters } from './types';

export const varietyQueries = {
  all: () => ['varieties'] as const,
  own: () =>
    queryOptions({ queryKey: [...varietyQueries.all(), 'own'] as const, queryFn: getOwnVarieties }),
  managed: (filters: VarietyFilters) =>
    queryOptions({
      queryKey: [...varietyQueries.all(), 'managed', filters] as const,
      queryFn: () => getManagedVarieties(filters),
      placeholderData: keepPreviousData
    })
};

export const varietyMutations = {
  saveOwn: () => mutationOptions({ mutationFn: saveOwnVariety }),
  deleteOwn: () => mutationOptions({ mutationFn: deleteOwnVariety }),
  review: () => mutationOptions({ mutationFn: reviewVariety }),
  delete: () => mutationOptions({ mutationFn: deleteVariety })
};
