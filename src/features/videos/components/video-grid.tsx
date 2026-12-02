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
import { GALLERY_PAGE_SIZES, paginate } from '@/features/gallery/pagination';
import { videoMutations, videoQueries } from '../api/queries';
import type { Video } from '../api/types';
import { VideoFormSheet } from './video-form-sheet';
import { VideoThumbnail } from './video-thumbnail';

export function VideoGrid() {
  const { t } = useDashboardI18n();
  const videos = useQuery(videoQueries.list());
  const [requestedPage, setRequestedPage] = useState(1);
  const [limit, setLimit] = useState<number>(GALLERY_PAGE_SIZES[0]);

  if (videos.isPending) return <Skeleton className='h-64 w-full' />;
  if (videos.error) return <p role='alert'>{videos.error.message}</p>;
  if (videos.data.length === 0) {
    return (
      <p className='text-muted-foreground rounded-lg border p-8 text-center text-sm'>
        {t.videos.empty}
      </p>
    );
  }

  // Deleting the last video of the last page moves back to the new last page.
  const { page, items } = paginate(videos.data, requestedPage, limit);

  return (
    <div>
      <ul className='grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4'>
        {items.map((video) => (
          <VideoCard key={video.id} video={video} />
        ))}
      </ul>
      <Pager
        page={page}
        limit={limit}
        total={videos.data.length}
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
          range: t.videos.range,
          previous: t.gallery.previousPage,
          next: t.gallery.nextPage,
          pageOf: t.gallery.pageOf
        }}
      />
    </div>
  );
}

function VideoCard({ video }: { video: Video }) {
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const queryClient = useQueryClient();
  const { t } = useDashboardI18n();

  const deleteMutation = useMutation({
    ...videoMutations.delete(),
    onSuccess: () => toast.success(t.videos.deleted),
    onError: (error) => toast.error(error.message),
    onSettled: () => {
      setDeleteOpen(false);
      return queryClient.invalidateQueries({ queryKey: videoQueries.all() });
    }
  });

  return (
    <li className='bg-card overflow-hidden rounded-lg border'>
      <a href={video.videoUrl} target='_blank' rel='noreferrer' className='block'>
        <VideoThumbnail url={video.videoUrl} title={video.title} duration={video.duration} />
      </a>
      <div className='flex items-center justify-between gap-2 p-2'>
        <p className='min-w-0 truncate text-sm'>
          <span className='text-muted-foreground mr-1 text-xs'>#{video.order}</span>
          {video.title}
        </p>
        <div className='flex shrink-0'>
          <Button
            variant='ghost'
            size='icon'
            aria-label={interpolate(t.videos.editLabel, { name: video.title })}
            onClick={() => setEditOpen(true)}
          >
            <Icons.edit className='h-4 w-4' />
          </Button>
          <Button
            variant='ghost'
            size='icon'
            aria-label={interpolate(t.videos.deleteLabel, { name: video.title })}
            onClick={() => setDeleteOpen(true)}
          >
            <Icons.trash className='h-4 w-4' />
          </Button>
        </div>
      </div>
      <p className='px-2 pb-1'>
        <Badge variant='secondary'>{t.videos.types[video.type]}</Badge>
      </p>
      {video.description && (
        <p className='text-muted-foreground line-clamp-2 px-2 pb-2 text-xs'>{video.description}</p>
      )}
      {/* Mounted on demand, so the form always starts from the latest data. */}
      {editOpen && <VideoFormSheet video={video} open={editOpen} onOpenChange={setEditOpen} />}
      <AlertModal
        isOpen={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={() => deleteMutation.mutate(video.id)}
        loading={deleteMutation.isPending}
        title={t.videos.confirmDelete}
        description={t.common.irreversible}
        confirmLabel={t.common.delete}
      />
    </li>
  );
}
