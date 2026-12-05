/** In the order they are listed. */
export const SEARCH_GROUPS = [
  'varieties',
  'legal',
  'news',
  'events',
  'members',
  'research',
  'publications'
] as const;

export type SearchGroup = (typeof SEARCH_GROUPS)[number];
