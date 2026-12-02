/**
 * Conversions behind `DateInput` and `TimeInput`. Their values use the same
 * strings as the native inputs: `YYYY-MM-DD`, `YYYY-MM-DDTHH:mm` or `HH:mm`. The
 * text of a date shows the day first (`dd/mm/yyyy`) or the month first
 * (`mm/dd/yyyy`).
 */

export type DateOrder = 'dmy' | 'mdy';

export const MIN_YEAR = 1900;
export const MAX_YEAR = 2100;

export const DATE_VALUE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
export const DATE_TIME_VALUE_PATTERN = /^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d$/;

export const TIME_VALUE_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

const TIME_TEXT_PARTS = /^(\d{1,2}):(\d{2})$/;
const VALUE_PARTS = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}:\d{2}))?$/;
const TEXT_PARTS = /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?: (\d{1,2}):(\d{2}))?$/;

const SEGMENT_SIZES = [2, 2, 4, 2, 2];
const SEPARATORS = ['/', '/', ' ', ':'];

const pad = (value: number | string) => String(value).padStart(2, '0');

/** `undefined` for a day that does not exist, such as 31/02. */
function createDate(year: number, month: number, day: number) {
  if (year < MIN_YEAR || year > MAX_YEAR) return undefined;
  const date = new Date(year, month - 1, day);
  return date.getMonth() === month - 1 && date.getDate() === day ? date : undefined;
}

/** The calendar day of a value, as a local date for the calendar. */
export function valueToDate(value: string) {
  const parts = VALUE_PARTS.exec(value);
  return parts ? createDate(Number(parts[1]), Number(parts[2]), Number(parts[3])) : undefined;
}

/** `HH:mm` of a value, or an empty string. */
export function valueToTime(value: string) {
  return VALUE_PARTS.exec(value)?.[4] ?? '';
}

export function toValue(date: Date, time?: string) {
  const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  return time ? `${day}T${time}` : day;
}

/** The text of the input. Anything that is not a complete value is shown as it is. */
export function valueToText(value: string, order: DateOrder) {
  const parts = VALUE_PARTS.exec(value);
  if (!parts) return value;
  const [, year, month, day, time] = parts;
  const date = order === 'dmy' ? `${day}/${month}/${year}` : `${month}/${day}/${year}`;
  return time ? `${date} ${time}` : date;
}

/**
 * The value of a typed text. A text that is incomplete or impossible is returned
 * unchanged, so the form schema can reject it instead of losing it silently.
 */
export function textToValue(text: string, order: DateOrder, withTime: boolean) {
  const parts = TEXT_PARTS.exec(text.trim());
  if (!parts) return text;
  const [, first, second, year, hour, minute] = parts;
  const [day, month] = order === 'dmy' ? [first, second] : [second, first];
  const date = createDate(Number(year), Number(month), Number(day));
  if (!date || (hour !== undefined) !== withTime) return text;
  if (!withTime) return toValue(date);
  if (Number(hour) > 23 || Number(minute) > 59) return text;
  return toValue(date, `${pad(hour)}:${minute}`);
}

/** Like `textToValue`, for a time alone: `8:30` becomes `08:30`. */
export function textToTime(text: string) {
  const parts = TIME_TEXT_PARTS.exec(text.trim());
  if (!parts) return text;
  const time = `${pad(parts[1])}:${parts[2]}`;
  return TIME_VALUE_PATTERN.test(time) ? time : text;
}

/**
 * Adds the colon while the digits of a time are typed: `0830` becomes `08:30`. Two
 * first digits that cannot be an hour are split: `93` becomes `09:3`.
 */
export function maskTimeText(text: string) {
  const isLongHour = /^\d\d/.test(text) && Number(text.slice(0, 2)) > 23;
  return mask(isLongHour ? `${text[0]}:${text.slice(1)}` : text, [2, 2], [':']);
}

/**
 * Adds the separators while digits are typed: `05122026` becomes `05/12/2026`.
 * A separator typed by hand closes a short part: `5/` becomes `05/`.
 */
export function maskDateText(text: string, withTime: boolean) {
  return mask(text, SEGMENT_SIZES.slice(0, withTime ? 5 : 3), SEPARATORS);
}

/** Splits the digits of a text into parts of the given sizes. */
function mask(text: string, sizes: number[], separators: string[]) {
  const parts = [''];
  let closed = false;

  for (const char of text) {
    const index = parts.length - 1;
    const size = sizes[index];
    if (/\d/.test(char)) {
      if (!closed && parts[index].length < size) {
        parts[index] += char;
      } else if (parts.length < sizes.length) {
        parts.push(char);
        closed = false;
      }
    } else if (!closed && parts.length < sizes.length && parts[index] !== '') {
      // A year cannot be shortened.
      if (size === 4 && parts[index].length < size) continue;
      parts[index] = parts[index].padStart(size, '0');
      closed = true;
    }
  }

  const masked = parts.reduce(
    (result, part, index) => (index === 0 ? part : `${result}${separators[index - 1]}${part}`),
    ''
  );
  return closed ? `${masked}${separators[parts.length - 1]}` : masked;
}
