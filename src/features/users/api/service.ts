import { apiClient, type PaginatedResponse } from '@/lib/api-client';
import type { CreateUserPayload, User, UserChanges, UserFilters } from './types';

/** Administration accounts only: members are managed on the members page. */
export function getUsers({ page, limit, search, roleId, disabled }: UserFilters) {
  const params = new URLSearchParams({ page: String(page), limit: String(limit), staff: 'true' });
  if (search) params.set('search', search);
  if (roleId) params.set('roleId', roleId);
  if (disabled !== undefined) params.set('disabled', String(disabled));

  return apiClient<PaginatedResponse<User>>(`/backend/users?${params}`);
}

export async function createUser(payload: CreateUserPayload) {
  return apiClient('/backend/users', { method: 'POST', body: JSON.stringify(payload) });
}

export async function updateUser(id: string, { details, roleIds }: UserChanges) {
  if (details) {
    await apiClient(`/backend/users/${id}`, { method: 'PATCH', body: JSON.stringify(details) });
  }
  if (roleIds) {
    await apiClient(`/backend/users/${id}/roles`, {
      method: 'PUT',
      body: JSON.stringify({ roleIds })
    });
  }
}

export async function deleteUser(id: string) {
  return apiClient(`/backend/users/${id}`, { method: 'DELETE' });
}
