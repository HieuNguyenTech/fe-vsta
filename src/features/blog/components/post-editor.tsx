'use client';

import { useQuery } from '@tanstack/react-query';
import { Skeleton } from '@/components/ui/skeleton';
import { blogPostQueries } from '../api/queries';
import { PostForm } from './post-form';

/** Loads the post before the form is created, which reads its values only once. */
export function PostEditor({ id }: { id: string }) {
  const post = useQuery(blogPostQueries.detail(id));

  if (post.data) return <PostForm key={post.data.id} post={post.data} />;
  if (post.error) return <p role='alert'>{post.error.message}</p>;
  return <Skeleton className='h-[60vh] w-full' />;
}
