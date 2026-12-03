/** `2018-11-19` becomes `19/11/2018`; nothing becomes a dash. */
export function formatLegalDate(value: string | null) {
  const match = value ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(value) : null;
  return match ? `${match[3]}/${match[2]}/${match[1]}` : '—';
}
