'use client';

import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { interpolate } from '@/i18n/format';
import { useState } from 'react';
import Image from 'next/image';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Icons } from '@/components/icons';
import { Pager } from '@/components/pager/pager';
import { AlertModal } from '@/components/modal/alert-modal';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { galleryMutations, galleryQueries } from '../api/queries';
import type { GalleryImage } from '../api/types';
import { GALLERY_PAGE_SIZES, paginate } from '../pagination';
import { GalleryFormSheet } from './gallery-form-sheet';

export function GalleryGrid() {
  const { t } = useDashboardI18n();
  const images = useQuery(galleryQueries.list());
  const [requestedPage, setRequestedPage] = useState(1);
  const [limit, setLimit] = useState<number>(GALLERY_PAGE_SIZES[0]);

  if (images.isPending) return <Skeleton className='h-64 w-full' />;
  if (images.error) return <p role='alert'>{images.error.message}</p>;
  if (images.data.length === 0) {
    return (
      <p className='text-muted-foreground rounded-lg border p-8 text-center text-sm'>
        {t.gallery.empty}
      </p>
    );
  }

  // Deleting the last photo of the last page moves back to the new last page.
  const { page, items } = paginate(images.data, requestedPage, limit);

  return (
    <div>
      <ul className='grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4'>
        {items.map((image) => (
          <GalleryCard key={image.id} image={image} />
        ))}
      </ul>
      <Pager
        page={page}
        limit={limit}
        total={images.data.length}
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
          range: t.gallery.range,
          previous: t.gallery.previousPage,
          next: t.gallery.nextPage,
          pageOf: t.gallery.pageOf
        }}
      />
    </div>
  );
}

function GalleryCard({ image }: { image: GalleryImage }) {
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const queryClient = useQueryClient();
  const { t } = useDashboardI18n();
  const label = image.title || `#${image.order}`;

  const deleteMutation = useMutation({
    ...galleryMutations.delete(),
    onSuccess: () => toast.success(t.gallery.deleted),
    onError: (error) => toast.error(error.message),
    onSettled: () => {
      setDeleteOpen(false);
      return queryClient.invalidateQueries({ queryKey: galleryQueries.all() });
    }
  });

  return (
    <li className='bg-card overflow-hidden rounded-lg border'>
      <div className='bg-muted relative aspect-[4/3]'>
        <Image
          src={image.imageUrl}
          alt={label}
          fill
          sizes='(min-width: 1280px) 25vw, (min-width: 768px) 33vw, 50vw'
          loading='lazy'
          className='object-cover'
        />
      </div>
      <div className='flex items-center justify-between gap-2 p-2'>
        <p className='min-w-0 truncate text-sm'>
          <span className='text-muted-foreground mr-1 text-xs'>#{image.order}</span>
          {image.title}
        </p>
        <div className='flex shrink-0'>
          <Button
            variant='ghost'
            size='icon'
            aria-label={interpolate(t.gallery.editLabel, { name: label })}
            onClick={() => setEditOpen(true)}
          >
            <Icons.edit className='h-4 w-4' />
          </Button>
          <Button
            variant='ghost'
            size='icon'
            aria-label={interpolate(t.gallery.deleteLabel, { name: label })}
            onClick={() => setDeleteOpen(true)}
          >
            <Icons.trash className='h-4 w-4' />
          </Button>
        </div>
      </div>
      {image.description && (
        <p className='text-muted-foreground line-clamp-2 px-2 pb-2 text-xs'>{image.description}</p>
      )}
      {/* Mounted on demand, so the form always starts from the latest data. */}
      {editOpen && <GalleryFormSheet image={image} open={editOpen} onOpenChange={setEditOpen} />}
      <AlertModal
        isOpen={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={() => deleteMutation.mutate(image.id)}
        loading={deleteMutation.isPending}
        title={t.gallery.confirmDelete}
        description={t.common.irreversible}
        confirmLabel={t.common.delete}
      />
    </li>
  );
}
