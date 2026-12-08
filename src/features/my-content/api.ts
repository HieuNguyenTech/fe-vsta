import { keepPreviousData, mutationOptions, queryOptions } from '@tanstack/react-query';
import {
  apiClient,
  listQuery,
  type ApiResponse,
  type ListParams,
  type PaginatedResponse
} from '@/lib/api-client';
import type { PublicBranch as BranchDetail, PublicBranchMember } from '@/features/branches/server';
import { getOwnApprovals } from '@/features/approvals/api/service';
import { CONTENT_KINDS, type ContentKind } from './kinds';
import type { RecordSchedule } from '@/features/publishing/api/types';

export type ContentRecord = {
  id: string;
  title: { vi: string; en: string };
  /** Blog posts and events. */
  status?: string;
  /** Research projects. */
  approvalStatus?: string;
  /** Blog posts and events: set once approved. */
  approvedAt?: string | null;
  updatedAt?: string | null;
  createdAt?: string;
  description?: { vi: string; en: string };
  coverImageUrl?: string;
  /** Blog posts. */
  featuredImageUrl?: string;
  categoryId?: string;
  /** Events. */
  startAt?: string;
  endAt?: string;
  venue?: { vi: string; en: string };
  city?: { vi: string; en: string };
  registrationOpen?: boolean;
  /** Blog posts and events: The planned publishing, from the list only. */
  schedule?: RecordSchedule | null;
};

/** One page of the member's own records, newest change first. */
function getRecordPage(kind: ContentKind, params: ListParams) {
  return apiClient<PaginatedResponse<ContentRecord>>(
    `${CONTENT_KINDS[kind].path}${listQuery(params)}`
  );
}

export async function getRecord(kind: ContentKind, id: string) {
  return (await apiClient<ApiResponse<ContentRecord>>(`${CONTENT_KINDS[kind].path}/${id}`)).data;
}

/** Returns the id of the record, so a new one can be sent for review. */
async function saveRecord(kind: ContentKind, payload: object, id?: string) {
  const { path } = CONTENT_KINDS[kind];
  const options = { method: id ? 'PATCH' : 'POST', body: JSON.stringify(payload) };
  const saved = await apiClient<ApiResponse<{ id: string }>>(id ? `${path}/${id}` : path, options);
  return saved.data.id;
}

async function deleteRecord(kind: ContentKind, id: string) {
  await apiClient(`${CONTENT_KINDS[kind].path}/${id}`, { method: 'DELETE' });
}

async function getPublicBranches() {
  return (await apiClient<ApiResponse<BranchDetail[]>>('/branches/public')).data;
}

const OWN_BRANCH = '/member-portal/branch';

async function getBranchDetail(id: string, page: number, limit: number) {
  return (
    await apiClient<ApiResponse<{ branch: BranchDetail; members: PublicBranchMember[] }>>(
      `/branches/public/${id}?page=${page}&limit=${limit}`
    )
  ).data;
}

async function leaveBranch(id: string) {
  await apiClient(`${OWN_BRANCH}/${id}`, { method: 'DELETE' });
}

async function setVisibility(kind: ContentKind, id: string, isPublished: boolean) {
  const options = { method: 'PATCH', body: JSON.stringify({ isPublished }) };
  await apiClient(`${CONTENT_KINDS[kind].path}/${id}/visibility`, options);
}

export const myContentQueries = {
  all: () => ['my-content'] as const,
  detail: (kind: ContentKind, id: string) =>
    queryOptions({
      queryKey: [...myContentQueries.all(), kind, id] as const,
      queryFn: () => getRecord(kind, id)
    }),
  page: (kind: ContentKind, params: ListParams) =>
    queryOptions({
      queryKey: [...myContentQueries.all(), kind, 'page', params] as const,
      queryFn: () => getRecordPage(kind, params),
      placeholderData: keepPreviousData
    }),
  branches: () =>
    queryOptions({
      queryKey: [...myContentQueries.all(), 'branches'] as const,
      queryFn: getPublicBranches
    }),
  branchDetail: (id: string, page: number, limit: number) =>
    queryOptions({
      queryKey: [...myContentQueries.all(), 'branches', id, page, limit] as const,
      queryFn: () => getBranchDetail(id, page, limit)
    }),
  /** The latest requests, to show beside each record what became of it. */
  requests: () =>
    queryOptions({
      queryKey: ['approvals', 'own', 'latest'] as const,
      queryFn: async () => (await getOwnApprovals(1, 100)).data
    })
};

export const myContentMutations = {
  setVisibility: (kind: ContentKind) =>
    mutationOptions({
      mutationFn: ({ id, isPublished }: { id: string; isPublished: boolean }) =>
        setVisibility(kind, id, isPublished)
    }),
  leaveBranch: () => mutationOptions({ mutationFn: leaveBranch }),
  save: (kind: ContentKind) =>
    mutationOptions({
      mutationFn: ({ payload, id }: { payload: object; id?: string }) =>
        saveRecord(kind, payload, id)
    }),
  delete: (kind: ContentKind) =>
    mutationOptions({ mutationFn: (id: string) => deleteRecord(kind, id) })
};
