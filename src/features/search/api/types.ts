import type { SearchGroup, SearchResults } from '../server';

export type { SearchGroup };

export type QuickSearchGroup = {
  group: SearchGroup;
  /** `null` when this part could not be read. */
  results: SearchResults | null;
  /** The page that lists every match of the group. */
  allHref: string;
};
