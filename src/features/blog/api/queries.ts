import { keepPreviousData, mutationOptions, queryOptions } from '@tanstack/react-query';
import {
  createBlogCategory,
  createBlogPost,
  deleteBlogCategory,
  deleteBlogPost,
  getBlogCategories,
  getBlogPost,
  getBlogPosts,
  setBlogPostsStatus,
  updateBlogCategory,
  updateBlogPost,
  uploadBlogImage
} from './service';
import type {
  BlogCategoryPayload,
  BlogPostFilters,
  BlogPostPayload,
  BlogPostStatus
} from './types';

export const blogPostQueries = {
  all: () => ['blog-posts'] as const,
  list: (filters: BlogPostFilters) =>
    queryOptions({
      queryKey: [...blogPostQueries.all(), 'list', filters] as const,
      queryFn: () => getBlogPosts(filters),
      placeholderData: keepPreviousData
    }),
  detail: (id: string) =>
    queryOptions({
      queryKey: [...blogPostQueries.all(), 'detail', id] as const,
      queryFn: () => getBlogPost(id),
      // The editor reads the post once, so it must never start from a cached copy.
      gcTime: 0,
      refetchOnWindowFocus: false
    })
};

export const blogPostMutations = {
  create: () => mutationOptions({ mutationFn: (data: BlogPostPayload) => createBlogPost(data) }),
  update: () =>
    mutationOptions({
      mutationFn: ({ id, values }: { id: string; values: BlogPostPayload }) =>
        updateBlogPost(id, values)
    }),
  delete: () => mutationOptions({ mutationFn: (id: string) => deleteBlogPost(id) }),
  setStatus: () =>
    mutationOptions({
      mutationFn: ({ ids, status }: { ids: string[]; status: BlogPostStatus }) =>
        setBlogPostsStatus(ids, status)
    }),
  uploadImage: () => mutationOptions({ mutationFn: (file: File) => uploadBlogImage(file) })
};

export const blogCategoryQueries = {
  all: () => ['blog-categories'] as const,
  list: () => queryOptions({ queryKey: blogCategoryQueries.all(), queryFn: getBlogCategories })
};

export const blogCategoryMutations = {
  create: () =>
    mutationOptions({ mutationFn: (data: BlogCategoryPayload) => createBlogCategory(data) }),
  update: () =>
    mutationOptions({
      mutationFn: ({ id, values }: { id: string; values: BlogCategoryPayload }) =>
        updateBlogCategory(id, values)
    }),
  delete: () => mutationOptions({ mutationFn: (id: string) => deleteBlogCategory(id) })
};
