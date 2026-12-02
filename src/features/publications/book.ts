import type { Publication } from './api/types';

/**
 * The special publication that has a page of its own (the library's "book" page): the first
 * one of kind `special`. Every other publication is read under the publications list.
 */
export function findBookPublication(publications: Publication[]) {
  return publications.find((item) => item.kind === 'special');
}
