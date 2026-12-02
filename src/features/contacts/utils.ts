/** Date and time in Vietnam time. */
export function formatDateTime(date: string, localeTag: string) {
  return new Intl.DateTimeFormat(localeTag, {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: 'Asia/Ho_Chi_Minh'
  }).format(new Date(date));
}
