import { cache } from 'react';
import { backendFetch } from '@/features/auth/server/backend';
import type { ApiResponse } from '@/lib/api-client';

export type PublicBranch = {
  id: string;
  name: string;
  status: 'active' | 'inactive';
  scope?: string;
  phone?: string;
  email?: string;
  description?: string;
  memberCount: number;
  leader?: { name: string };
  deputies?: { name: string }[];
};

export type PublicBranchMember = {
  id: string;
  name: string;
  province?: string;
  activity?: { vi: string; en: string };
  branches?: string[];
  joinedYear?: number;
};

export const getPublicBranches = cache(async (): Promise<PublicBranch[]> => {
  const response = await backendFetch('/branches/public');
  if (!response.ok) throw new Error(`Cannot load the public branch network (${response.status})`);
  return ((await response.json()) as ApiResponse<PublicBranch[]>).data;
});

export const getPublicBranch = cache(async (id: string) => {
  if (!/^[a-f\d]{24}$/i.test(id)) return null;
  const response = await backendFetch(`/branches/public/${id}?page=1&limit=100`);
  if (response.status === 404) {
    // Keep the detail page usable while an older CMS instance has only the list endpoint.
    const listResponse = await backendFetch('/branches/public');
    if (!listResponse.ok) return null;
    const payload = (await listResponse.json()) as ApiResponse<PublicBranch[]> | PublicBranch[];
    const branches = 'data' in payload ? payload.data : payload;
    const branch = branches.find((item) => item.id === id);
    return branch ? { branch, members: [] } : null;
  }
  if (!response.ok) throw new Error(`Cannot load the public branch (${response.status})`);
  const payload = (await response.json()) as
    | ApiResponse<{ branch: PublicBranch; members: PublicBranchMember[] }>
    | { branch: PublicBranch; members: PublicBranchMember[] };
  return 'data' in payload ? payload.data : payload;
});
