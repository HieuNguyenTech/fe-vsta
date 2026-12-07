import {
  apiClient,
  listQuery,
  type ApiResponse,
  type ListParams,
  type PaginatedResponse
} from '@/lib/api-client';
import type { Branch, BranchMember, BranchMemberFilters, BranchPayload } from './types';

const BRANCHES = '/branches';

export async function getBranches() {
  return (await apiClient<ApiResponse<Branch[]>>(BRANCHES)).data;
}

export async function createBranch(values: BranchPayload) {
  const options = { method: 'POST', body: JSON.stringify(values) };
  return (await apiClient<ApiResponse<Branch>>(BRANCHES, options)).data;
}

export async function updateBranch(id: string, values: BranchPayload) {
  const options = { method: 'PATCH', body: JSON.stringify(values) };
  return (await apiClient<ApiResponse<Branch>>(`${BRANCHES}/${id}`, options)).data;
}

export async function deleteBranch(id: string) {
  await apiClient(`${BRANCHES}/${id}`, { method: 'DELETE' });
}

function getMemberPage(path: string, { page, limit, search }: BranchMemberFilters) {
  const query = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (search) query.set('search', search);
  return apiClient<PaginatedResponse<BranchMember>>(`${path}?${query}`);
}

export function getBranchMembers(id: string, filters: BranchMemberFilters) {
  return getMemberPage(`${BRANCHES}/${id}/members`, filters);
}

/** The members who are not in this branch. */
export function getBranchCandidates(id: string, filters: BranchMemberFilters) {
  return getMemberPage(`${BRANCHES}/${id}/candidates`, filters);
}

export async function addBranchMembers(id: string, memberIds: string[]) {
  const options = { method: 'POST', body: JSON.stringify({ memberIds }) };
  return (await apiClient<ApiResponse<Branch>>(`${BRANCHES}/${id}/members`, options)).data;
}

export async function removeBranchMember(id: string, memberId: string) {
  await apiClient(`${BRANCHES}/${id}/members/${memberId}`, { method: 'DELETE' });
}

/** One page of the dashboard table, with the `status` filter. */
export function getBranchPage(params: ListParams) {
  return apiClient<PaginatedResponse<Branch>>(`${BRANCHES}/search${listQuery(params)}`);
}
