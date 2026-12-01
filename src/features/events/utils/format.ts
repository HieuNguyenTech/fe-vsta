import { LOCALE_TAGS, type Locale } from '@/i18n/config';
import { formatDate } from '@/i18n/format';

const TIME_ZONE = 'Asia/Ho_Chi_Minh';
/** Vietnam has no daylight saving time. */
const OFFSET_MS = 7 * 60 * 60 * 1000;

/** An instant as the value of a `datetime-local` input, in Vietnam time. */
export function toVietnamInput(instant: string) {
  return new Date(Date.parse(instant) + OFFSET_MS).toISOString().slice(0, 16);
}

/** The value of a `datetime-local` input, read as Vietnam time. */
export function fromVietnamInput(value: string) {
  return `${value.slice(0, 16)}:00+07:00`;
}

const dayOf = (instant: string) => toVietnamInput(instant).slice(0, 10);
const clockOf = (instant: string) => toVietnamInput(instant).slice(11);

/** "08:30 – 11:30" within one day; both dates are added when the event lasts longer. */
export function formatTimeRange(startAt: string, endAt: string, locale: Locale) {
  if (dayOf(startAt) !== dayOf(endAt)) {
    return `${clockOf(startAt)} ${formatDate(startAt, locale)} – ${clockOf(endAt)} ${formatDate(endAt, locale)}`;
  }
  const start = clockOf(startAt);
  const end = clockOf(endAt);
  return start === end ? start : `${start} – ${end}`;
}

/** "08:30 – 11:30, Thứ Bảy 05/12/2026" */
export function formatEventPeriod(startAt: string, endAt: string, locale: Locale) {
  const range = formatTimeRange(startAt, endAt, locale);
  if (dayOf(startAt) !== dayOf(endAt)) return range;
  const weekday = new Intl.DateTimeFormat(LOCALE_TAGS[locale], {
    weekday: 'long',
    timeZone: TIME_ZONE
  }).format(new Date(startAt));
  return `${range}, ${weekday} ${formatDate(startAt, locale)}`;
}

/** "05/12/2026, 08:30" */
export function formatStart(startAt: string, locale: Locale) {
  return `${formatDate(startAt, locale)}, ${clockOf(startAt)}`;
}

/** The two lines of the date square: "TH12" or "DEC", and "05". */
export function formatDayBadge(instant: string, locale: Locale) {
  const [, month, day] = dayOf(instant).split('-');
  return {
    month:
      locale === 'vi'
        ? `TH${month}`
        : new Intl.DateTimeFormat(LOCALE_TAGS[locale], { month: 'short', timeZone: TIME_ZONE })
            .format(new Date(instant))
            .toUpperCase(),
    day
  };
}

const HONORIFICS = new Set(['ông', 'bà', 'anh', 'chị', 'mr', 'mrs', 'ms', 'dr', 'prof']);

/** "TS. Nguyễn Văn E" → "NE": the first and last word, without titles. */
export function speakerInitials(name: string) {
  const words = name.trim().split(/\s+/);
  while (words.length > 1 && (words[0].endsWith('.') || HONORIFICS.has(words[0].toLowerCase()))) {
    words.shift();
  }
  const picked = words.length > 1 ? [words[0], words[words.length - 1]] : words;
  // `Array.from` keeps a character outside the basic plane whole.
  return picked
    .map((word) => Array.from(word)[0] ?? '')
    .join('')
    .toUpperCase();
}
