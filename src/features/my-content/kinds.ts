import type { ApprovalType } from '@/features/approvals/api/types';

export type ContentKind = 'blog' | 'event' | 'research';

export const CONTENT_KINDS: Record<
  ContentKind,
  {
    path: string;
    approval: ApprovalType;
    /** Where the editor pages are. Research is edited in a dialog instead. */
    pages?: string;
    /** Decided by the office: the backend refuses them from a member. */
    officeFields: string[];
  }
> = {
  blog: {
    path: '/member-portal/blog-posts',
    approval: 'blog',
    pages: '/portal/blog',
    officeFields: ['categoryId', 'status', 'relatedPostIds']
  },
  event: {
    path: '/member-portal/events',
    approval: 'event',
    pages: '/portal/events',
    officeFields: ['status']
  },
  research: {
    path: '/member-portal/research-projects',
    approval: 'research',
    officeFields: ['isPublished', 'related']
  }
};

export function omitOfficeFields(kind: ContentKind, values: object) {
  const { officeFields } = CONTENT_KINDS[kind];
  return Object.fromEntries(Object.entries(values).filter(([key]) => !officeFields.includes(key)));
}
