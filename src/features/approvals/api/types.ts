export const APPROVAL_TYPES = ['blog', 'event', 'research', 'product', 'branch_join'] as const;
export const APPROVAL_STATUSES = ['pending', 'approved', 'rejected', 'cancelled'] as const;

export type ApprovalType = (typeof APPROVAL_TYPES)[number];
export type ApprovalStatus = (typeof APPROVAL_STATUSES)[number];

/** One request of a member. */
export type Approval = {
  id: string;
  type: ApprovalType;
  /** The record to approve; for `branch_join`, the branch. */
  targetId: string;
  memberId: string;
  memberName: string;
  title: string;
  note: string;
  /** What the member said when taking it back. */
  withdrawNote?: string;
  status: ApprovalStatus;
  /** Why it was rejected. */
  reason: string;
  submittedAt: string;
  reviewedAt: string | null;
};

/** Sent with the posts and events that members wrote, in the lists of the office. */
export type RecordApproval = {
  approvalStatus?: 'draft' | 'pending' | 'approved' | 'rejected';
  approvalRequest?: Approval;
};

export type ApprovalFilters = {
  page: number;
  limit: number;
  status: ApprovalStatus;
  type?: ApprovalType;
  search?: string;
};

export type ApprovalDecision = { id: string; status: 'approved' | 'rejected'; reason?: string };

export type ApprovalSubmission = { type: ApprovalType; targetId: string; note?: string };

/** One request opened by a reviewer. */
export type ApprovalReview = {
  approval: Approval;
  /** What was sent, as it is now; `null` once deleted. */
  record: Record<string, unknown> | null;
  history: (Approval & { reviewerName: string })[];
};

export type ApprovalSummary = Partial<Record<ApprovalType, number>>;
