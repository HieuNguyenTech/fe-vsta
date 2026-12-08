import type { RecordSchedule } from '@/features/publishing/api/types';
import type { RecordApproval } from '@/features/approvals/api/types';
import type { Locale } from '@/i18n/config';

export type LocalizedText = Record<Locale, string>;
export type LocalizedList = Record<Locale, string[]>;

export type BlogPostStatus = 'draft' | 'published';

export type BlogCategory = {
  id: string;
  name: LocalizedText;
  slug: LocalizedText;
  description: LocalizedText;
  order: number;
};

export type BlogCategoryPayload = Omit<BlogCategory, 'id'>;

/** A post in a list, without its content. */
export type BlogPostSummary = RecordApproval & {
  id: string;
  /** The planned publishing, from the list only. */
  schedule?: RecordSchedule | null;
  categoryId: string;
  status: BlogPostStatus;
  title: LocalizedText;
  slug: LocalizedText;
  description: LocalizedText;
  tags: LocalizedList;
  coverImageUrl: string;
  featuredImageUrl: string;
  createdAt: string;
  updatedAt: string;
};

export type BlogPost = BlogPostSummary & {
  content: LocalizedText;
  /** `null` when the category no longer exists. */
  category: BlogCategory | null;
  relatedPostIds: string[];
  relatedPosts: BlogPostSummary[];
  seoImageUrl: string;
  seoTitle: LocalizedText;
  seoDescription: LocalizedText;
  seoKeywords: LocalizedList;
};

export type BlogPostPayload = Omit<
  BlogPost,
  'id' | 'createdAt' | 'updatedAt' | 'category' | 'relatedPosts'
>;

export type BlogPostFilters = {
  page: number;
  limit: number;
  status?: BlogPostStatus;
  categoryId?: string;
  search?: string;
};

/** A post added from a spreadsheet: no related posts or other images. */
export type BlogPostImportPayload = Pick<
  BlogPostPayload,
  | 'categoryId'
  | 'status'
  | 'title'
  | 'slug'
  | 'description'
  | 'content'
  | 'tags'
  | 'coverImageUrl'
  | 'seoTitle'
  | 'seoDescription'
  | 'seoKeywords'
>;

export type BlogPostImportResult = {
  created: number;
  /** `row` counts the posts sent from 1. */
  failed: { row: number; title: string; message: string }[];
};
