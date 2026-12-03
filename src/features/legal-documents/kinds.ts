/** The same lists as the backend. */
export const LEGAL_DOCUMENT_TYPES = [
  'law',
  'decree',
  'circular',
  'decision',
  'resolution',
  'other'
] as const;
export type LegalDocumentType = (typeof LEGAL_DOCUMENT_TYPES)[number];

export const LEGAL_DOCUMENT_STATUSES = ['effective', 'pending', 'expired'] as const;
export type LegalDocumentStatus = (typeof LEGAL_DOCUMENT_STATUSES)[number];
