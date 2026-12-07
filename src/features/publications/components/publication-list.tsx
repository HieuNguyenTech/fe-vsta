'use client';

import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { interpolate } from '@/i18n/format';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Icons } from '@/components/icons';
import { AlertModal } from '@/components/modal/alert-modal';
import { ListTable } from '@/components/data-table/list-table';
import { TablePagination } from '@/components/data-table/table-pagination';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { TableCell, TableRow } from '@/components/ui/table';
import { TableSearch } from '@/components/data-table/table-search';
import { useClampPage, useListParams } from '@/hooks/use-list-params';
import { publicationMutations, publicationQueries } from '../api/queries';
import type { Publication } from '../api/types';
import { PublicationCover } from './publication-cover';
import { PublicationFormDialog } from './publication-form-dialog';

export function PublicationList() {
  const { t } = useDashboardI18n();
  const list = useListParams();
  const publications = useQuery(publicationQueries.page(list.query));
  const items = publications.data?.data ?? [];
  useClampPage(
    list.query.page,
    publications.data?.meta.totalPages,
    publications.isPlaceholderData,
    list.setPage
  );

  return (
    <ListTable
      isLoading={publications.isPending}
      error={publications.error}
      isEmpty={items.length === 0}
      emptyText={list.query.search ? t.table.noResults : t.publications.empty}
      toolbar={
        <TableSearch
          placeholder={t.table.search}
          value={list.searchText}
          onChange={list.setSearch}
        />
      }
      columns={[
        { header: t.common.order, className: 'w-16' },
        { header: t.publications.cover, className: 'w-20' },
        { header: t.publications.name },
        { header: t.publications.kind },
        { header: t.publications.year, className: 'w-20' },
        { header: t.common.actions, className: 'w-24 text-right' }
      ]}
      pagination={
        <TablePagination
          {...list.pagination(publications.data?.meta)}
          label={t.gallery.pagination}
        />
      }
    >
      {items.map((publication) => (
        <PublicationRow key={publication.id} publication={publication} />
      ))}
    </ListTable>
  );
}

function PublicationRow({ publication }: { publication: Publication }) {
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const queryClient = useQueryClient();
  const { t } = useDashboardI18n();

  const deleteMutation = useMutation({
    ...publicationMutations.delete(),
    onSuccess: () => toast.success(t.publications.deleted),
    onError: (error) => toast.error(error.message),
    onSettled: () => {
      setDeleteOpen(false);
      return queryClient.invalidateQueries({
        queryKey: publicationQueries.all()
      });
    }
  });

  return (
    <TableRow>
      <TableCell>{publication.order}</TableCell>
      <TableCell>
        <PublicationCover
          url={publication.coverUrl}
          title={publication.title}
          kind={publication.kind}
          className='w-10 text-[10px]'
        />
      </TableCell>
      <TableCell className='font-medium'>
        {publication.title}
        {publication.pageCount && (
          <span className='text-muted-foreground block text-xs font-normal'>
            {interpolate(t.publications.pages, {
              count: publication.pageCount
            })}
          </span>
        )}
      </TableCell>
      <TableCell>
        <Badge variant='secondary'>{t.publications.kinds[publication.kind]}</Badge>
      </TableCell>
      <TableCell>{publication.year ?? '—'}</TableCell>
      <TableCell className='text-right whitespace-nowrap'>
        <Button
          variant='ghost'
          size='icon'
          aria-label={interpolate(t.publications.editLabel, {
            name: publication.title
          })}
          onClick={() => setEditOpen(true)}
        >
          <Icons.edit className='h-4 w-4' />
        </Button>
        <Button
          variant='ghost'
          size='icon'
          aria-label={interpolate(t.publications.deleteLabel, {
            name: publication.title
          })}
          onClick={() => setDeleteOpen(true)}
        >
          <Icons.trash className='h-4 w-4' />
        </Button>
        {/* Mounted on demand, so the form always starts from the latest data. */}
        {editOpen && (
          <PublicationFormDialog
            publication={publication}
            open={editOpen}
            onOpenChange={setEditOpen}
          />
        )}
        <AlertModal
          isOpen={deleteOpen}
          onClose={() => setDeleteOpen(false)}
          onConfirm={() => deleteMutation.mutate(publication.id)}
          loading={deleteMutation.isPending}
          title={t.publications.confirmDelete}
          description={t.common.irreversible}
          confirmLabel={t.common.delete}
        />
      </TableCell>
    </TableRow>
  );
}
