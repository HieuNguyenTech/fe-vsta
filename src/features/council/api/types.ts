import type { Locale } from '@/i18n/config';

export type Localized = Record<Locale, string>;

export type CouncilExpert = {
  name: Localized;
  field: Localized;
  organization: Localized;
  /** Empty when the expert has no photo. */
  avatarUrl: string;
};
export type CouncilStep = { title: Localized; description: Localized };
export type CouncilPage = {
  /** The line under the title of the page. */
  description: Localized;
  expertsEyebrow: Localized;
  expertsTitle: Localized;
  experts: CouncilExpert[];
  processTitle: Localized;
  steps: CouncilStep[];
  /** `null` while the page has never been saved. */
  updatedAt: string | null;
};

export type CouncilPayload = Omit<CouncilPage, 'updatedAt'>;
