import { keepPreviousData, mutationOptions, queryOptions } from '@tanstack/react-query';
import {
  addBranchMembers,
  createBranch,
  deleteBranch,
  getBranchCandidates,
  getBranches,
  getBranchMembers,
  getBranchPage,
  removeBranchMember,
  updateBranch
} from './service';
import type { ListParams } from '@/lib/api-client';
import type { BranchMemberFilters, BranchPayload } from './types';

export const branchQueries = {
  all: () => ['branches'] as const,
  list: () =>
    queryOptions({
      queryKey: [...branchQueries.all(), 'list'] as const,
      queryFn: getBranches
    }),
  page: (params: ListParams) =>
    queryOptions({
      queryKey: [...branchQueries.all(), 'page', params] as const,
      queryFn: () => getBranchPage(params),
      placeholderData: keepPreviousData
    }),
  members: (id: string, filters: BranchMemberFilters) =>
    queryOptions({
      queryKey: [...branchQueries.all(), 'members', id, filters] as const,
      queryFn: () => getBranchMembers(id, filters),
      placeholderData: keepPreviousData
    }),
  candidates: (id: string, filters: BranchMemberFilters) =>
    queryOptions({
      queryKey: [...branchQueries.all(), 'candidates', id, filters] as const,
      queryFn: () => getBranchCandidates(id, filters),
      placeholderData: keepPreviousData
    })
};

export const branchMutations = {
  create: () => mutationOptions({ mutationFn: (values: BranchPayload) => createBranch(values) }),
  update: () =>
    mutationOptions({
      mutationFn: ({ id, values }: { id: string; values: BranchPayload }) =>
        updateBranch(id, values)
    }),
  delete: () => mutationOptions({ mutationFn: (id: string) => deleteBranch(id) }),
  addMembers: () =>
    mutationOptions({
      mutationFn: ({ id, memberIds }: { id: string; memberIds: string[] }) =>
        addBranchMembers(id, memberIds)
    }),
  removeMember: () =>
    mutationOptions({
      mutationFn: ({ id, memberId }: { id: string; memberId: string }) =>
        removeBranchMember(id, memberId)
    })
};
