import type { Locale } from '../config';
import en from '../locales/en/dashboard.json';
import vi from '../locales/vi/dashboard.json';
import { getLocale } from '../server';
import type { DashboardDictionary } from './config';

// The type makes `tsc` fail when a locale is missing a key.
const DICTIONARIES: Record<Locale, DashboardDictionary> = { vi, en };

/** For Server Components of the dashboard. Client Components use `useDashboardI18n`. */
export async function getDashboardDictionary() {
  return DICTIONARIES[await getLocale()];
}
