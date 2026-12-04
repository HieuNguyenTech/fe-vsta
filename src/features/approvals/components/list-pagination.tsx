'use client';

import { Button } from '@/components/ui/button';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { interpolate } from '@/i18n/format';

export function ListPagination({
  page,
  totalPages,
  onChange
}: {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
}) {
  const { t } = useDashboardI18n();
  if (totalPages <= 1 && page <= 1) return null;

  return (
    <div className='flex items-center justify-end gap-2 text-sm'>
      <span className='text-muted-foreground'>
        {interpolate(t.approvals.pageOf, { page, total: Math.max(totalPages, 1) })}
      </span>
      <Button variant='outline' size='sm' disabled={page <= 1} onClick={() => onChange(page - 1)}>
        {t.approvals.previous}
      </Button>
      <Button
        variant='outline'
        size='sm'
        disabled={page >= totalPages}
        onClick={() => onChange(page + 1)}
      >
        {t.approvals.next}
      </Button>
    </div>
  );
}
