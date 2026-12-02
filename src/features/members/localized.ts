import type { Locale } from '@/i18n/config';
import type { LocalizedText } from './api/types';

/** The text in the language of the reader, else in Vietnamese, which every member has. */
export function pickText(text: LocalizedText | undefined, locale: Locale): string {
  return text?.[locale] || text?.vi || '';
}
