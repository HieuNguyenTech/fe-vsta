'use client';

import { useMemo } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { Badge } from '@/components/ui/badge';
import { LOCALE_TAGS } from '@/i18n/config';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import type { DataTableFeatures } from '@/lib/data-table-features';
import type { ReviewedVariety } from '../api/types';
import { VarietyStatusBadge } from './variety-status-badge';
import { isShown } from './variety-visibility';

type Column = ColumnDef<DataTableFeatures, ReviewedVariety>;

/** One piece of information per column, the same for the office and the owner. */
export function useVarietyColumns({ withOwner = false } = {}) {
  const { locale, t } = useDashboardI18n();

  return useMemo<Column[]>(() => {
    const text = (
      id: string,
      header: string,
      size: number,
      read: (variety: ReviewedVariety) => string | undefined
    ): Column => ({
      id,
      header,
      size,
      enableSorting: false,
      cell: ({ row }) => {
        const value = read(row.original) || t.common.none;
        return (
          <span className='line-clamp-2 break-words whitespace-normal' title={value}>
            {value}
          </span>
        );
      }
    });

    return [
      {
        id: 'name',
        header: t.varieties.fields.name,
        size: 220,
        enableSorting: false,
        cell: ({ row }) => (
          <span className='line-clamp-2 font-medium whitespace-normal'>{row.original.name}</span>
        )
      },
      text('code', t.varieties.fields.code, 130, (item) => item.code),
      ...(withOwner ? [text('owner', t.varieties.owner, 200, (item) => item.ownerName)] : []),
      text('category', t.varieties.fields.category, 160, (item) => item.categoryName),
      text('species', t.varieties.fields.species, 150, (item) => item.species),
      text('form', t.varieties.fields.form, 160, (item) => t.varieties.forms[item.form]),
      text('validity', t.varieties.fields.validity, 150, (item) => {
        return t.varieties.validities[item.validity];
      }),
      text('decisionNumber', t.varieties.fields.decisionNumber, 160, (item) => item.decisionNumber),
      text('issuedOn', t.varieties.fields.issuedOn, 130, (item) => item.issuedOn),
      text('author', t.varieties.fields.author, 180, (item) => item.author),
      text('region', t.varieties.fields.region, 180, (item) => item.region),
      {
        id: 'status',
        header: t.approvals.approvalState,
        size: 200,
        enableSorting: false,
        cell: ({ row: { original: variety } }) => (
          <div className='flex flex-col items-start gap-1 whitespace-normal'>
            <VarietyStatusBadge status={variety.status} />
            {variety.status === 'rejected' && variety.rejectReason && (
              <span className='text-destructive line-clamp-2 text-xs' title={variety.rejectReason}>
                {t.varieties.rejectReason}: {variety.rejectReason}
              </span>
            )}
          </div>
        )
      },
      {
        id: 'public',
        header: t.approvals.publicState,
        size: 140,
        enableSorting: false,
        cell: ({ row }) => (
          <Badge variant={isShown(row.original) ? 'default' : 'outline'}>
            {isShown(row.original) ? t.research.publishedState : t.research.hiddenState}
          </Badge>
        )
      },
      text('updatedAt', t.varieties.updatedAt, 130, (item) =>
        new Date(item.updatedAt).toLocaleDateString(LOCALE_TAGS[locale])
      )
    ];
  }, [locale, t, withOwner]);
}
