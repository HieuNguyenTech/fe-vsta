import type { MemberProfile } from '@/features/members/api/types';
import { apiClient, type ApiResponse } from '@/lib/api-client';
import type { OwnProfile } from './types';

const PROFILE = '/member-portal/profile';

export async function getOwnProfile() {
  return (await apiClient<ApiResponse<OwnProfile>>(PROFILE)).data;
}

export async function saveOwnProfile(profile: MemberProfile) {
  await apiClient(PROFILE, { method: 'PUT', body: JSON.stringify(profile) });
}
