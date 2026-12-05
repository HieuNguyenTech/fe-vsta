import { apiClient } from '@/lib/api-client';

export type ProfileChanges = { name: string; phone: string };
export type PasswordChange = { currentPassword: string; newPassword: string };

export async function updateProfile(changes: ProfileChanges) {
  return apiClient('/backend/auth/me', { method: 'PATCH', body: JSON.stringify(changes) });
}

export async function changePassword(change: PasswordChange) {
  return apiClient('/backend/auth/password', { method: 'PUT', body: JSON.stringify(change) });
}
