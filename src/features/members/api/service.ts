import { apiClient, ApiError, type ApiResponse, type PaginatedResponse } from '@/lib/api-client';
import { PUBLIC_BACKEND_URL } from '@/lib/backend-url';
import { fileToBase64 } from '@/lib/file-to-base64';
import type {
  Member,
  MemberApplication,
  MemberApplicationPayload,
  MemberChanges,
  MemberFilters,
  MemberImportResult,
  MemberPayload,
  MemberStatus
} from './types';

const MEMBERS = '/members';

export function getMembers({ page, limit, status, search, applicantType }: MemberFilters) {
  const query = new URLSearchParams({
    page: String(page),
    limit: String(limit),
    status: status.join(',')
  });
  if (search) query.set('search', search);
  if (applicantType) query.set('applicantType', applicantType);
  return apiClient<PaginatedResponse<Member>>(`${MEMBERS}?${query}`);
}

/** Every member with one of the statuses, unpaged. */
export async function exportMembers(status: readonly MemberStatus[]) {
  const query = new URLSearchParams({ status: status.join(',') });
  return (await apiClient<ApiResponse<Member[]>>(`${MEMBERS}/export?${query}`)).data;
}

/** Without `sendInvitation`, the accounts are opened but get no password mail. */
export async function importMembers(members: MemberPayload[], sendInvitation: boolean) {
  const options = {
    method: 'POST',
    body: JSON.stringify({ members, sendInvitation })
  };
  return (await apiClient<ApiResponse<MemberImportResult>>(`${MEMBERS}/import`, options)).data;
}

export async function getMember(id: string) {
  return (await apiClient<ApiResponse<Member>>(`${MEMBERS}/${id}`)).data;
}

export async function createMember(member: MemberPayload) {
  const options = { method: 'POST', body: JSON.stringify(member) };
  return (await apiClient<ApiResponse<Member>>(MEMBERS, options)).data;
}

export async function updateMember(id: string, changes: MemberChanges) {
  const options = { method: 'PATCH', body: JSON.stringify(changes) };
  return (await apiClient<ApiResponse<Member>>(`${MEMBERS}/${id}`, options)).data;
}

export async function resendInvitation(id: string) {
  const path = `${MEMBERS}/${id}/invitation`;
  return (await apiClient<ApiResponse<Member>>(path, { method: 'POST' })).data;
}

export async function deleteMember(id: string) {
  await apiClient(`${MEMBERS}/${id}`, { method: 'DELETE' });
}

/**
 * Public, so the browser calls the backend itself instead of going through this app: the backend
 * then limits the requests of each visitor rather than of this server.
 */
export async function submitMemberApplication({
  attachments,
  ...application
}: MemberApplicationPayload) {
  const files = await Promise.all(
    attachments.map(async (file) => ({
      filename: file.name,
      data: await fileToBase64(file)
    }))
  );
  const response = await fetch(`${PUBLIC_BACKEND_URL}/members/applications`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...application, attachments: files })
  });
  if (!response.ok) {
    // The message says which of the email and the phone number is already taken.
    const body = (await response.json().catch(() => null)) as {
      message?: string | string[];
    } | null;
    const message = [body?.message ?? []].flat().join(', ');
    throw new ApiError(response.status, message || 'Member application failed');
  }

  return ((await response.json()) as ApiResponse<MemberApplication>).data;
}
