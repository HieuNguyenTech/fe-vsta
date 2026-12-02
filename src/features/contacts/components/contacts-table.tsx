'use client';

import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { parseAsInteger, parseAsString, parseAsStringLiteral, useQueryStates } from 'nuqs';
import { DataTable } from '@/components/data-table/data-table';
import { DataTableSkeleton } from '@/components/data-table/data-table-skeleton';
import { Icons } from '@/components/icons';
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
import { contactQueries } from '../api/queries';
import { CONTACT_STATUSES, type Contact } from '../api/types';
import { formatDateTime } from '../utils';
import { ContactDeleteDialog } from './contact-delete-dialog';
import { ContactDetailSheet } from './contact-detail-sheet';
import { ContactReplyDialog } from './contact-reply-dialog';
import { ContactStatusControl } from './contact-status';

/** The backend rejects larger pages. */
const MAX_PAGE_SIZE = 100;
/** The backend rejects a longer search. */
const MAX_SEARCH_LENGTH = 100;

type RowDialog = { type: 'view' | 'reply' | 'delete'; contact: Contact };

/** One line, cut off when too long: the full text shows on hover. */
function TextCell({ value }: { value?: string }) {
  return (
    <span className='block truncate' title={value}>
      {value || '—'}
    </span>
  );
}

/** Up to two lines of a long text; the details show all of it. */
function LongTextCell({ value }: { value?: string }) {
  return (
    <span className='line-clamp-2 wrap-anywhere whitespace-normal' title={value}>
      {value || '—'}
    </span>
  );
}

export function ContactsTable() {
  const { locale, t } = useDashboardI18n();
  const { can } = useAuth();
  const canManage = can(PERMISSIONS.contactManage);
  const [dialog, setDialog] = useState<RowDialog | null>(null);
  const [params, setParams] = useQueryStates({
    page: parseAsInteger.withDefault(1),
    perPage: parseAsInteger.withDefault(10),
    status: parseAsStringLiteral(CONTACT_STATUSES),
    search: parseAsString.withDefault('')
  });
  const search = useDebounce(params.search, 300);
  const { data, error, isPlaceholderData } = useQuery(
    contactQueries.list({
      page: Math.max(params.page, 1),
      limit: Math.min(Math.max(params.perPage, 1), MAX_PAGE_SIZE),
      status: params.status ?? undefined,
      search: search.trim().slice(0, MAX_SEARCH_LENGTH) || undefined
    })
  );

  const columns = useMemo<ColumnDef<DataTableFeatures, Contact>[]>(
    () => [
      {
        id: 'name',
        header: t.contacts.name,
        size: 140,
        enableSorting: false,
        cell: ({ row }) => (
          <button
            type='button'
            className='block max-w-full truncate text-left font-medium hover:underline'
            title={row.original.name}
            onClick={() => setDialog({ type: 'view', contact: row.original })}
          >
            {row.original.name}
          </button>
        )
      },
      {
        id: 'company',
        header: t.contacts.company,
        size: 150,
        enableSorting: false,
        cell: ({ row }) => <TextCell value={row.original.company} />
      },
      {
        id: 'email',
        header: t.contacts.email,
        size: 190,
        enableSorting: false,
        cell: ({ row }) => (
          <a
            href={`mailto:${row.original.email}`}
            className='block truncate hover:underline'
            title={row.original.email}
          >
            {row.original.email}
          </a>
        )
      },
      {
        id: 'phone',
        header: t.contacts.phone,
        size: 120,
        enableSorting: false,
        cell: ({ row }) =>
          row.original.phone ? (
            <a href={`tel:${row.original.phone}`} className='block truncate hover:underline'>
              {row.original.phone}
            </a>
          ) : (
            '—'
          )
      },
      {
        id: 'subject',
        header: t.contacts.subject,
        size: 160,
        enableSorting: false,
        cell: ({ row }) => <TextCell value={row.original.subject} />
      },
      {
        id: 'message',
        header: t.contacts.message,
        size: 220,
        enableSorting: false,
        cell: ({ row }) => <LongTextCell value={row.original.message} />
      },
      {
        id: 'note',
        header: t.contacts.note,
        size: 150,
        enableSorting: false,
        cell: ({ row }) => <LongTextCell value={row.original.note} />
      },
      {
        id: 'status',
        header: t.common.status,
        size: 160,
        enableSorting: false,
        cell: ({ row }) => <ContactStatusControl contact={row.original} />
      },
      {
        id: 'replies',
        header: t.contacts.replyColumn,
        size: 90,
        enableSorting: false,
        cell: ({ row }) => row.original.replies?.length || '—'
      },
      {
        id: 'createdAt',
        header: t.contacts.createdAt,
        size: 130,
        enableSorting: false,
        cell: ({ row }) => formatDateTime(row.original.createdAt, LOCALE_TAGS[locale])
      },
      {
        id: 'actions',
        header: () => <span className='sr-only'>{t.common.actions}</span>,
        size: canManage ? 132 : 60,
        enableSorting: false,
        cell: ({ row }) => {
          const { name } = row.original;
          const actions = [
            { type: 'view', label: t.contacts.view, Icon: Icons.eye },
            ...(canManage
              ? ([
                  { type: 'reply', label: t.contacts.reply, Icon: Icons.send },
                  { type: 'delete', label: t.common.delete, Icon: Icons.trash }
                ] as const)
              : [])
          ] as const;

          return (
            <div className='flex items-center justify-end gap-1'>
              {actions.map(({ type, label, Icon }) => (
                <Button
                  key={type}
                  variant='ghost'
                  size='icon'
                  title={label}
                  aria-label={`${label}: ${name}`}
                  onClick={() => setDialog({ type, contact: row.original })}
                >
                  <Icon aria-hidden className='size-4' />
                </Button>
              ))}
            </div>
          );
        }
      }
    ],
    [canManage, locale, t]
  );

  const { table } = useDataTable({
    data: data?.data ?? [],
    columns,
    pageCount: data?.meta.totalPages ?? -1,
    getRowId: (contact) => contact.id,
    shallow: true,
    initialState: { columnPinning: { start: [], end: ['actions'] } }
  });

  // A deletion or a new status can leave the last page empty.
  const totalPages = data?.meta.totalPages;
  const isPastEnd = !isPlaceholderData && !!totalPages && params.page > totalPages;
  useEffect(() => {
    if (isPastEnd) void setParams({ page: totalPages });
  }, [isPastEnd, totalPages, setParams]);

  const close = () => setDialog(null);

  return (
    <div className='flex flex-1 flex-col gap-4'>
      <Input
        type='search'
        aria-label={t.contacts.search}
        placeholder={t.contacts.search}
        maxLength={MAX_SEARCH_LENGTH}
        className='w-full sm:max-w-sm'
        value={params.search}
        onChange={(e) => void setParams({ search: e.target.value || null, page: 1 })}
      />
      <div className='flex flex-wrap items-center justify-between gap-2'>
        <div role='group' aria-label={t.common.status} className='flex flex-wrap gap-2'>
          {[null, ...CONTACT_STATUSES].map((status) => (
            <Button
              key={status ?? 'all'}
              size='sm'
              variant={params.status === status ? 'default' : 'outline'}
              aria-pressed={params.status === status}
              // Another filter has other pages: start from the first one.
              onClick={() => void setParams({ status, page: 1 })}
            >
              {status ? t.contacts.statuses[status] : t.contacts.all}
            </Button>
          ))}
        </div>
        {data && (
          <span role='status' className='text-muted-foreground text-sm'>
            {interpolate(t.contacts.total, { count: data.meta.total })}
          </span>
        )}
      </div>
      {error ? (
        <p role='alert'>{error.message}</p>
      ) : data ? (
        // A fixed layout keeps the column sizes: a long text is cut off instead of widening them.
        <DataTable table={table} className='[&_table]:table-fixed' />
      ) : (
        <DataTableSkeleton columnCount={columns.length} rowCount={10} filterCount={0} />
      )}
      <ContactDetailSheet
        contactId={dialog?.type === 'view' ? dialog.contact.id : null}
        onClose={close}
      />
      {dialog?.type === 'reply' && <ContactReplyDialog contact={dialog.contact} onClose={close} />}
      {dialog?.type === 'delete' && (
        <ContactDeleteDialog contact={dialog.contact} onClose={close} />
      )}
    </div>
  );
}
