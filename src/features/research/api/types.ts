import type { LocalizedText } from '@/features/members/api/types';
import type { ResearchApprovalStatus, ResearchProjectStatus } from '../kinds';

export type ResearchProject = {
  id: string;
  slug: string;
  code: string;
  title: LocalizedText;
  status: ResearchProjectStatus;
  field: LocalizedText;
  leader: string;
  hostOrganization: LocalizedText;
  startYear: number | null;
  endYear: number | null;
  objective: LocalizedText;
  contents: LocalizedText[];
  progress: { year: number; title: LocalizedText; status: ResearchProjectStatus }[];
  pdfUrl: string;
  /** Ids of the projects kept in this system. */
  related: string[];
  isPublished: boolean;
  approvalStatus: ResearchApprovalStatus;
  approvalNote: string;
  approvedAt: string | null;
  updatedAt: string | null;
};

/** What an editor sends: the review is never part of it. */
export type ResearchProjectPayload = Omit<
  ResearchProject,
  'id' | 'slug' | 'approvalStatus' | 'approvalNote' | 'approvedAt' | 'updatedAt'
>;

export type ResearchReviewPayload = {
  approvalStatus: ResearchApprovalStatus;
  approvalNote?: string;
};
