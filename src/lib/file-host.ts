// Server only: the hosts our files are kept on.
import { PUBLIC_BACKEND_URL } from '@/lib/backend-url';

const publicOrigin = new URL(PUBLIC_BACKEND_URL).origin;
const internalOrigin = new URL(process.env.BACKEND_URL || 'http://localhost:8000').origin;

/** `FILE_PREVIEW_ORIGINS` (comma separated) adds hosts such as a storage bucket or CDN. */
const ALLOWED_ORIGINS = new Set(
  [publicOrigin, internalOrigin, ...(process.env.FILE_PREVIEW_ORIGINS?.split(',') ?? [])]
    .filter(Boolean)
    .map((value) => new URL(value.trim()).origin)
);

export function isAllowedFile(url: URL) {
  return ALLOWED_ORIGINS.has(url.origin);
}

/** Fetches a file of ours; the backend is reached by its internal address, as Docker needs. */
export function fetchFile(url: URL, init?: RequestInit) {
  const target =
    url.origin === publicOrigin ? new URL(url.pathname + url.search, internalOrigin) : url;
  return fetch(target, { ...init, redirect: 'error' });
}
