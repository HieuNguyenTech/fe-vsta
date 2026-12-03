'use client';

import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { interpolate } from '@/i18n/format';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Icons } from '@/components/icons';
import { AlertModal } from '@/components/modal/alert-modal';
import { Pager } from '@/components/pager/pager';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import { GALLERY_PAGE_SIZES, paginate } from '@/features/gallery/pagination';
import { legalDocumentMutations, legalDocumentQueries } from '../api/queries';
import type { LegalDocument } from '../api/types';
import { LegalDocumentFormDialog } from './legal-document-form-dialog';

export function LegalDocumentList() {
  const { t } = useDashboardI18n();
  const documents = useQuery(legalDocumentQueries.list());
  const [requestedPage, setRequestedPage] = useState(1);
  const [limit, setLimit] = useState<number>(GALLERY_PAGE_SIZES[0]);

  if (documents.isPending) return <Skeleton className='h-64 w-full' />;
  if (documents.error) return <p role='alert'>{documents.error.message}</p>;
  if (documents.data.length === 0) {
    return (
      <p className='text-muted-foreground rounded-lg border p-8 text-center text-sm'>
        {t.legalDocuments.empty}
      </p>
    );
  }

  // Deleting the last row of the last page moves back to the new last page.
  const { page, items } = paginate(documents.data, requestedPage, limit);

  return (
    <div>
      <div className='overflow-x-auto rounded-lg border'>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t.legalDocuments.name}</TableHead>
              <TableHead>{t.legalDocuments.number}</TableHead>
              <TableHead>{t.legalDocuments.type}</TableHead>
              <TableHead>{t.legalDocuments.status}</TableHead>
              <TableHead className='w-24 text-right'>{t.common.actions}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((document) => (
              <LegalDocumentRow key={document.id} document={document} />
            ))}
          </TableBody>
        </Table>
      </div>
      <Pager
        page={page}
        limit={limit}
        total={documents.data.length}
        count={items.length}
        sizes={GALLERY_PAGE_SIZES}
        onPageChange={setRequestedPage}
        onSizeChange={(size) => {
          setLimit(size);
          setRequestedPage(1);
        }}
        labels={{
          pagination: t.gallery.pagination,
          pageSize: t.gallery.pageSize,
          perPage: t.gallery.perPage,
          range: t.legalDocuments.range,
          previous: t.gallery.previousPage,
          next: t.gallery.nextPage,
          pageOf: t.gallery.pageOf
        }}
      />
    </div>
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
