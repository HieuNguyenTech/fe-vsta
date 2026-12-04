'use client';

import { Badge } from '@/components/ui/badge';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import type { ApprovalStatus } from '../api/types';

const VARIANTS = {
  draft: 'outline',
  pending: 'secondary',
  approved: 'default',
  rejected: 'destructive',
  cancelled: 'outline'
} as const;

export function ApprovalStatusBadge({ status }: { status: ApprovalStatus | 'draft' }) {
  const { t } = useDashboardI18n();

  return <Badge variant={VARIANTS[status]}>{t.approvals.statuses[status]}</Badge>;
}
