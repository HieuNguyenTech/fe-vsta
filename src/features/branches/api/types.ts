import type { ApplicantType } from '@/features/members/api/types';

export const BRANCH_STATUSES = ['active', 'inactive'] as const;
export type BranchStatus = (typeof BRANCH_STATUSES)[number];

/** The head or a deputy head: picked among the members, or typed in. */
export type BranchOfficer = {
  /** Absent for a person who was typed in. */
  memberId?: string;
  name: string;
  phone?: string;
  email?: string;
};

/** A branch of the association. */
export type Branch = {
  id: string;
  name: string;
  status: BranchStatus;
  /** The head of the branch. */
  leader?: BranchOfficer;
  deputies: BranchOfficer[];
  /** The area and the fields the branch works in. */
  scope?: string;
  phone?: string;
  email?: string;
  description?: string;
  /** Approved members only. */
  memberCount: number;
  createdAt: string;
  updatedAt: string;
};

export type BranchOfficerPayload = {
  memberId?: string;
  name: string;
  phone: string;
  email: string;
};

/** An empty optional field erases what was saved. */
export type BranchPayload = {
  name: string;
  status: BranchStatus;
  /** `null` leaves the branch without a head. */
  leader: BranchOfficerPayload | null;
  deputies: BranchOfficerPayload[];
  scope: string;
  phone: string;
  email: string;
  description: string;
};

export type BranchMember = {
  id: string;
  applicantType: ApplicantType;
  name: string;
  email: string;
  phone: string;
  province?: string;
  /** The branches the member is in now. */
  branches?: string[];
};

export type BranchMemberFilters = { page: number; limit: number; search?: string };

/** How many members the backend accepts in one request. */
export const MAX_BRANCH_ASSIGNMENT = 100;

/** The same limit as the backend. */
export const MAX_BRANCH_DEPUTIES = 10;
