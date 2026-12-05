import { toVietnamInput } from './format';

/** A month is `YYYY-MM` and a day `YYYY-MM-DD`, both in Vietnam time. */

export const vietnamDay = (instant: string) => toVietnamInput(instant).slice(0, 10);

/** The month the URL asks for; an unusable one falls back to `fallback`. */
export function readMonth(value: string | undefined, fallback: string) {
  return value && /^(19|20|21)\d{2}-(0[1-9]|1[0-2])$/.test(value) ? value : fallback;
}

export function shiftMonth(month: string, step: number) {
  const [year, index] = month.split('-').map(Number);
  return new Date(Date.UTC(year, index - 1 + step, 1)).toISOString().slice(0, 7);
}

/** The days of the grid of a month: whole weeks, Monday first. */
export function monthGrid(month: string) {
  const [year, index] = month.split('-').map(Number);
  const lead = (new Date(Date.UTC(year, index - 1, 1)).getUTCDay() + 6) % 7;
  const length = new Date(Date.UTC(year, index, 0)).getUTCDate();
  return Array.from({ length: Math.ceil((lead + length) / 7) * 7 }, (_, cell) =>
    new Date(Date.UTC(year, index - 1, 1 - lead + cell)).toISOString().slice(0, 10)
  );
}

/** The first and last day an event covers. An end at midnight does not take the new day. */
export function eventDays(startAt: string, endAt: string) {
  const first = vietnamDay(startAt);
  const last = vietnamDay(
    new Date(Math.max(Date.parse(endAt) - 1, Date.parse(startAt))).toISOString()
  );
  return { first, last };
}

/** A day from the URL, or empty when it is not a real date. */
export function readDay(value: string | undefined) {
  if (!value || !/^(19|20|21)\d{2}-\d{2}-\d{2}$/.test(value)) return '';
  const time = Date.parse(`${value}T00:00:00Z`);
  return !Number.isNaN(time) && new Date(time).toISOString().startsWith(value) ? value : '';
}

const dayAt = (time: number) => new Date(time).toISOString().slice(0, 10);

/** The periods offered above the list, as first and last days. */
export function periodPresets(today: string) {
  const month = today.slice(0, 7);
  const monday = Date.parse(`${today}T00:00:00Z`);
  const weekStart = monday - ((new Date(monday).getUTCDay() + 6) % 7) * 86_400_000;
  const wholeMonth = (value: string) => {
    const [year, index] = value.split('-').map(Number);
    return { from: `${value}-01`, to: dayAt(Date.UTC(year, index, 0)) };
  };

  return {
    thisWeek: { from: dayAt(weekStart), to: dayAt(weekStart + 6 * 86_400_000) },
    thisMonth: wholeMonth(month),
    nextMonth: wholeMonth(shiftMonth(month, 1))
  };
}
