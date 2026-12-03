/** The same lists as the backend. */
export const RESEARCH_PROJECT_STATUSES = ['planned', 'ongoing', 'completed'] as const;
export type ResearchProjectStatus = (typeof RESEARCH_PROJECT_STATUSES)[number];

export const RESEARCH_APPROVAL_STATUSES = ['pending', 'approved', 'rejected'] as const;
export type ResearchApprovalStatus = (typeof RESEARCH_APPROVAL_STATUSES)[number];
