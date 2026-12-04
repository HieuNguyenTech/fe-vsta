import { LOCALE_TAGS, type Locale } from './config';

/** Fills the `{name}` placeholders of a translated string. */
export function interpolate(template: string, values: Record<string, string | number>) {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => String(values[key] ?? match));
}

/** Month and year in Vietnam time, such as "11/2026" or "November 2026". */
export function formatMonth(date: string, locale: Locale) {
  return new Intl.DateTimeFormat(LOCALE_TAGS[locale], {
    month: locale === 'vi' ? '2-digit' : 'long',
    year: 'numeric',
    timeZone: 'Asia/Ho_Chi_Minh'
  }).format(new Date(date));
}

/** A calendar date in Vietnam time, such as "30/11/2026" or "November 30, 2026". */
export function formatDate(date: string, locale: Locale) {
  return new Intl.DateTimeFormat(LOCALE_TAGS[locale], {
    day: '2-digit',
    month: locale === 'vi' ? '2-digit' : 'long',
    year: 'numeric',
    timeZone: 'Asia/Ho_Chi_Minh'
  }).format(new Date(date));
}

/** A dash when the figure could not be read. */
export function formatOptionalCount(value: number | null | undefined, locale: Locale) {
  return value === null || value === undefined ? '—' : formatCount(value, locale);
}

export function formatCount(value: number, locale: Locale) {
  return new Intl.NumberFormat(LOCALE_TAGS[locale]).format(value);
}
