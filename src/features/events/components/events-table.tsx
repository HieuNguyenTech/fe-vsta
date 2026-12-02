'use client';

import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { parseAsInteger, parseAsStringLiteral, useQueryStates } from 'nuqs';
import { toast } from 'sonner';
import { DataTable } from '@/components/data-table/data-table';
import { DataTableSkeleton } from '@/components/data-table/data-table-skeleton';
import { DataTableViewOptions } from '@/components/data-table/data-table-view-options';
import { Icons } from '@/components/icons';
import { AlertModal } from '@/components/modal/alert-modal';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { Spinner } from '@/components/ui/spinner';
import { Switch } from '@/components/ui/switch';
import { useAuth } from '@/features/auth/components/auth-provider';
import { PERMISSIONS } from '@/features/auth/permissions';
import { useDataTable } from '@/hooks/use-data-table';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { interpolate } from '@/i18n/format';
import { ApiError } from '@/lib/api-client';
import type { DataTableFeatures } from '@/lib/data-table-features';
import { cn } from '@/lib/utils';
import { eventMutations, eventQueries } from '../api/queries';
import type { EventStatus, EventSummary } from '../api/types';
import { formatStart } from '../utils/format';
import { ALL, FilterSelect } from './filter-select';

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
    status: parseAsStringLiteral(STATUSES)
  });
  const events = useQuery(
    eventQueries.list({
      page: Math.max(params.page, 1),
      limit: Math.min(Math.max(params.perPage, 1), MAX_PAGE_SIZE),
      status: params.status ?? undefined
    })
  );

  const columns = useMemo<ColumnDef<DataTableFeatures, EventSummary>[]>(() => {
    // One piece of information per column. `meta.label` names the column in the view options.
    const textColumn = (
      id: string,
      label: string,
      size: number,
      value: (event: EventSummary) => string
    ): ColumnDef<DataTableFeatures, EventSummary> => ({
      id,
      accessorFn: value,
      header: label,
      meta: { label },
      size,
      cell: ({ row }) => {
        const text = value(row.original);
        return (
          <span className='line-clamp-2 whitespace-normal' title={text || undefined}>
            {text || '—'}
          </span>
        );
      }
    });

    return [
      {
        id: 'cover',
        accessorFn: (event) => event.coverImageUrl,
        header: t.events.cover,
        meta: { label: t.events.cover },
        size: 128,
        cell: ({ row: { original: event } }) =>
          event.coverImageUrl ? (
            <Image
              src={event.coverImageUrl}
              alt=''
              width={96}
              height={54}
              unoptimized
              className='bg-muted aspect-video w-24 rounded-md object-cover'
            />
          ) : (
            <span className='bg-muted flex aspect-video w-24 items-center justify-center rounded-md'>
              <Icons.calendar className='text-muted-foreground size-5' />
            </span>
          )
      },
      {
        id: 'title',
        accessorFn: (event) => event.title[locale],
        header: t.events.event,
        meta: { label: t.events.event },
        size: 280,
        enableHiding: false,
        cell: ({ row: { original: event } }) => (
          <Link
            href={`/dashboard/events/${event.id}`}
            className='line-clamp-2 font-medium whitespace-normal hover:underline'
          >
            {event.title[locale]}
          </Link>
        )
      },
      {
        id: 'status',
        accessorFn: (event) => event.status,
        header: t.common.status,
        meta: { label: t.common.status },
        size: 170,
        cell: ({ row }) => <EventStatusSwitch event={row.original} />
      },
      textColumn('startAt', t.events.startAt, 180, (event) => formatStart(event.startAt, locale)),
      textColumn('endAt', t.events.endAt, 180, (event) => formatStart(event.endAt, locale)),
      textColumn('venue', t.events.venue, 240, (event) => event.venue[locale]),
      textColumn('city', t.events.city, 150, (event) => event.city[locale]),
      {
        id: 'registration',
        accessorFn: (event) => event.registrationOpen,
        header: t.events.registration,
        meta: { label: t.events.registration },
        size: 150,
        cell: ({ row }) => (
          <Badge variant={row.original.registrationOpen ? 'outline' : 'secondary'}>
            {row.original.registrationOpen
              ? t.events.registrationOpen
              : t.events.registrationClosed}
          </Badge>
        )
      },
      textColumn('description', t.events.summary, 300, (event) => event.description[locale]),
      textColumn('translatedTitle', t.events.translatedTitle, 260, (event) => event.title[other]),
      textColumn('createdAt', t.events.createdAt, 180, (event) =>
        formatStart(event.createdAt, locale)
      ),
      textColumn('updatedAt', t.events.updatedAt, 180, (event) =>
        formatStart(event.updatedAt, locale)
      ),
      {
        id: 'actions',
        header: () => <span className='sr-only'>{t.common.actions}</span>,
        size: 64,
        cell: ({ row }) => <EventActions event={row.original} />
      }
    ];
  }, [locale, other, t]);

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
        <DataTableViewOptions table={table} />
      </div>
      {events.error ? (
        <p role='alert'>{events.error.message}</p>
      ) : !events.data ? (
        <DataTableSkeleton columnCount={8} rowCount={10} filterCount={0} />
      ) : (
        <DataTable table={table} />
      )}
    </div>
  );
}

/** Publishes the event when switched on, and moves it back to draft when switched off. */
function EventStatusSwitch({ event }: { event: EventSummary }) {
  const queryClient = useQueryClient();
  const { locale, t } = useDashboardI18n();
  const statusMutation = useMutation({
    ...eventMutations.setStatus(),
    onSuccess: (_, { status }) =>
      toast.success(status === 'published' ? t.events.published : t.events.unpublished),
    onError: (error) => toast.error(error.message),
    onSettled: () => queryClient.invalidateQueries({ queryKey: eventQueries.all() })
  });
  // Shows the requested status while saving; a failure falls back to the saved one.
  const status = statusMutation.isPending ? statusMutation.variables.status : event.status;

  return (
    <div className='flex items-center gap-2'>
      <Switch
        aria-label={`${t.events.publish}: ${event.title[locale]}`}
        checked={status === 'published'}
        disabled={statusMutation.isPending}
        onCheckedChange={(checked) =>
          statusMutation.mutate({ id: event.id, status: checked ? 'published' : 'draft' })
        }
      />
      <span className={cn('text-sm', status === 'draft' && 'text-muted-foreground')}>
        {t.events.status[status]}
      </span>
      {statusMutation.isPending && <Spinner />}
    </div>
  );
}

function EventActions({ event }: { event: EventSummary }) {
  const [deleteOpen, setDeleteOpen] = useState(false);
  const queryClient = useQueryClient();
  const { can } = useAuth();
  const { locale, t } = useDashboardI18n();
  const title = event.title[locale];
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
      return queryClient.invalidateQueries({ queryKey: eventQueries.all() });
    }
  });

  return (
    <div className='flex justify-end'>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger
          render={
            <Button variant='ghost' size='icon' aria-label={`${t.common.openMenu}: ${title}`} />
          }
        >
          <Icons.ellipsis className='h-4 w-4' />
        </DropdownMenuTrigger>
        <DropdownMenuContent align='end' className='w-52'>
          <DropdownMenuGroup>
            {can(PERMISSIONS.eventRegistrationRead) && (
              <DropdownMenuItem
                render={
                  <Link
                    href={`/dashboard/events/${event.id}/registrations`}
                    aria-label={t.events.registrations}
                  />
                }
              >
                <Icons.teams className='mr-2 h-4 w-4' /> {t.events.registrations}
              </DropdownMenuItem>
            )}
            <DropdownMenuItem
              render={
                <Link href={`/dashboard/events/${event.id}`} aria-label={t.events.editEvent} />
              }
            >
              <Icons.edit className='mr-2 h-4 w-4' /> {t.events.editEvent}
            </DropdownMenuItem>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuItem variant='destructive' onClick={() => setDeleteOpen(true)}>
              <Icons.trash className='mr-2 h-4 w-4' /> {t.common.delete}
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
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
