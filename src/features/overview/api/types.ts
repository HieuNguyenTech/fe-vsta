import type { ApprovalType } from '@/features/approvals/api/types';
import type { MemberField, MemberStatus } from '@/features/members/api/types';

/** `month` is `YYYY-MM`, in Vietnam time. */
export type MonthCount = { month: string; total: number };

export type RecentApplication = {
  id: string;
  name: string;
  email: string;
  status: MemberStatus;
  createdAt: string;
};

export type MemberReport = {
  total: number;
  newThisMonth: number;
  newLastMonth: number;
  pending: number;
  applications: MonthCount[];
  approvals: MonthCount[];
  byField: { field: MemberField | null; total: number }[];
  recent: RecentApplication[];
};

/** A section is `null` when the user may not read it. */
export type DashboardReport = {
  members: MemberReport | null;
  approvals: {
    total: number;
    byType: Partial<Record<ApprovalType, number>>;
  } | null;
  contacts: { new: number } | null;
  content: { posts: MonthCount[] | null; events: MonthCount[] | null };
};
