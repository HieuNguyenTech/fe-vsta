'use client';

import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { parseAsInteger, parseAsStringLiteral, useQueryStates } from 'nuqs';
import { DataTable } from '@/components/data-table/data-table';
import { DataTableSkeleton } from '@/components/data-table/data-table-skeleton';
import { Button } from '@/components/ui/button';
import { useDataTable } from '@/hooks/use-data-table';
import { LOCALE_TAGS } from '@/i18n/config';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import type { DataTableFeatures } from '@/lib/data-table-features';
import { varietyQueries } from '../api/queries';
import { REVIEW_STATUSES, type ReviewedVariety } from '../api/types';
import { VarietyReviewDialog } from './variety-review-dialog';
import { VarietyStatusBadge } from './variety-status-badge';

/** The backend rejects larger pages. */
const MAX_PAGE_SIZE = 100;

export function VarietiesTable() {
  const { locale, t } = useDashboardI18n();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [params, setParams] = useQueryStates({
    page: parseAsInteger.withDefault(1),
    perPage: parseAsInteger.withDefault(10),
    status: parseAsStringLiteral(REVIEW_STATUSES)
  });

  const columns = useMemo<ColumnDef<DataTableFeatures, ReviewedVariety>[]>(
    () => [
      {
        accessorKey: 'name',
        header: t.varieties.fields.name,
        enableSorting: false,
        cell: ({ row }) => (
          <div className='flex flex-col'>
            <span className='font-medium'>{row.original.name}</span>
            <span className='text-muted-foreground text-xs'>{row.original.code}</span>
          </div>
        )
      },
      {
        accessorKey: 'ownerName',
        header: t.varieties.owner,
        enableSorting: false
      },
      {
        accessorKey: 'categoryName',
        header: t.varieties.fields.category,
        enableSorting: false
      },
      {
        accessorKey: 'species',
        header: t.varieties.fields.species,
        enableSorting: false
      },
      {
        accessorKey: 'form',
        header: t.varieties.fields.form,
        enableSorting: false,
        cell: ({ row }) => t.varieties.forms[row.original.form]
      },
      {
        accessorKey: 'validity',
        header: t.varieties.fields.validity,
        enableSorting: false,
        cell: ({ row }) => t.varieties.validities[row.original.validity]
      },
      {
        accessorKey: 'decisionNumber',
        header: t.varieties.fields.decisionNumber,
        enableSorting: false,
        cell: ({ row }) => row.original.decisionNumber ?? t.common.none
      },
      {
        accessorKey: 'issuedOn',
        header: t.varieties.fields.issuedOn,
        enableSorting: false,
        cell: ({ row }) => row.original.issuedOn ?? t.common.none
      },
      {
        accessorKey: 'status',
        header: t.common.status,
        enableSorting: false,
        cell: ({ row }) => <VarietyStatusBadge status={row.original.status} />
      },
      {
        accessorKey: 'updatedAt',
        header: t.varieties.updatedAt,
        enableSorting: false,
        cell: ({ row }) => new Date(row.original.updatedAt).toLocaleDateString(LOCALE_TAGS[locale])
      },
      {
        id: 'actions',
        cell: ({ row }) => (
          <Button variant='outline' size='sm' onClick={() => setSelectedId(row.original.id)}>
            {t.varieties.viewDetails}
          </Button>
        )
      }
    ],
    [locale, t]
  );

  const { data, error } = useQuery(
    varietyQueries.managed({
      page: Math.max(params.page, 1),
      limit: Math.min(Math.max(params.perPage, 1), MAX_PAGE_SIZE),
      status: params.status ?? undefined
    })
  );
  const { table } = useDataTable({
    data: data?.data ?? [],
    columns,
    pageCount: data?.meta.totalPages ?? -1,
    shallow: true,
    initialState: { columnPinning: { start: [], end: ['actions'] } }
  });

  if (error) return <p role='alert'>{error.message}</p>;
  // Taken from the list, so that what is shown and what is approved are the same revision.
  const selected = data?.data.find((variety) => variety.id === selectedId);

  return (
    <div className='flex flex-1 flex-col gap-4'>
      <div role='group' aria-label={t.common.status} className='flex flex-wrap gap-2'>
        {[null, ...REVIEW_STATUSES].map((status) => (
          <Button
            key={status ?? 'all'}
            size='sm'
            variant={params.status === status ? 'default' : 'outline'}
            aria-pressed={params.status === status}
            // Another filter has other pages: start from the first one.
            onClick={() => void setParams({ status, page: 1 })}
          >
            {status ? t.varieties.statuses[status] : t.varieties.all}
          </Button>
        ))}
      </div>
      {data ? (
        <DataTable table={table} />
      ) : (
        <DataTableSkeleton columnCount={11} rowCount={10} filterCount={0} />
      )}
      {selected && (
        <VarietyReviewDialog
          key={`${selected.id}-${selected.revision}`}
          variety={selected}
          onClose={() => setSelectedId(null)}
        />
      )}
    </div>
  );
}
