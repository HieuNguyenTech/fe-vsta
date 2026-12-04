'use client';

import { useQuery } from '@tanstack/react-query';
import { Skeleton } from '@/components/ui/skeleton';
import type { BlogPost } from '@/features/blog/api/types';
import { PostForm } from '@/features/blog/components/post-form';
import type { EventDetail } from '@/features/events/api/types';
import { EventForm } from '@/features/events/components/event-form';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { myContentQueries } from '../api';

/** Loads the record before the form of the office is created, which reads its values only once. */
export function MyContentEditor({ kind, id }: { kind: 'blog' | 'event'; id: string }) {
  const { t } = useDashboardI18n();
  const { data, error } = useQuery(myContentQueries.detail(kind, id));

  if (error) return <p role='alert'>{error.message}</p>;
  if (!data) return <Skeleton className='h-[60vh] w-full' />;
  if (data.status === 'published') return <p role='alert'>{t.approvals.locked}</p>;
  return kind === 'blog' ? (
    <PostForm key={data.id} portal post={data as unknown as BlogPost} />
  ) : (
    <EventForm key={data.id} portal event={data as unknown as EventDetail} />
  );
}
