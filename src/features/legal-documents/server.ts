import { cache } from 'react';
import { backendFetch } from '@/features/auth/server/backend';
import type { ApiResponse } from '@/lib/api-client';
import { withFileType } from '@/lib/file-type-server';
import type { LegalDocument } from './api/types';

const withFileTypes = async (item: LegalDocument): Promise<LegalDocument> => ({
  ...item,
  pdfUrl: await withFileType(item.pdfUrl),
  wordUrl: await withFileType(item.wordUrl)
});

export const getPublicLegalDocuments = cache(async (): Promise<LegalDocument[]> => {
  const response = await backendFetch('/legal/documents');
  if (!response.ok) throw new Error(`Cannot load the legal documents (${response.status})`);
  const { data } = (await response.json()) as ApiResponse<LegalDocument[]>;
  return Promise.all(data.map(withFileTypes));
});

export const getPublicLegalDocument = cache(async (slug: string) => {
  if (!/^[a-z0-9-]{1,100}$/.test(slug)) return null;
  const response = await backendFetch(`/legal/documents/slug/${slug}`);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Cannot load the legal document (${response.status})`);
  return withFileTypes(((await response.json()) as ApiResponse<LegalDocument>).data);
});
