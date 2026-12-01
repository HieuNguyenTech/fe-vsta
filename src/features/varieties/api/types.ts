export const CROP_GROUPS = ['rice', 'maize', 'vegetable', 'fruit', 'legume', 'other'] as const;
export const CIRCULATION_FORMS = ['recognised', 'self_declared', 'protected'] as const;
export const VALIDITIES = ['valid', 'expired'] as const;
export const REVIEW_STATUSES = ['pending', 'approved', 'rejected'] as const;

export type CropGroup = (typeof CROP_GROUPS)[number];
export type CirculationForm = (typeof CIRCULATION_FORMS)[number];
export type Validity = (typeof VALIDITIES)[number];
export type ReviewStatus = (typeof REVIEW_STATUSES)[number];

/** What the website shows. */
export type Variety = {
  id: string;
  name: string;
  code: string;
  cropGroup: CropGroup;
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
  status: ReviewStatus;
  rejectReason?: string;
  revision: number;
  updatedAt: string;
};

export type VarietyPayload = {
  name: string;
  code: string;
  cropGroup: CropGroup;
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

export type VarietyFilters = { page: number; limit: number; status?: ReviewStatus };

export type VarietyReview = {
  id: string;
  status: 'approved' | 'rejected';
  /** Of the content that was read. */
  revision: number;
  rejectReason?: string;
};

/** Of the decision file, as the backend accepts it. */
export const MAX_DOCUMENT_SIZE = 5 * 1024 * 1024;
