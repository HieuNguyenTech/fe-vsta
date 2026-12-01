'use client';

import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { parseAsInteger, parseAsStringLiteral, useQueryStates } from 'nuqs';
import { toast } from 'sonner';
import { DataTable } from '@/components/data-table/data-table';
import { DataTableSkeleton } from '@/components/data-table/data-table-skeleton';
import { Icons } from '@/components/icons';
import { AlertModal } from '@/components/modal/alert-modal';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { LoadingButton } from '@/components/ui/loading-button';
import { useAuth } from '@/features/auth/components/auth-provider';
import { PERMISSIONS } from '@/features/auth/permissions';
import { useDataTable } from '@/hooks/use-data-table';
import { LOCALE_TAGS } from '@/i18n/config';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { interpolate } from '@/i18n/format';
import { ApiError } from '@/lib/api-client';
import type { DataTableFeatures } from '@/lib/data-table-features';
import { eventMutations, eventQueries } from '../api/queries';
import { REGISTRATION_STATUSES, type EventRegistration } from '../api/types';

/** The backend rejects larger pages. */
const MAX_PAGE_SIZE = 100;

export function RegistrationsTable({ eventId }: { eventId: string }) {
  const { locale, t } = useDashboardI18n();
  const { can } = useAuth();
  const canManage = can(PERMISSIONS.eventRegistrationManage);
  const [params, setParams] = useQueryStates({
    page: parseAsInteger.withDefault(1),
    perPage: parseAsInteger.withDefault(10),
    status: parseAsStringLiteral(REGISTRATION_STATUSES)
  });
  const registrations = useQuery(
    eventQueries.registrations(eventId, {
      page: Math.max(params.page, 1),
      limit: Math.min(Math.max(params.perPage, 1), MAX_PAGE_SIZE),
      status: params.status ?? undefined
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

  if (registrations.error) return <p role='alert'>{registrations.error.message}</p>;

  return (
    <div className='flex flex-1 flex-col gap-4'>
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
      {registrations.data ? (
        <DataTable table={table} />
      ) : (
        <DataTableSkeleton columnCount={6} rowCount={10} filterCount={0} />
      )}
    </div>
  );
}

function RegistrationActions({ registration }: { registration: EventRegistration }) {
  const [confirm, setConfirm] = useState<'cancel' | 'delete' | null>(null);
  const queryClient = useQueryClient();
  const { t } = useDashboardI18n();
  const { id, eventId, name } = registration;
  const isRegistered = registration.status === 'registered';
  // The seats left of the event change too.
  const refresh = () => {
    setConfirm(null);
    return queryClient.invalidateQueries({ queryKey: eventQueries.all() });
  };
  const statusMutation = useMutation({
    ...eventMutations.setRegistrationStatus(),
    onSuccess: (_, { status }) =>
      toast.success(status === 'cancelled' ? t.registrations.cancelled : t.registrations.restored),
    // A restored registration needs seats, and the only one of its email.
    onError: (error) =>
      toast.error(
        error instanceof ApiError && error.status === 409
          ? t.registrations.restoreFailed
          : error.message
      ),
    onSettled: refresh
  });
  const deleteMutation = useMutation({
    ...eventMutations.deleteRegistration(),
    onSuccess: () => toast.success(t.registrations.deleted),
    onError: (error) => toast.error(error.message),
    onSettled: refresh
  });

  return (
    <div className='flex items-center justify-end gap-1'>
      <LoadingButton
        variant='outline'
        size='sm'
        className='min-w-32'
        aria-label={`${isRegistered ? t.registrations.cancel : t.registrations.restore}: ${name}`}
        loading={statusMutation.isPending}
        onClick={() =>
          isRegistered
            ? setConfirm('cancel')
            : statusMutation.mutate({ eventId, id, status: 'registered' })
        }
      >
        {isRegistered ? t.registrations.cancel : t.registrations.restore}
      </LoadingButton>
      <Button
        variant='ghost'
        size='icon'
        aria-label={interpolate(t.common.deleteItem, { name })}
        onClick={() => setConfirm('delete')}
      >
        <Icons.trash className='h-4 w-4' />
      </Button>
      <AlertModal
        isOpen={confirm === 'cancel'}
        onClose={() => setConfirm(null)}
        onConfirm={() => statusMutation.mutate({ eventId, id, status: 'cancelled' })}
        loading={statusMutation.isPending}
        title={interpolate(t.registrations.confirmCancel, { name })}
        description={t.registrations.confirmCancelHint}
        confirmLabel={t.registrations.cancel}
      />
      <AlertModal
        isOpen={confirm === 'delete'}
        onClose={() => setConfirm(null)}
        onConfirm={() => deleteMutation.mutate({ eventId, id })}
        loading={deleteMutation.isPending}
        title={interpolate(t.common.confirmDelete, { name })}
        description={t.common.irreversible}
        confirmLabel={t.common.delete}
      />
    </div>
  );
}
