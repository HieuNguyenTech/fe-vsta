import { keepPreviousData, mutationOptions, queryOptions } from '@tanstack/react-query';
import {
  decideApproval,
  getApprovalReview,
  getApprovals,
  getApprovalSummary,
  getFilteredOwnApprovals,
  submitApproval,
  withdrawApproval
} from './service';
import type { ApprovalFilters } from './types';

export const approvalQueries = {
  all: () => ['approvals'] as const,
  /** With `own`, the requests of the signed-in member. */
  list: (filters: ApprovalFilters, own = false) =>
    queryOptions({
      queryKey: [...approvalQueries.all(), 'list', own, filters] as const,
      queryFn: () => (own ? getFilteredOwnApprovals(filters) : getApprovals(filters)),
      placeholderData: keepPreviousData
    }),
  review: (id: string, own = false) =>
    queryOptions({
      queryKey: [...approvalQueries.all(), 'review', id, own] as const,
      queryFn: () => getApprovalReview(id, own)
    }),
  summary: (own = false) =>
    queryOptions({
      queryKey: [...approvalQueries.all(), 'summary', own] as const,
      queryFn: () => getApprovalSummary(own)
    })
};

export const approvalMutations = {
  decide: () => mutationOptions({ mutationFn: decideApproval }),
  submit: () => mutationOptions({ mutationFn: submitApproval }),
  withdraw: () => mutationOptions({ mutationFn: withdrawApproval })
};
