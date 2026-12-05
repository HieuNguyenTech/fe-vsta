import { keepPreviousData, mutationOptions, queryOptions } from '@tanstack/react-query';
import {
  createMember,
  deleteMember,
  getMember,
  getMembers,
  resendInvitation,
  submitMemberApplication,
  updateMember
} from './service';
import type { MemberChanges, MemberFilters, MemberPayload } from './types';

export const memberQueries = {
  all: () => ['members'] as const,
  list: (filters: MemberFilters) =>
    queryOptions({
      queryKey: [...memberQueries.all(), 'list', filters] as const,
      queryFn: () => getMembers(filters),
      placeholderData: keepPreviousData
    }),
  detail: (id: string) =>
    queryOptions({
      queryKey: [...memberQueries.all(), 'detail', id] as const,
      queryFn: () => getMember(id)
    })
};

export const memberMutations = {
  apply: () => mutationOptions({ mutationFn: submitMemberApplication }),
  create: () => mutationOptions({ mutationFn: (member: MemberPayload) => createMember(member) }),
  update: () =>
    mutationOptions({
      mutationFn: ({ id, changes }: { id: string; changes: MemberChanges }) =>
        updateMember(id, changes)
    }),
  resendInvitation: () => mutationOptions({ mutationFn: (id: string) => resendInvitation(id) }),
  delete: () => mutationOptions({ mutationFn: (id: string) => deleteMember(id) })
};
