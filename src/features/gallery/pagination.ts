export const GALLERY_PAGE_SIZES = [12, 24, 48] as const;
export const GALLERY_PAGE_SIZE: number = GALLERY_PAGE_SIZES[0];

/** `?limit=` of the list: the first size for anything that is not a listed size. */
export function parseLimit(value: string | string[] | undefined) {
  const size = Number(Array.isArray(value) ? value[0] : value);
  return (GALLERY_PAGE_SIZES as readonly number[]).includes(size) ? size : GALLERY_PAGE_SIZE;
}

/** `?page=` of the list: 1 for anything that is not a page number. */
export function parsePage(value: string | string[] | undefined) {
  const text = Array.isArray(value) ? value[0] : value;
  return Math.min(Math.max(Math.trunc(Number(text)) || 1, 1), 10000);
}

export function paginate<T>(items: T[], requestedPage: number, size = GALLERY_PAGE_SIZE) {
  const totalPages = Math.max(1, Math.ceil(items.length / size));
  const page = Math.min(requestedPage, totalPages);
  return {
    page,
    totalPages,
    items: items.slice((page - 1) * size, page * size)
  };
}
