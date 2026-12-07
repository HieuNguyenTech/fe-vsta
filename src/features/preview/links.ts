import type { ApprovalType } from '@/features/approvals/api/types';
import type { ContentKind } from '@/features/my-content/kinds';
import type { Locale } from '@/i18n/config';

const KIND_OF_APPROVAL: Partial<Record<ApprovalType, ContentKind>> = {
  blog: 'blog',
  event: 'event',
  research: 'research'
};

/** The page that shows a record as visitors will see it, public or not. */
export function previewHref(kind: ContentKind, id: string, locale: Locale) {
  return `/${locale}/preview/${kind}/${id}`;
}

/** `undefined` for a request whose record has no public page to preview. */
export function approvalPreviewHref(type: ApprovalType, id: string, locale: Locale) {
  const kind = KIND_OF_APPROVAL[type];
  return kind && previewHref(kind, id, locale);
}
