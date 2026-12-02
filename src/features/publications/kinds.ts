/** What kind of publication it is; the same list as the backend. */
export const PUBLICATION_KINDS = [
  'yearbook',
  'report',
  'conference',
  'technical',
  'reference',
  'special'
] as const;
export type PublicationKind = (typeof PUBLICATION_KINDS)[number];

/** `?kind=` of the list: a listed kind, or undefined for "all". */
export function parsePublicationKind(value: string | string[] | undefined) {
  const text = Array.isArray(value) ? value[0] : value;
  return PUBLICATION_KINDS.find((kind) => kind === text);
}
