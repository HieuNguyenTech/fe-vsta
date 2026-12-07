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
import { legalDocumentMutations, legalDocumentQueries } from '../api/queries';
import type { LegalDocument } from '../api/types';
import { LegalDocumentFormDialog } from './legal-document-form-dialog';

export function LegalDocumentList() {
  const { t } = useDashboardI18n();
  const list = useListParams();
  const documents = useQuery(legalDocumentQueries.page(list.query));
  const items = documents.data?.data ?? [];
  useClampPage(
    list.query.page,
    documents.data?.meta.totalPages,
    documents.isPlaceholderData,
    list.setPage
  );

  return (
    <ListTable
      isLoading={documents.isPending}
      error={documents.error}
      isEmpty={items.length === 0}
      emptyText={list.query.search ? t.table.noResults : t.legalDocuments.empty}
      toolbar={
        <TableSearch
          placeholder={t.table.search}
          value={list.searchText}
          onChange={list.setSearch}
        />
      }
      columns={[
        { header: t.legalDocuments.name },
        { header: t.legalDocuments.number },
        { header: t.legalDocuments.type },
        { header: t.legalDocuments.status },
        { header: t.common.actions, className: 'w-24 text-right' }
      ]}
      pagination={
        <TablePagination {...list.pagination(documents.data?.meta)} label={t.gallery.pagination} />
      }
    >
      {items.map((document) => (
        <LegalDocumentRow key={document.id} document={document} />
      ))}
    </ListTable>
  );
}

function LegalDocumentRow({ document }: { document: LegalDocument }) {
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const queryClient = useQueryClient();
  const { t } = useDashboardI18n();

  const deleteMutation = useMutation({
    ...legalDocumentMutations.delete(),
    onSuccess: () => toast.success(t.legalDocuments.deleted),
    onError: (error) => toast.error(error.message),
    onSettled: () => {
      setDeleteOpen(false);
      return queryClient.invalidateQueries({
        queryKey: legalDocumentQueries.all()
      });
    }
  });

  return (
    <TableRow>
      <TableCell className='font-medium'>
        {document.title}
        <span className='text-muted-foreground block text-xs font-normal'>{document.issuer}</span>
      </TableCell>
      <TableCell>{document.number || '—'}</TableCell>
      <TableCell>
        <Badge variant='secondary'>{t.legalDocuments.types[document.type]}</Badge>
      </TableCell>
      <TableCell>
        <Badge variant={document.status === 'effective' ? 'default' : 'outline'}>
          {t.legalDocuments.statuses[document.status]}
        </Badge>
      </TableCell>
      <TableCell className='text-right whitespace-nowrap'>
        <Button
          variant='ghost'
          size='icon'
          aria-label={interpolate(t.legalDocuments.editLabel, {
            name: document.title
          })}
          onClick={() => setEditOpen(true)}
        >
          <Icons.edit className='h-4 w-4' />
        </Button>
        <Button
          variant='ghost'
          size='icon'
          aria-label={interpolate(t.legalDocuments.deleteLabel, {
            name: document.title
          })}
          onClick={() => setDeleteOpen(true)}
        >
          <Icons.trash className='h-4 w-4' />
        </Button>
        {/* Mounted on demand, so the form always starts from the latest data. */}
        {editOpen && (
          <LegalDocumentFormDialog document={document} open={editOpen} onOpenChange={setEditOpen} />
        )}
        <AlertModal
          isOpen={deleteOpen}
          onClose={() => setDeleteOpen(false)}
          onConfirm={() => deleteMutation.mutate(document.id)}
          loading={deleteMutation.isPending}
          title={t.legalDocuments.confirmDelete}
          description={t.common.irreversible}
          confirmLabel={t.common.delete}
        />
      </TableCell>
    </TableRow>
  );
}
