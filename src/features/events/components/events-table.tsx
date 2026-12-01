'use client';

import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { parseAsInteger, parseAsString, parseAsStringLiteral, useQueryStates } from 'nuqs';
import { toast } from 'sonner';
import { DataTable } from '@/components/data-table/data-table';
import { DataTableSkeleton } from '@/components/data-table/data-table-skeleton';
import { Icons } from '@/components/icons';
import { AlertModal } from '@/components/modal/alert-modal';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { LoadingButton } from '@/components/ui/loading-button';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { useAuth } from '@/features/auth/components/auth-provider';
import { PERMISSIONS } from '@/features/auth/permissions';
import { useDataTable } from '@/hooks/use-data-table';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { interpolate } from '@/i18n/format';
import { ApiError } from '@/lib/api-client';
import type { DataTableFeatures } from '@/lib/data-table-features';
import { eventCategoryQueries, eventMutations, eventQueries } from '../api/queries';
import type { EventStatus, EventSummary } from '../api/types';
import { formatStart, formatTimeRange } from '../utils/format';

const ALL = 'all';
const STATUSES = ['draft', 'published'] as const;
/** The backend rejects larger pages. */
const MAX_PAGE_SIZE = 100;

export function EventsTable() {
  const { locale, t } = useDashboardI18n();
  // Content is shown in the dashboard's language first.
  const other = locale === 'vi' ? 'en' : 'vi';
  const [params, setParams] = useQueryStates({
    page: parseAsInteger.withDefault(1),
    perPage: parseAsInteger.withDefault(10),
    status: parseAsStringLiteral(STATUSES),
    categoryId: parseAsString
  });
  const events = useQuery(
    eventQueries.list({
      page: Math.max(params.page, 1),
      limit: Math.min(Math.max(params.perPage, 1), MAX_PAGE_SIZE),
      status: params.status ?? undefined,
      categoryId: params.categoryId ?? undefined
    })
  );
  const categories = useQuery(eventCategoryQueries.list());

  const columns = useMemo<ColumnDef<DataTableFeatures, EventSummary>[]>(
    () => [
      {
        id: 'title',
        header: t.events.event,
        cell: ({ row: { original: event } }) => (
          <div className='flex min-w-72 items-center gap-3'>
            {event.coverImageUrl ? (
              <Image
                src={event.coverImageUrl}
                alt=''
                width={96}
                height={54}
                unoptimized
                className='bg-muted aspect-video w-24 shrink-0 rounded-md object-cover'
              />
            ) : (
              <span className='bg-muted flex aspect-video w-24 shrink-0 items-center justify-center rounded-md'>
                <Icons.calendar className='text-muted-foreground size-5' />
              </span>
            )}
            <div className='flex flex-col whitespace-normal'>
              <Link
                href={`/dashboard/events/${event.id}`}
                className='line-clamp-2 font-medium hover:underline'
              >
                {event.title[locale]}
              </Link>
              <span className='text-muted-foreground line-clamp-1 text-xs'>
                {event.title[other]}
              </span>
            </div>
          </div>
        )
      },
      {
        id: 'time',
        header: t.events.time,
        cell: ({ row: { original: event } }) => (
          <div className='flex flex-col'>
            <span>{formatStart(event.startAt, locale)}</span>
            <span className='text-muted-foreground text-xs'>
              {formatTimeRange(event.startAt, event.endAt, locale)}
            </span>
          </div>
        )
      },
      {
        id: 'category',
        header: t.events.category,
        cell: ({ row }) =>
          categories.data?.find((category) => category.id === row.original.categoryId)?.name[
            locale
          ] ?? '—'
      },
      {
        id: 'status',
        header: t.common.status,
        cell: ({ row }) => (
          <div className='flex flex-col items-start gap-1'>
            <Badge variant={row.original.status === 'published' ? 'default' : 'secondary'}>
              {t.events.status[row.original.status]}
            </Badge>
            {row.original.registrationOpen && (
              <Badge variant='outline'>{t.events.registrationOpen}</Badge>
            )}
          </div>
        )
      },
      {
        id: 'actions',
        header: () => <span className='sr-only'>{t.common.actions}</span>,
        cell: ({ row }) => <EventActions event={row.original} />
      }
    ],
    [categories.data, locale, other, t]
  );

  const { table } = useDataTable({
    data: events.data?.data ?? [],
    columns,
    pageCount: events.data?.meta.totalPages ?? -1,
    getRowId: (event) => event.id,
    shallow: true,
    initialState: { columnPinning: { start: [], end: ['actions'] } }
  });

  // Removing the only event of the last page would otherwise leave an empty page behind.
  const totalPages = events.data?.meta.totalPages;
  const isPastEnd = !events.isPlaceholderData && !!totalPages && params.page > totalPages;
  useEffect(() => {
    if (isPastEnd) void setParams({ page: totalPages });
  }, [isPastEnd, totalPages, setParams]);

  const statusItems = [
    { value: ALL, label: t.events.allStatuses },
    ...Object.entries(t.events.status).map(([value, label]) => ({ value, label }))
  ];
  const categoryItems = [
    { value: ALL, label: t.events.allCategories },
    ...(categories.data ?? []).map((category) => ({
      value: category.id,
      label: category.name[locale]
    }))
  ];

  return (
    <div className='flex flex-1 flex-col gap-4'>
      <div className='flex flex-wrap gap-2'>
        <FilterSelect
          label={t.events.filterByStatus}
          items={statusItems}
          value={params.status ?? ALL}
          onChange={(value) =>
            void setParams({ status: value === ALL ? null : (value as EventStatus), page: 1 })
          }
        />
        <FilterSelect
          label={t.events.filterByCategory}
          items={categoryItems}
          value={params.categoryId ?? ALL}
          onChange={(value) =>
            void setParams({ categoryId: value === ALL ? null : value, page: 1 })
          }
        />
      </div>
      {events.error ? (
        <p role='alert'>{events.error.message}</p>
      ) : !events.data ? (
        <DataTableSkeleton columnCount={5} rowCount={10} filterCount={0} />
      ) : (
        <DataTable table={table} />
      )}
    </div>
  );
}

function FilterSelect({
  label,
  items,
  value,
  onChange
}: {
  label: string;
  items: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <Select items={items} value={value} onValueChange={(next) => onChange(next ?? ALL)}>
      <SelectTrigger aria-label={label} className='min-w-44'>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}

function EventActions({ event }: { event: EventSummary }) {
  const [deleteOpen, setDeleteOpen] = useState(false);
  const queryClient = useQueryClient();
  const { can } = useAuth();
  const { locale, t } = useDashboardI18n();
  const title = event.title[locale];
  const isPublished = event.status === 'published';
  const statusLabel = isPublished ? t.events.unpublish : t.events.publish;
  const refresh = () => queryClient.invalidateQueries({ queryKey: eventQueries.all() });
  const statusMutation = useMutation({
    ...eventMutations.setStatus(),
    onSuccess: (_, { status }) =>
      toast.success(status === 'published' ? t.events.published : t.events.unpublished),
    onError: (error) => toast.error(error.message),
    onSettled: refresh
  });
  const deleteMutation = useMutation({
    ...eventMutations.delete(),
    onSuccess: () => toast.success(t.events.deleted),
    // The only conflict of a deletion is an event that still has registrations.
    onError: (error) =>
      toast.error(
        error instanceof ApiError && error.status === 409
          ? t.events.hasRegistrations
          : error.message
      ),
    onSettled: () => {
      setDeleteOpen(false);
      return refresh();
    }
  });

  return (
    <div className='flex items-center justify-end gap-1'>
      <LoadingButton
        variant='outline'
        size='sm'
        // As wide for both labels, so the buttons line up down the column.
        className='min-w-32'
        aria-label={`${statusLabel}: ${title}`}
        loading={statusMutation.isPending}
        onClick={() =>
          statusMutation.mutate({ id: event.id, status: isPublished ? 'draft' : 'published' })
        }
      >
        {isPublished ? (
          <Icons.undo className='mr-1 h-4 w-4' />
        ) : (
          <Icons.send className='mr-1 h-4 w-4' />
        )}
        {statusLabel}
      </LoadingButton>
      {can(PERMISSIONS.eventRegistrationRead) && (
        <Link
          href={`/dashboard/events/${event.id}/registrations`}
          aria-label={interpolate(t.events.viewRegistrations, { name: title })}
          title={t.events.registrations}
          className={buttonVariants({ variant: 'ghost', size: 'icon' })}
        >
          <Icons.teams className='h-4 w-4' />
        </Link>
      )}
      <Link
        href={`/dashboard/events/${event.id}`}
        aria-label={interpolate(t.common.editItem, { name: title })}
        className={buttonVariants({ variant: 'ghost', size: 'icon' })}
      >
        <Icons.edit className='h-4 w-4' />
      </Link>
      <Button
        variant='ghost'
        size='icon'
        aria-label={interpolate(t.common.deleteItem, { name: title })}
        onClick={() => setDeleteOpen(true)}
      >
        <Icons.trash className='h-4 w-4' />
      </Button>
      <AlertModal
        isOpen={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={() => deleteMutation.mutate(event.id)}
        loading={deleteMutation.isPending}
        title={interpolate(t.common.confirmDelete, { name: title })}
        description={t.events.deleteHint}
        confirmLabel={t.common.delete}
      />
    </div>
  );
}
