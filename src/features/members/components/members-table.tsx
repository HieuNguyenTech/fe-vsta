'use client';

import { useEffect, useMemo, useState } from 'react';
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
import { memberQueries } from '../api/queries';
import {
  APPLICATION_STATUSES,
  APPLICATION_TABS,
  type Member,
  type MemberStatus
} from '../api/types';
import { MemberDetailSheet } from './member-detail-sheet';
import { MemberStatusBadge } from './member-status-badge';

/** The backend rejects larger pages. */
const MAX_PAGE_SIZE = 100;

const paging = {
  page: parseAsInteger.withDefault(1),
  perPage: parseAsInteger.withDefault(10)
};

type Column = ColumnDef<DataTableFeatures, Member>;

/** The name and contact of a row, shown by both lists. */
function useSharedColumns() {
  const { t } = useDashboardI18n();

  return useMemo<Column[]>(
    () => [
      {
        accessorKey: 'name',
        header: t.common.name,
        enableSorting: false,
        cell: ({ row }) => (
          <div className='flex flex-col'>
            <span className='font-medium'>{row.original.name}</span>
            <span className='text-muted-foreground text-xs'>
              {t.members.types[row.original.applicantType]}
            </span>
          </div>
        )
      },
      {
        accessorKey: 'email',
        header: t.members.contact,
        enableSorting: false,
        cell: ({ row }) => (
          <div className='flex flex-col'>
            <span>{row.original.email}</span>
            <span className='text-muted-foreground text-xs'>{row.original.phone}</span>
          </div>
        )
      }
    ],
    [t]
  );
}

/** The applications to join: those waiting for a decision, and those not approved. */
export function ApplicationsTable() {
  const { locale, t } = useDashboardI18n();
  const [{ status }, setParams] = useQueryStates({
    ...paging,
    status: parseAsStringLiteral(APPLICATION_TABS).withDefault('pending')
  });
  const shared = useSharedColumns();
  const columns = useMemo<Column[]>(
    () => [
      ...shared,
      {
        accessorKey: 'status',
        header: t.common.status,
        enableSorting: false,
        cell: ({ row }) => <MemberStatusBadge status={row.original.status} />
      },
      {
        accessorKey: 'createdAt',
        header: t.members.createdAt,
        enableSorting: false,
        cell: ({ row }) => new Date(row.original.createdAt).toLocaleDateString(LOCALE_TAGS[locale])
      }
    ],
    [shared, locale, t]
  );

  return (
    <MemberList statuses={APPLICATION_STATUSES[status]} columns={columns}>
      <div role='group' aria-label={t.common.status} className='flex flex-wrap gap-2'>
        {APPLICATION_TABS.map((tab) => (
          <Button
            key={tab}
            size='sm'
            variant={status === tab ? 'default' : 'outline'}
            aria-pressed={status === tab}
            // Another filter has other pages: start from the first one.
            onClick={() => void setParams({ status: tab, page: 1 })}
          >
            {t.members.statuses[tab]}
          </Button>
        ))}
      </div>
    </MemberList>
  );
}

const APPROVED: readonly MemberStatus[] = ['approved'];

/** The members: the applications that were approved. */
export function MembersTable() {
  const { locale, t } = useDashboardI18n();
  const shared = useSharedColumns();
  const columns = useMemo<Column[]>(
    () => [
      ...shared,
      {
        accessorKey: 'branch',
        header: t.members.branch,
        enableSorting: false,
        cell: ({ row }) => row.original.branch || '—'
      },
      {
        accessorKey: 'approvedAt',
        header: t.members.approvedAt,
        enableSorting: false,
        cell: ({ row }) =>
          row.original.approvedAt
            ? new Date(row.original.approvedAt).toLocaleDateString(LOCALE_TAGS[locale])
            : '—'
      }
    ],
    [shared, locale, t]
  );

  return <MemberList statuses={APPROVED} columns={columns} />;
}

/** A page of members with one of `statuses`, each opening its detail. */
function MemberList({
  statuses,
  columns,
  children
}: {
  statuses: readonly MemberStatus[];
  columns: Column[];
  /** Filters, above the table. */
  children?: React.ReactNode;
}) {
  const { t } = useDashboardI18n();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [params, setParams] = useQueryStates(paging);
  const { data, error, isPlaceholderData } = useQuery(
    memberQueries.list({
      page: Math.max(params.page, 1),
      limit: Math.min(Math.max(params.perPage, 1), MAX_PAGE_SIZE),
      status: statuses
    })
  );
  const allColumns = useMemo<Column[]>(
    () => [
      ...columns,
      {
        id: 'actions',
        cell: ({ row }) => (
          <Button variant='outline' size='sm' onClick={() => setSelectedId(row.original.id)}>
            {t.members.view}
          </Button>
        )
      }
    ],
    [columns, t]
  );
  const { table } = useDataTable({
    data: data?.data ?? [],
    columns: allColumns,
    pageCount: data?.meta.totalPages ?? -1,
    shallow: true,
    initialState: { columnPinning: { start: [], end: ['actions'] } }
  });

  // A decision takes the row off this list: the only one of the last page leaves it empty.
  const totalPages = data?.meta.totalPages;
  const isPastEnd = !isPlaceholderData && !!totalPages && params.page > totalPages;
  useEffect(() => {
    if (isPastEnd) void setParams({ page: totalPages });
  }, [isPastEnd, totalPages, setParams]);

  if (error) return <p role='alert'>{error.message}</p>;

  return (
    <div className='flex flex-1 flex-col gap-4'>
      {children}
      {data ? (
        <DataTable table={table} />
      ) : (
        <DataTableSkeleton columnCount={allColumns.length} rowCount={10} filterCount={0} />
      )}
      <MemberDetailSheet memberId={selectedId} onClose={() => setSelectedId(null)} />
    </div>
  );
}
