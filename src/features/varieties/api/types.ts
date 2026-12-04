export const CIRCULATION_FORMS = ['recognised', 'self_declared', 'protected'] as const;
export const VALIDITIES = ['valid', 'expired'] as const;
export const REVIEW_STATUSES = ['pending', 'approved', 'rejected'] as const;

export type CirculationForm = (typeof CIRCULATION_FORMS)[number];
export type Validity = (typeof VALIDITIES)[number];
export type ReviewStatus = (typeof REVIEW_STATUSES)[number];
/** A draft is the owner's until they submit it; the office reviews the other three. */
export type VarietyStatus = ReviewStatus | 'draft';

/** What the website shows. */
export type Variety = {
  id: string;
  categoryId: string;
  /** In the lists of the office and the website. */
  categoryName?: string;
  name: string;
  /** Name of the member who owns it, on the website. */
  ownerName?: string;
  code: string;
  species: string;
  form: CirculationForm;
  author?: string;
  decisionNumber?: string;
  /** `YYYY-MM-DD`. */
  issuedOn?: string;
  growthDuration?: string;
  averageYield?: string;
  region?: string;
  validity: Validity;
  /** Name of the decision file, when there is one. */
  documentName?: string;
};

/** As its owner and the office see it. */
export type ReviewedVariety = Variety & {
  memberId: string;
  /** In the lists of the office. */
  ownerName?: string;
  status: VarietyStatus;
  rejectReason?: string;
  /** Only counts once approved. */
  isPublished: boolean;
  revision: number;
  updatedAt: string;
};

export type ProductCategory = {
  id: string;
  name: string;
  description?: string;
};

export type VarietyPayload = {
  categoryId: string;
  name: string;
  code: string;
  species: string;
  form: CirculationForm;
  author: string;
  decisionNumber: string;
  issuedOn: string;
  growthDuration: string;
  averageYield: string;
  region: string;
  validity: Validity;
  /** Replaces the saved decision file. */
  file?: File;
  removeDocument?: boolean;
};

export type VarietyFilters = {
  page: number;
  limit: number;
  status?: ReviewStatus;
  categoryId?: string;
  form?: CirculationForm;
  validity?: Validity;
  search?: string;
};

export type VarietyReview = {
  id: string;
  status: 'approved' | 'rejected';
  /** Of the content that was read. */
  revision: number;
  rejectReason?: string;
};

/** Of the decision file, as the backend accepts it. */
export const MAX_DOCUMENT_SIZE = 5 * 1024 * 1024;
