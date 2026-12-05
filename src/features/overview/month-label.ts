import type { DashboardDictionary } from '@/i18n/dashboard/config';

/** Names of a `YYYY-MM` month: a short one for the axis and a full one for the tooltip. */
export function monthLabels(month: string, t: DashboardDictionary['overview']) {
  const [year, number] = month.split('-');
  const index = Number(number) - 1;
  return { short: t.shortMonths[index], full: `${t.months[index]}/${year}` };
}
