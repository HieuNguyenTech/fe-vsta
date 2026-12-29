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
/** `default_password`: no mail; the account has the backend's MEMBER_DEFAULT_PASSWORD. */
export type InvitationStatus = 'sent' | 'failed' | 'not_configured' | 'default_password';

export type MemberAttachment = {
  id: string;
  originalName: string;
  size: number;
  /** Path on the backend. */
  url: string;
};

/** One text per website language. */
export type LocalizedText = { vi: string; en: string };

/** What a member adds for the website. */
export type MemberProfile = {
  about?: LocalizedText;
  activity?: LocalizedText;
  address?: LocalizedText;
  website?: string;
  publicEmail?: string;
  publicPhone?: string;
  representatives?: { name: string; title: LocalizedText; image?: string }[];
  profileImage?: string;
  logo?: string;
};

export type DirectoryMember = {
  id: string;
  slug?: string;
  name: string;
  province?: string;
  activity?: LocalizedText;
  branches?: string[];
  /** The fields below are shown when the backend sends them. */
  joinedYear?: number;
  taxCode?: string;
  logo?: string;
  publicPhone?: string;
  publicEmail?: string;
  website?: string;
};

export type PublicProfile = {
  id: string;
  slug?: string;
  name: string;
  taxCode?: string;
  province?: string;
  introduction?: string;
  branches?: string[];
  joinedYear?: number;
  profile: MemberProfile;
  /** Other members of the same branch. */
  related: { id: string; slug?: string; name: string; province?: string }[];
};

export type Member = {
  id: string;
  /** Stable public identifier used in member links and SEO metadata. */
  slug?: string;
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
  /** Mailed to the applicant when refused. */
  rejectionReason?: string;
  rejectionMailStatus?: InvitationStatus;
  approvedAt?: string;
  account?: MemberAccount;
  invitationStatus?: InvitationStatus;
  invitationSentAt?: string;
  /** Set by the office, like `joinedYear`. */
  branches?: string[];
  joinedYear?: number;
  createdAt: string;
  updatedAt: string;
  /** Public company logo URL. */
  logo?: string;
  /** API-compatible image URL for the company logo. */
  image?: string;
};

/** A member is listed when it has one of the statuses. */
export type MemberFilters = {
  page: number;
  limit: number;
  status: readonly MemberStatus[];
  search?: string;
  applicantType?: ApplicantType;
};

export type MemberChanges = {
  slug?: string;
  status?: MemberStatus;
  /** Mailed to the applicant, with a change to `rejected`. */
  rejectionReason?: string;
  name?: string;
  email?: string;
  phone?: string;
  /** An empty text erases what was saved, like the ones below. */
  taxCode?: string;
  province?: string;
  introduction?: string;
  field?: string | null;
  note?: string;
  branches?: string[];
  /** `null` goes back to the year of the approval. */
  joinedYear?: number | null;
};

/** A member the office adds itself, approved at once. */
export type MemberPayload = {
  applicantType: ApplicantType;
  name: string;
  taxCode?: string;
  email: string;
  phone: string;
  province?: string;
  field?: string;
  introduction?: string;
  joinedYear?: number;
};

export type MemberApplicationPayload = {
  applicantType: ApplicantType;
  /** The business name, or the full name of an individual. */
  name: string;
  /** Required for organisations only, like `representative`. */
  taxCode?: string;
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

export type MemberImportResult = {
  created: number;
  /** `row` counts the members sent from 1. */
  failed: { row: number; email: string; message: string }[];
};
