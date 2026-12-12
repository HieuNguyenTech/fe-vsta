// Server only: the figures and lists of the home page.
import { cache } from 'react';
import { backendFetch } from '@/features/auth/server/backend';
import type { Banner } from '@/features/banners/api/types';
import type { Logo } from '@/features/logos/api/types';
import type { ApiResponse } from '@/lib/api-client';
import { getPublicBranches } from '@/features/branches/server';
import { getPublicGallery } from '@/features/gallery/server';
import { getPublicLegalDocuments } from '@/features/legal-documents/server';
import { getMemberDirectory } from '@/features/members/server';
import { getPublicPublications } from '@/features/publications/server';
import { getPublicResearchProjects } from '@/features/research/server';
import { searchVarieties, type LookupFilters } from '@/features/varieties/server';
import { getPublicVideos } from '@/features/videos/server';

/**
 * `null` when the backend cannot answer, so one failing part does not take the home page down.
 * Fetched once per request, however many sections ask.
 */
function optional<T>(read: () => Promise<T>) {
  return cache(async (): Promise<T | null> => {
    try {
      return await read();
    } catch (error) {
      console.error(error);
      return null;
    }
  });
}

async function readList<T>(path: string) {
  const response = await backendFetch(path);
  if (!response.ok) throw new Error(`Cannot load ${path} (${response.status})`);
  return ((await response.json()) as ApiResponse<T[]>).data;
}

export const getHomeBanners = optional(() => readList<Banner>('/association/banners'));
export const getHomeLogos = optional(() => readList<Logo>('/association/logos?kind=carousel'));
export const getHomeLinkLogos = optional(() => readList<Logo>('/association/logos?kind=link'));

/** The members shown on the home page are drawn from the largest page of the directory. */
const MEMBER_POOL = 48;

export const getHomeMembers = optional(() => getMemberDirectory(1, undefined, MEMBER_POOL));
export const getHomeBranches = optional(getPublicBranches);
export const getHomeLegalDocuments = optional(getPublicLegalDocuments);
export const getHomeResearchProjects = optional(getPublicResearchProjects);
export const getHomeGallery = optional(getPublicGallery);
export const getHomeVideos = optional(getPublicVideos);
export const getHomePublications = optional(getPublicPublications);

async function countVarieties(filters: Omit<LookupFilters, 'page' | 'limit'> = {}) {
  return (await searchVarieties({ ...filters, page: 1, limit: 1 })).meta.total;
}

export const getVarietyTotal = optional(() => countVarieties());
export const getRecognisedTotal = optional(() => countVarieties({ form: 'recognised' }));
export const getSelfDeclaredTotal = optional(() => countVarieties({ form: 'self_declared' }));
export const getProtectedTotal = optional(() => countVarieties({ form: 'protected' }));
export const getExpiredTotal = optional(() => countVarieties({ validity: 'expired' }));
