'use client';

import { useEffect, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { parseAsInteger, parseAsString, parseAsStringLiteral, useQueryStates } from 'nuqs';
import { DataTable } from '@/components/data-table/data-table';
import { DataTableSkeleton } from '@/components/data-table/data-table-skeleton';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/features/auth/components/auth-provider';
import { PERMISSIONS } from '@/features/auth/permissions';
import { useDataTable } from '@/hooks/use-data-table';
import { useDebounce } from '@/hooks/use-debounce';
import { LOCALE_TAGS } from '@/i18n/config';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { interpolate } from '@/i18n/format';
import type { DataTableFeatures } from '@/lib/data-table-features';
import { eventQueries } from '../api/queries';
import { REGISTRATION_STATUSES, type EventRegistration } from '../api/types';
import { RegistrationActions } from './registration-actions';

/** The backend rejects larger pages. */
const MAX_PAGE_SIZE = 100;
/** The backend rejects a longer search. */
const MAX_SEARCH_LENGTH = 100;

export function RegistrationsTable({ eventId }: { eventId: string }) {
  const { locale, t } = useDashboardI18n();
  const { can } = useAuth();
  const canManage = can(PERMISSIONS.eventRegistrationManage);
  const [params, setParams] = useQueryStates({
    page: parseAsInteger.withDefault(1),
    perPage: parseAsInteger.withDefault(10),
    status: parseAsStringLiteral(REGISTRATION_STATUSES),
    search: parseAsString.withDefault('')
  });
  const search = useDebounce(params.search, 300);
  const registrations = useQuery(
    eventQueries.registrations(eventId, {
      page: Math.max(params.page, 1),
      limit: Math.min(Math.max(params.perPage, 1), MAX_PAGE_SIZE),
      status: params.status ?? undefined,
      search: search.trim().slice(0, MAX_SEARCH_LENGTH) || undefined
    })
  );

  const columns = useMemo<ColumnDef<DataTableFeatures, EventRegistration>[]>(
    () => [
      {
        id: 'name',
        header: t.registrations.name,
        cell: ({ row }) => (
          <div className='flex flex-col'>
            <span className='font-medium'>{row.original.name}</span>
            <span className='text-muted-foreground text-xs'>{row.original.organization}</span>
          </div>
        )
      },
      {
        id: 'email',
        header: t.registrations.email,
        cell: ({ row }) => row.original.email
      },
      {
        id: 'attendees',
        header: t.registrations.attendees,
        cell: ({ row }) => row.original.attendees
      },
      {
        id: 'status',
        header: t.common.status,
        cell: ({ row }) => (
          <Badge variant={row.original.status === 'registered' ? 'default' : 'secondary'}>
            {t.registrations.statuses[row.original.status]}
          </Badge>
        )
      },
      {
        id: 'createdAt',
        header: t.registrations.createdAt,
        cell: ({ row }) =>
          new Date(row.original.createdAt).toLocaleString(LOCALE_TAGS[locale], {
            timeZone: 'Asia/Ho_Chi_Minh'
          })
      },
      ...(canManage
        ? [
            {
              id: 'actions',
              header: () => <span className='sr-only'>{t.common.actions}</span>,
              cell: ({ row }) => <RegistrationActions registration={row.original} />
            } satisfies ColumnDef<DataTableFeatures, EventRegistration>
          ]
        : [])
    ],
    [canManage, locale, t]
  );

  const { table } = useDataTable({
    data: registrations.data?.data ?? [],
    columns,
    pageCount: registrations.data?.meta.totalPages ?? -1,
    getRowId: (registration) => registration.id,
    shallow: true,
    initialState: { columnPinning: { start: [], end: ['actions'] } }
  });

  // Removing the only row of the last page would otherwise leave an empty page behind.
  const totalPages = registrations.data?.meta.totalPages;
  const isPastEnd = !registrations.isPlaceholderData && !!totalPages && params.page > totalPages;
  useEffect(() => {
    if (isPastEnd) void setParams({ page: totalPages });
  }, [isPastEnd, totalPages, setParams]);

  return (
    <div className='flex flex-1 flex-col gap-4'>
      <Input
        type='search'
        aria-label={t.registrations.search}
        placeholder={t.registrations.search}
        maxLength={MAX_SEARCH_LENGTH}
        className='w-full sm:max-w-xs'
        value={params.search}
        onChange={(e) => void setParams({ search: e.target.value || null, page: 1 })}
      />
      <div className='flex flex-wrap items-center justify-between gap-2'>
        <div role='group' aria-label={t.common.status} className='flex flex-wrap gap-2'>
          {[null, ...REGISTRATION_STATUSES].map((status) => (
            <Button
              key={status ?? 'all'}
              size='sm'
              variant={params.status === status ? 'default' : 'outline'}
              aria-pressed={params.status === status}
              // Another filter has other pages: start from the first one.
              onClick={() => void setParams({ status, page: 1 })}
            >
              {status ? t.registrations.statuses[status] : t.registrations.all}
            </Button>
          ))}
        </div>
        {registrations.data && (
          <span role='status' className='text-muted-foreground text-sm'>
            {interpolate(t.registrations.total, { count: registrations.data.meta.total })}
          </span>
        )}
      </div>
      {registrations.error ? (
        <p role='alert'>{registrations.error.message}</p>
      ) : registrations.data ? (
        <DataTable table={table} />
      ) : (
        <DataTableSkeleton columnCount={6} rowCount={10} filterCount={0} />
      )}
    </div>
  );
}
