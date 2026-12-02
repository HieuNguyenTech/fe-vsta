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
import { publicationMutations, publicationQueries } from '../api/queries';
import type { Publication } from '../api/types';
import { PublicationCover } from './publication-cover';
import { PublicationFormDialog } from './publication-form-dialog';

export function PublicationList() {
  const { t } = useDashboardI18n();
  const publications = useQuery(publicationQueries.list());
  const [requestedPage, setRequestedPage] = useState(1);
  const [limit, setLimit] = useState<number>(GALLERY_PAGE_SIZES[0]);

  if (publications.isPending) return <Skeleton className='h-64 w-full' />;
  if (publications.error) return <p role='alert'>{publications.error.message}</p>;
  if (publications.data.length === 0) {
    return (
      <p className='text-muted-foreground rounded-lg border p-8 text-center text-sm'>
        {t.publications.empty}
      </p>
    );
  }

  // Deleting the last row of the last page moves back to the new last page.
  const { page, items } = paginate(publications.data, requestedPage, limit);

  return (
    <div>
      <div className='overflow-x-auto rounded-lg border'>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className='w-16'>{t.common.order}</TableHead>
              <TableHead className='w-20'>{t.publications.cover}</TableHead>
              <TableHead>{t.publications.name}</TableHead>
              <TableHead>{t.publications.kind}</TableHead>
              <TableHead className='w-20'>{t.publications.year}</TableHead>
              <TableHead className='w-24 text-right'>{t.common.actions}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((publication) => (
              <PublicationRow key={publication.id} publication={publication} />
            ))}
          </TableBody>
        </Table>
      </div>
      <Pager
        page={page}
        limit={limit}
        total={publications.data.length}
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
          range: t.publications.range,
          previous: t.gallery.previousPage,
          next: t.gallery.nextPage,
          pageOf: t.gallery.pageOf
        }}
      />
    </div>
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
      return queryClient.invalidateQueries({ queryKey: publicationQueries.all() });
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
            {interpolate(t.publications.pages, { count: publication.pageCount })}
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
          aria-label={interpolate(t.publications.editLabel, { name: publication.title })}
          onClick={() => setEditOpen(true)}
        >
          <Icons.edit className='h-4 w-4' />
        </Button>
        <Button
          variant='ghost'
          size='icon'
          aria-label={interpolate(t.publications.deleteLabel, { name: publication.title })}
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
