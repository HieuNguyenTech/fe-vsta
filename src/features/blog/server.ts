// Server only: reads published posts for the public website.
import { headers } from 'next/headers';
import { cache } from 'react';
import { backendFetch } from '@/features/auth/server/backend';
import type { Locale } from '@/i18n/config';
import type { ApiResponse, PaginatedResponse } from '@/lib/api-client';
import type { BlogCategory, BlogPost, BlogPostSummary } from './api/types';

export const POSTS_PER_PAGE = 10;

async function read(path: string) {
  // Forwarded so the backend can rate limit per visitor, not per web server.
  const forwardedFor = (await headers()).get('x-forwarded-for');
  return backendFetch(path, { forwardedFor });
}

/**
 * The category shown in the science section ("Báo cáo, bài viết KHCN") instead of the news.
 * The backend creates it with this id, which never changes.
 */
export const SCIENCE_ARTICLES_CATEGORY_ID = '000000000000000000000002';

const getAllCategories = cache(async (): Promise<BlogCategory[]> => {
  const response = await read('/blog/categories');
  if (!response.ok) throw new Error(`Cannot load the blog categories (${response.status})`);
  return ((await response.json()) as ApiResponse<BlogCategory[]>).data;
});

/** The categories of the news section. Throws when the backend cannot answer. */
export const getPublicCategories = cache(async (): Promise<BlogCategory[]> =>
  (await getAllCategories()).filter((item) => item.id !== SCIENCE_ARTICLES_CATEGORY_ID)
);

/** The category of the science section; `null` when the backend has not created it. */
export async function getScienceArticlesCategory() {
  return (
    (await getAllCategories()).find((item) => item.id === SCIENCE_ARTICLES_CATEGORY_ID) ?? null
  );
}

/** For the menu, which must not break every page: empty when the backend cannot answer. */
export async function getNewsPages() {
  try {
    const categories = await getPublicCategories();
    return categories.map(({ name, slug }) => ({ name, slug }));
  } catch (error) {
    console.error(error);
    return [];
  }
}

export async function getPublishedPosts(query: {
  page: number;
  categoryId?: string;
  tag?: string;
  search?: string;
  limit?: number;
}) {
  const params = new URLSearchParams({
    page: String(query.page),
    limit: String(query.limit ?? POSTS_PER_PAGE)
  });
  if (query.search) params.set('search', query.search);
  if (query.categoryId) params.set('categoryId', query.categoryId);
  if (query.tag) params.set('tag', query.tag);
  const response = await read(`/blog/posts?${params}`);
  if (!response.ok) throw new Error(`Cannot load the blog posts (${response.status})`);
  return (await response.json()) as PaginatedResponse<BlogPostSummary>;
}

/** `null` when no published post has this slug. */
export const getPublishedPost = cache(
  async (locale: Locale, slug: string): Promise<BlogPost | null> => {
    const response = await read(`/blog/posts/by-slug/${locale}/${encodeURIComponent(slug)}`);
    if (response.status === 404) return null;
    if (!response.ok) throw new Error(`Cannot load the blog post (${response.status})`);
    return ((await response.json()) as ApiResponse<BlogPost>).data;
  }
);
