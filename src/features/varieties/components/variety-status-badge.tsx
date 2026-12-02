'use client';

import { Badge } from '@/components/ui/badge';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import type { VarietyStatus } from '../api/types';

const VARIANTS = {
  draft: 'secondary',
  pending: 'outline',
  approved: 'default',
  rejected: 'destructive'
} as const;

export function VarietyStatusBadge({ status }: { status: VarietyStatus }) {
  const { t } = useDashboardI18n();

  return <Badge variant={VARIANTS[status]}>{t.varieties.statuses[status]}</Badge>;
}
