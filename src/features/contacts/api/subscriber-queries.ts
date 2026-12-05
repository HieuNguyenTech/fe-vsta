import { keepPreviousData, mutationOptions, queryOptions } from '@tanstack/react-query';
import { deleteSubscriber, getSubscribers } from './subscriber-service';
import type { SubscriberFilters } from './types';

export const subscriberQueries = {
  all: () => ['newsletter-subscribers'] as const,
  list: (filters: SubscriberFilters) =>
    queryOptions({
      queryKey: [...subscriberQueries.all(), 'list', filters] as const,
      queryFn: () => getSubscribers(filters),
      placeholderData: keepPreviousData
    })
};

export const subscriberMutations = {
  delete: () => mutationOptions({ mutationFn: (id: string) => deleteSubscriber(id) })
};
