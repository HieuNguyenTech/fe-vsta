import type { Locale } from '@/i18n/config';
import type { ProcedureKey } from '../keys';

export type Localized = Record<Locale, string>;

export type ProcedureInfoCard = { label: Localized; value: Localized };
export type ProcedureStep = { title: Localized; description: Localized };
export type ProcedureFile = { title: Localized; description: Localized; url: Localized };
export type ProcedureCallout = {
  title: Localized;
  description: Localized;
  buttonLabel: Localized;
  buttonUrl: Localized;
};

export type ProcedurePage = {
  key: ProcedureKey;
  /** The line under the title of the page. */
  description: Localized;
  infoCards: ProcedureInfoCard[];
  stepsTitle: Localized;
  steps: ProcedureStep[];
  filesTitle: Localized;
  files: ProcedureFile[];
  callout: ProcedureCallout;
  /** `null` while the page has never been saved. */
  updatedAt: string | null;
};

export type ProcedurePayload = Omit<ProcedurePage, 'key' | 'updatedAt'>;
