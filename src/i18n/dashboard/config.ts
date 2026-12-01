import type vi from '../locales/vi/dashboard.json';

/**
 * Kept apart from the public `Dictionary`, so visitors of the website do not download the
 * dashboard's strings. `locales/vi` is the source of truth here too.
 */
export type DashboardDictionary = typeof vi;
