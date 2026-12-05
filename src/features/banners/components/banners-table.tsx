'use client';

import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { interpolate } from '@/i18n/format';
import { useEffect, useState, type DragEvent } from 'react';
import Image from 'next/image';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Icons } from '@/components/icons';
import { AlertModal } from '@/components/modal/alert-modal';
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
import { bannerMutations, bannerQueries } from '../api/queries';
import type { Banner } from '../api/types';
import { BannerFormDialog } from './banner-form-dialog';

export function BannersTable() {
  const { t } = useDashboardI18n();
  const banners = useQuery(bannerQueries.list());
  const [orderedBanners, setOrderedBanners] = useState<Banner[]>([]);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const reorderMutation = useMutation({
    ...bannerMutations.reorder(),
    onSuccess: () => toast.success(t.banners.reordered),
    onError: (error) => {
      toast.error(error.message);
      void queryClient.invalidateQueries({ queryKey: bannerQueries.all() });
    }
  });

  useEffect(() => {
    if (banners.data) setOrderedBanners([...banners.data].sort((a, b) => a.order - b.order));
  }, [banners.data]);

  if (banners.isPending) return <Skeleton className='h-64 w-full' />;
  if (banners.error) return <p role='alert'>{banners.error.message}</p>;

  return (
    <div className='overflow-x-auto rounded-lg border'>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className='w-20'>{t.common.order}</TableHead>
            <TableHead className='w-48'>{t.banners.image}</TableHead>
            <TableHead>{t.banners.heading}</TableHead>
            <TableHead>{t.banners.imageUrl}</TableHead>
            <TableHead className='w-24 text-right'>{t.common.actions}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {banners.data.length === 0 && (
            <TableRow>
              <TableCell colSpan={5} className='text-muted-foreground h-24 text-center'>
                {t.banners.empty}
              </TableCell>
            </TableRow>
          )}
          {orderedBanners.map((banner, index) => (
            <BannerRow
              key={banner.id}
              banner={{ ...banner, order: index + 1 }}
              onDragStart={() => setDraggedId(banner.id)}
              onDragOver={(event) => event.preventDefault()}
              onDrop={() => {
                if (!draggedId || draggedId === banner.id) return;
                const next = [...orderedBanners];
                const from = next.findIndex((item) => item.id === draggedId);
                const to = next.findIndex((item) => item.id === banner.id);
                const [moved] = next.splice(from, 1);
                next.splice(to, 0, moved);
                const normalized = next.map((item, itemIndex) => ({ ...item, order: itemIndex }));
                setOrderedBanners(normalized);
                setDraggedId(null);
                queryClient.setQueryData(bannerQueries.all(), normalized);
                reorderMutation.mutate(normalized);
              }}
            />
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function BannerRow({
  banner,
  onDragStart,
  onDragOver,
  onDrop
}: {
  banner: Banner;
  onDragStart: () => void;
  onDragOver: (event: DragEvent<HTMLTableRowElement>) => void;
  onDrop: () => void;
}) {
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const queryClient = useQueryClient();
  const { locale, t } = useDashboardI18n();

  const deleteMutation = useMutation({
    ...bannerMutations.delete(),
    onSuccess: () => toast.success(t.banners.deleted),
    onError: (error) => toast.error(error.message),
    onSettled: () => {
      setDeleteOpen(false);
      return queryClient.invalidateQueries({ queryKey: bannerQueries.all() });
    }
  });

  return (
    <TableRow draggable onDragStart={onDragStart} onDragOver={onDragOver} onDrop={onDrop}>
      <TableCell>
        <Button
          variant='ghost'
          size='icon'
          className='cursor-grab active:cursor-grabbing'
          aria-label={t.banners.dragToReorder}
        >
          <Icons.gripVertical className='text-muted-foreground h-4 w-4' />
        </Button>
        {banner.order}
      </TableCell>
      <TableCell>
        <Image
          src={banner.imageUrl}
          alt={interpolate(t.banners.imageAlt, { order: banner.order })}
          width={160}
          height={80}
          loading='lazy'
          className='bg-muted h-20 w-40 rounded-md object-cover'
        />
      </TableCell>
      <TableCell className='min-w-48 whitespace-pre-line'>
        {banner.title?.[locale] || <span className='text-muted-foreground'>—</span>}
      </TableCell>
      <TableCell>
        <a
          href={banner.imageUrl}
          target='_blank'
          rel='noreferrer'
          className='text-muted-foreground text-xs break-all hover:underline'
        >
          {banner.imageUrl}
        </a>
      </TableCell>
      <TableCell className='text-right whitespace-nowrap'>
        <Button
          variant='ghost'
          size='icon'
          aria-label={interpolate(t.banners.editLabel, { order: banner.order })}
          onClick={() => setEditOpen(true)}
        >
          <Icons.edit className='h-4 w-4' />
        </Button>
        <Button
          variant='ghost'
          size='icon'
          aria-label={interpolate(t.banners.deleteLabel, { order: banner.order })}
          onClick={() => setDeleteOpen(true)}
        >
          <Icons.trash className='h-4 w-4' />
        </Button>
        {/* Mounted on demand, so the form always starts from the latest data. */}
        {editOpen && (
          <BannerFormDialog banner={banner} open={editOpen} onOpenChange={setEditOpen} />
        )}
        <AlertModal
          isOpen={deleteOpen}
          onClose={() => setDeleteOpen(false)}
          onConfirm={() => deleteMutation.mutate(banner.id)}
          loading={deleteMutation.isPending}
          title={t.banners.confirmDelete}
          description={t.common.irreversible}
          confirmLabel={t.common.delete}
        />
      </TableCell>
    </TableRow>
  );
}
