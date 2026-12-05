'use client';

import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { parseAsInteger, parseAsString, useQueryStates } from 'nuqs';
import { toast } from 'sonner';
import { DataTable } from '@/components/data-table/data-table';
import { DataTableSkeleton } from '@/components/data-table/data-table-skeleton';
import { Icons } from '@/components/icons';
import { AlertModal } from '@/components/modal/alert-modal';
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
import { subscriberMutations, subscriberQueries } from '../api/subscriber-queries';
import type { NewsletterSubscriber } from '../api/types';
import { formatDateTime } from '../utils';

/** The backend rejects larger pages. */
const MAX_PAGE_SIZE = 100;
/** The backend rejects a longer search. */
const MAX_SEARCH_LENGTH = 100;

export function SubscribersTable() {
  const { locale, t } = useDashboardI18n();
  const { can } = useAuth();
  const canManage = can(PERMISSIONS.contactManage);
  const [deleting, setDeleting] = useState<NewsletterSubscriber | null>(null);
  const [params, setParams] = useQueryStates({
    page: parseAsInteger.withDefault(1),
    perPage: parseAsInteger.withDefault(10),
    search: parseAsString.withDefault('')
  });
  const search = useDebounce(params.search, 300);
  const { data, error, isPlaceholderData } = useQuery(
    subscriberQueries.list({
      page: Math.max(params.page, 1),
      limit: Math.min(Math.max(params.perPage, 1), MAX_PAGE_SIZE),
      search: search.trim().slice(0, MAX_SEARCH_LENGTH) || undefined
    })
  );

  const columns = useMemo<ColumnDef<DataTableFeatures, NewsletterSubscriber>[]>(
    () => [
      {
        id: 'email',
        header: t.contacts.email,
        size: 320,
        enableSorting: false,
        cell: ({ row }) => (
          <a
            href={`mailto:${row.original.email}`}
            className='block truncate font-medium hover:underline'
            title={row.original.email}
          >
            {row.original.email}
          </a>
        )
      },
      {
        id: 'createdAt',
        header: t.contacts.newsletter.subscribedAt,
        size: 180,
        enableSorting: false,
        cell: ({ row }) => formatDateTime(row.original.createdAt, LOCALE_TAGS[locale])
      },
      ...(canManage
        ? [
            {
              id: 'actions',
              header: () => <span className='sr-only'>{t.common.actions}</span>,
              size: 60,
              enableSorting: false,
              cell: ({ row }) => (
                <div className='flex justify-end'>
                  <Button
                    variant='ghost'
                    size='icon'
                    title={t.common.delete}
                    aria-label={`${t.common.delete}: ${row.original.email}`}
                    onClick={() => setDeleting(row.original)}
                  >
                    <Icons.trash aria-hidden className='size-4' />
                  </Button>
                </div>
              )
            } satisfies ColumnDef<DataTableFeatures, NewsletterSubscriber>
          ]
        : [])
    ],
    [canManage, locale, t]
  );

  const { table } = useDataTable({
    data: data?.data ?? [],
    columns,
    pageCount: data?.meta.totalPages ?? -1,
    getRowId: (subscriber) => subscriber.id,
    shallow: true,
    initialState: { columnPinning: { start: [], end: ['actions'] } }
  });

  // A deletion can leave the last page empty.
  const totalPages = data?.meta.totalPages;
  const isPastEnd = !isPlaceholderData && !!totalPages && params.page > totalPages;
  useEffect(() => {
    if (isPastEnd) void setParams({ page: totalPages });
  }, [isPastEnd, totalPages, setParams]);

  const queryClient = useQueryClient();
  const remove = useMutation({
    ...subscriberMutations.delete(),
    onSuccess: () => {
      toast.success(t.contacts.newsletter.deleted);
      setDeleting(null);
    },
    onError: (error) => toast.error(error.message),
    onSettled: () => queryClient.invalidateQueries({ queryKey: subscriberQueries.all() })
  });

  return (
    <div className='flex flex-1 flex-col gap-4'>
      <div className='flex flex-wrap items-center justify-between gap-2'>
        <Input
          type='search'
          aria-label={t.contacts.newsletter.search}
          placeholder={t.contacts.newsletter.search}
          maxLength={MAX_SEARCH_LENGTH}
          className='w-full sm:max-w-sm'
          value={params.search}
          onChange={(e) => void setParams({ search: e.target.value || null, page: 1 })}
        />
        {data && (
          <span role='status' className='text-muted-foreground text-sm'>
            {interpolate(t.contacts.newsletter.total, { count: data.meta.total })}
          </span>
        )}
      </div>
      {error ? (
        <p role='alert'>{error.message}</p>
      ) : data ? (
        <DataTable table={table} className='[&_table]:table-fixed' />
      ) : (
        <DataTableSkeleton columnCount={columns.length} rowCount={10} filterCount={0} />
      )}
      {deleting && (
        <AlertModal
          isOpen
          onClose={() => setDeleting(null)}
          onConfirm={() => remove.mutate(deleting.id)}
          loading={remove.isPending}
          title={interpolate(t.common.confirmDelete, { name: deleting.email })}
          description={t.common.irreversible}
          confirmLabel={t.common.delete}
        />
      )}
    </div>
  );
}
