import { apiClient, type PaginatedResponse } from '@/lib/api-client';
import type { NewsletterSubscriber, SubscriberFilters } from './types';

export function getSubscribers({ page, limit, search }: SubscriberFilters) {
  const query = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (search) query.set('search', search);
  return apiClient<PaginatedResponse<NewsletterSubscriber>>(`/contacts/newsletter?${query}`);
}

export async function deleteSubscriber(id: string) {
  await apiClient(`/contacts/newsletter/${id}`, { method: 'DELETE' });
}
