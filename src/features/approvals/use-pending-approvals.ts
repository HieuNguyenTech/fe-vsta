'use client';

import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/features/auth/components/auth-provider';
import { approvalQueries } from './api/queries';
import { APPROVER_PERMISSIONS } from './permissions';

/** How many requests wait for the office; stays 0 for anyone who cannot approve. */
export function usePendingApprovals(enabled = true) {
  const { can } = useAuth();
  const approver = APPROVER_PERMISSIONS.some((permission) => can(permission));
  const { data } = useQuery({ ...approvalQueries.summary(), enabled: enabled && approver });
  const total = Object.values(data ?? {}).reduce((sum, count) => sum + count, 0);

  return { approver, total };
}
