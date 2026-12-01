'use client';

import { Badge } from '@/components/ui/badge';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import type { MemberStatus } from '../api/types';

const VARIANTS = {
  pending: 'outline',
  // Waiting for a decision, like `pending`.
  reviewing: 'outline',
  needs_info: 'outline',
  approved: 'default',
  rejected: 'destructive'
} as const;

export function MemberStatusBadge({ status }: { status: MemberStatus }) {
  const { t } = useDashboardI18n();

  return <Badge variant={VARIANTS[status]}>{t.members.statuses[status]}</Badge>;
}
