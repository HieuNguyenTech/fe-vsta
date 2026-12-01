export type ApplicantType = 'organization' | 'individual';

export const MEMBER_STATUSES = [
  'pending',
  'reviewing',
  'needs_info',
  'approved',
  'rejected'
] as const;

export type MemberStatus = (typeof MEMBER_STATUSES)[number];

/**
 * The applications page: what waits for a decision, and what was not approved. The office only
 * approves or refuses; `reviewing` and `needs_info` still count as waiting.
 */
export const APPLICATION_TABS = ['pending', 'rejected'] as const;
export type ApplicationTab = (typeof APPLICATION_TABS)[number];

export const APPLICATION_STATUSES: Record<ApplicationTab, readonly MemberStatus[]> = {
  pending: ['pending', 'reviewing', 'needs_info'],
  rejected: ['rejected']
};

export type MemberField = 'breeding' | 'production' | 'trading' | 'trade' | 'other';

/** `existing`: the email already had an account, which was left as it was. */
export type MemberAccount = 'created' | 'existing';

/** Of the mail that carries the password. */
export type InvitationStatus = 'sent' | 'failed' | 'not_configured';

export type MemberAttachment = {
  id: string;
  originalName: string;
  size: number;
  /** Path on the backend. */
  url: string;
};

/** What a member adds for the website. */
export type MemberProfile = {
  about?: string;
  activity?: string;
  address?: string;
  website?: string;
  publicEmail?: string;
  publicPhone?: string;
  representative?: string;
  representativeTitle?: string;
  circulatingCount?: number;
  protectedCount?: number;
  agentProvinceCount?: number;
};

export type DirectoryMember = {
  id: string;
  name: string;
  province?: string;
  activity?: string;
  branch?: string;
};

export type PublicProfile = {
  id: string;
  name: string;
  taxCode?: string;
  province?: string;
  introduction?: string;
  branch?: string;
  joinedYear?: number;
  profile: MemberProfile;
  /** Other members of the same branch. */
  related: { id: string; name: string; province?: string }[];
};

export type Member = {
  id: string;
  applicantType: ApplicantType;
  /** The business name, or the full name of an individual. */
  name: string;
  taxCode?: string;
  representative?: string;
  position?: string;
  email: string;
  phone: string;
  province?: string;
  field?: MemberField;
  introduction?: string;
  attachments: MemberAttachment[];
  status: MemberStatus;
  /** Internal to the office. */
  note?: string;
  approvedAt?: string;
  account?: MemberAccount;
  invitationStatus?: InvitationStatus;
  invitationSentAt?: string;
  /** Set by the office, like `joinedYear`. */
  branch?: string;
  joinedYear?: number;
  createdAt: string;
  updatedAt: string;
};

/** A member is listed when it has one of the statuses. */
export type MemberFilters = { page: number; limit: number; status: readonly MemberStatus[] };

export type MemberChanges = {
  status?: MemberStatus;
  note?: string;
  branch?: string;
  /** `null` goes back to the year of the approval. */
  joinedYear?: number | null;
};

export type MemberApplicationPayload = {
  applicantType: ApplicantType;
  /** The business name, or the full name of an individual. */
  name: string;
  /** Required for organisations only, like `representative`. */
  taxCode?: string;
  representative?: string;
  position: string;
  email: string;
  phone: string;
  province: string;
  field: string;
  introduction: string;
  /** PDF files. */
  attachments: File[];
  agreeToCharter: boolean;
};

export type MemberApplication = {
  id: string;
  status: MemberStatus;
  createdAt: string;
};

/** The limits of the backend, for one application. */
export const MAX_ATTACHMENTS = 5;
export const MAX_ATTACHMENTS_SIZE = 5 * 1024 * 1024;
