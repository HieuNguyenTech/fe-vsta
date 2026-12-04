import { apiClient, type ApiResponse, type PaginatedResponse } from '@/lib/api-client';
import type {
  Approval,
  ApprovalDecision,
  ApprovalFilters,
  ApprovalReview,
  ApprovalSubmission,
  ApprovalSummary
} from './types';

const OFFICE = '/approvals';
const OWN = '/member-portal/approvals';

function listQuery({ page, limit, status, type, search }: ApprovalFilters) {
  const query = new URLSearchParams({ page: String(page), limit: String(limit), status });
  if (type) query.set('type', type);
  if (search) query.set('search', search);
  return query;
}

export function getApprovals(filters: ApprovalFilters) {
  return apiClient<PaginatedResponse<Approval>>(`${OFFICE}?${listQuery(filters)}`);
}

export function getFilteredOwnApprovals(filters: ApprovalFilters) {
  return apiClient<PaginatedResponse<Approval>>(`${OWN}?${listQuery(filters)}`);
}

export async function getApprovalSummary(own = false) {
  return (await apiClient<ApiResponse<ApprovalSummary>>(`${own ? OWN : OFFICE}/summary`)).data;
}

export async function getApprovalReview(id: string, own = false) {
  const path = `${own ? OWN : OFFICE}/${id}/review`;
  return (await apiClient<ApiResponse<ApprovalReview>>(path)).data;
}

export async function decideApproval({ id, ...decision }: ApprovalDecision) {
  await apiClient(`${OFFICE}/${id}`, { method: 'PATCH', body: JSON.stringify(decision) });
}

export function getOwnApprovals(page: number, limit: number) {
  return apiClient<PaginatedResponse<Approval>>(`${OWN}?page=${page}&limit=${limit}`);
}

export async function submitApproval(values: ApprovalSubmission) {
  await apiClient(OWN, { method: 'POST', body: JSON.stringify(values) });
}

export async function withdrawApproval({ id, note }: { id: string; note?: string }) {
  await apiClient(`${OWN}/${id}`, { method: 'DELETE', body: JSON.stringify({ note }) });
}
