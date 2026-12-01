import { apiClient, type ApiResponse, type PaginatedResponse } from '@/lib/api-client';
import { uploadImage } from '@/lib/upload-image';
import type {
  BlogCategory,
  BlogCategoryPayload,
  BlogPost,
  BlogPostFilters,
  BlogPostPayload,
  BlogPostStatus,
  BlogPostSummary
} from './types';

const CATEGORIES = '/blog/categories';
const POSTS = '/blog/posts';
/** Reads posts in every status, drafts included. */
const MANAGE_POSTS = '/blog/manage/posts';

export function getBlogPosts({ page, limit, status, categoryId }: BlogPostFilters) {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (status) params.set('status', status);
  if (categoryId) params.set('categoryId', categoryId);
  return apiClient<PaginatedResponse<BlogPostSummary>>(`${MANAGE_POSTS}?${params}`);
}

export async function getBlogPost(id: string) {
  const path = `${MANAGE_POSTS}/${encodeURIComponent(id)}`;
  return (await apiClient<ApiResponse<BlogPost>>(path)).data;
}

export function createBlogPost(payload: BlogPostPayload) {
  return apiClient(POSTS, { method: 'POST', body: JSON.stringify(payload) });
}

export function updateBlogPost(id: string, payload: BlogPostPayload) {
  return apiClient(`${POSTS}/${id}`, { method: 'PATCH', body: JSON.stringify(payload) });
}

/**
 * Publishes or unpublishes several posts. The backend changes one post per request, so they are
 * sent in turn and one failure does not stop the others.
 */
export async function setBlogPostsStatus(ids: string[], status: BlogPostStatus) {
  const failed: { id: string; message: string }[] = [];
  for (const id of ids) {
    try {
      await apiClient(`${POSTS}/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
    } catch (error) {
      failed.push({ id, message: error instanceof Error ? error.message : String(error) });
    }
  }
  return { updated: ids.length - failed.length, failed };
}

export function deleteBlogPost(id: string) {
  return apiClient(`${POSTS}/${id}`, { method: 'DELETE' });
}

export function uploadBlogImage(file: File) {
  return uploadImage(file, 'blog');
}

export async function getBlogCategories() {
  return (await apiClient<ApiResponse<BlogCategory[]>>(CATEGORIES)).data;
}

export function createBlogCategory(payload: BlogCategoryPayload) {
  return apiClient(CATEGORIES, { method: 'POST', body: JSON.stringify(payload) });
}

export function updateBlogCategory(id: string, payload: BlogCategoryPayload) {
  return apiClient(`${CATEGORIES}/${id}`, { method: 'PATCH', body: JSON.stringify(payload) });
}

export function deleteBlogCategory(id: string) {
  return apiClient(`${CATEGORIES}/${id}`, { method: 'DELETE' });
}
