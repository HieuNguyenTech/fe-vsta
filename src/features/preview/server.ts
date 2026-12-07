// Server only: reads a record that may not be public yet, with the signed-in user's session.
import { cookies, headers } from 'next/headers';
import { backendFetch } from '@/features/auth/server/backend';
import { ACCESS_COOKIE } from '@/features/auth/server/cookies';
import type { BlogPost } from '@/features/blog/api/types';
import type { EventDetail } from '@/features/events/api/types';
import { CONTENT_KINDS, type ContentKind } from '@/features/my-content/kinds';
import type { ResearchProject } from '@/features/research/api/types';
import type { ApiResponse } from '@/lib/api-client';

export const PREVIEW_KINDS = ['blog', 'event', 'research'] as const;

export function isPreviewKind(value: string): value is ContentKind {
  return (PREVIEW_KINDS as readonly string[]).includes(value);
}

/** Where the office reads every record, drafts included. */
const MANAGE_PATHS: Record<ContentKind, string> = {
  blog: '/blog/manage/posts',
  event: '/events/manage',
  research: '/research/projects/manage'
};

type PreviewRecord = {
  blog: BlogPost;
  event: EventDetail;
  research: ResearchProject;
};

/**
 * The record as the office sees it, or else as its author sees it in the member portal: `null`
 * when the user may read neither.
 */
export async function getPreviewRecord<K extends ContentKind>(
  kind: K,
  id: string
): Promise<PreviewRecord[K] | null> {
  if (!/^[a-f\d]{24}$/i.test(id)) return null;
  const accessToken = (await cookies()).get(ACCESS_COOKIE)?.value;
  if (!accessToken) return null;
  const forwardedFor = (await headers()).get('x-forwarded-for');

  for (const base of [MANAGE_PATHS[kind], CONTENT_KINDS[kind].path]) {
    const response = await backendFetch(`${base}/${id}`, {
      accessToken,
      forwardedFor
    });
    if (response.ok) {
      return normalize(kind, ((await response.json()) as ApiResponse<PreviewRecord[K]>).data);
    }
    // Not allowed or not found there: the other place may still have it.
    if (![401, 403, 404].includes(response.status)) {
      throw new Error(`Cannot load the record (${response.status})`);
    }
  }
  return null;
}

const emptyText = { vi: '', en: '' };
const emptyList = { vi: [], en: [] };

/** The portal may leave out what only the office decides: the public pages expect it. */
function normalize<K extends ContentKind>(kind: K, record: PreviewRecord[K]): PreviewRecord[K] {
  if (kind !== 'blog') return record;
  const post = record as BlogPost;
  return {
    ...post,
    content: post.content ?? emptyText,
    description: post.description ?? emptyText,
    slug: post.slug ?? emptyText,
    tags: post.tags ?? emptyList,
    category: post.category ?? null,
    relatedPosts: post.relatedPosts ?? []
  } as PreviewRecord[K];
}
