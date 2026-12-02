import type { PublicationKind } from '../kinds';

export type Publication = {
  id: string;
  slug: string;
  title: string;
  kind: PublicationKind;
  year: number | null;
  pageCount: number | null;
  description: string;
  about: string;
  coverUrl: string;
  pdfUrl: string;
  stats: { value: string; label: string }[];
  chapters: { title: string; page: number }[];
  excerpts: { label: string; text: string }[];
  /** Ids of the publications offered as related reading. */
  related: string[];
  order: number;
};

export type PublicationPayload = Omit<Publication, 'id' | 'slug'>;
