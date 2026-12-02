import { apiClient, type ApiResponse, type PaginatedResponse } from '@/lib/api-client';
import type { Contact, ContactChanges, ContactFilters, ContactReplyPayload } from './types';

export function getContacts({ page, limit, status, search }: ContactFilters) {
  const query = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (status) query.set('status', status);
  if (search) query.set('search', search);
  return apiClient<PaginatedResponse<Contact>>(`/contacts?${query}`);
}

export async function getContact(id: string) {
  return (await apiClient<ApiResponse<Contact>>(`/contacts/${id}`)).data;
}

export async function updateContact(id: string, changes: ContactChanges) {
  const response = await apiClient<ApiResponse<Contact>>(`/contacts/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(changes)
  });
  return response.data;
}

export async function replyToContact(id: string, reply: ContactReplyPayload) {
  const response = await apiClient<ApiResponse<Contact>>(`/contacts/${id}/reply`, {
    method: 'POST',
    body: JSON.stringify(reply)
  });
  return response.data;
}

export async function deleteContact(id: string) {
  await apiClient(`/contacts/${id}`, { method: 'DELETE' });
}
