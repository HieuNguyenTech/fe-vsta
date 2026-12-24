const LEGACY_BACKEND_ORIGIN = 'http://14.225.86.33:8000';
const CURRENT_BACKEND_ORIGIN = (
  process.env.NEXT_PUBLIC_BACKEND_URL ?? 'http://localhost:8000/api'
).replace(/\/api\/?$/, '');

/** Rewrites legacy absolute media URLs without changing the stored blog data. */
export function normalizeBlogMediaUrls<T>(value: T): T {
  if (typeof value === 'string') {
    return value.replaceAll(LEGACY_BACKEND_ORIGIN, CURRENT_BACKEND_ORIGIN) as T;
  }

  if (Array.isArray(value)) {
    return value.map((item) => normalizeBlogMediaUrls(item)) as T;
  }

  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, normalizeBlogMediaUrls(item)])
    ) as T;
  }

  return value;
}
