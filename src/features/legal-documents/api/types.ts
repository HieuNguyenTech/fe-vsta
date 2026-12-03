import type { LegalDocumentStatus, LegalDocumentType } from '../kinds';

export type LegalDocument = {
  id: string;
  slug: string;
  title: string;
  number: string;
  type: LegalDocumentType;
  status: LegalDocumentStatus;
  issuer: string;
  /** `YYYY-MM-DD` */
  issuedDate: string | null;
  effectiveDate: string | null;
  scope: string;
  outline: { label: string; title: string }[];
  pdfUrl: string;
  wordUrl: string;
  /** Ids of the documents kept in this system. */
  related: string[];
  /** Links to documents kept elsewhere. */
  references: { title: string; url: string }[];
};

export type LegalDocumentPayload = Omit<LegalDocument, 'id' | 'slug'>;
