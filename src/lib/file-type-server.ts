// Server only: names the type of a file whose address has no extension.
import { fetchFile, isAllowedFile } from '@/lib/file-host';
import { fileTypeOfContent, getFileType } from '@/lib/document-file';

/** A file never changes under its address, so each one is asked about once. */
const known = new Map<string, string>();

/**
 * Adds `?type=` to the address of a file of ours that has no extension (`/media/<id>/file`),
 * so the pages can tell a PDF from a Word file. Any other address is returned as it is.
 */
export async function withFileType(value: string) {
  if (!value || getFileType(value)) return value;
  const cached = known.get(value);
  if (cached) return cached;

  try {
    const url = new URL(value);
    if (!isAllowedFile(url)) return value;
    const response = await fetchFile(url, { method: 'HEAD', signal: AbortSignal.timeout(5000) });
    const type = response.ok && fileTypeOfContent(response.headers.get('content-type'));
    if (!type) return value;
    url.searchParams.set('type', type);
    known.set(value, url.href);
    return url.href;
  } catch {
    // A relative address, or a file that cannot be reached now: no viewer for it.
    return value;
  }
}
