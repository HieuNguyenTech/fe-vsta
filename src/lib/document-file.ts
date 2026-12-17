import { PUBLIC_BACKEND_URL } from '@/lib/backend-url';

export type FileType = 'pdf' | 'docx' | 'doc';

/** From the extension, or from the `?type=` the server adds to an address without one. */
export function getFileType(url: string): FileType | null {
  const [path, query = ''] = url.split('#')[0].split('?');
  const type =
    path.toLowerCase().match(/\.(pdf|docx|doc)$/)?.[1] ?? new URLSearchParams(query).get('type');
  return type === 'pdf' || type === 'docx' || type === 'doc' ? type : null;
}

export function fileTypeOfContent(contentType: string | null): FileType | null {
  const mime = contentType?.split(';')[0].trim().toLowerCase();
  if (mime === 'application/pdf') return 'pdf';
  if (mime === 'application/msword') return 'doc';
  return mime === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ? 'docx'
    : null;
}

export function isDocxUrl(url: string) {
  return getFileType(url) === 'docx';
}

/** The browser can show PDF and .docx. The old .doc format can only be downloaded. */
export function isViewableUrl(url: string) {
  const type = getFileType(url);
  return type === 'pdf' || type === 'docx';
}

/**
 * The address a viewer opens. Word files, and files of our backend, go through
 * `/api/file-preview`; a PDF kept anywhere else is opened as it is.
 */
export function getViewerUrl(url: string) {
  const ofBackend = url.startsWith(`${new URL(PUBLIC_BACKEND_URL).origin}/`);
  return isDocxUrl(url) || ofBackend ? `/api/file-preview?url=${encodeURIComponent(url)}` : url;
}

/** The name of the file type, for download labels. */
export function fileFormat(url: string) {
  const type = getFileType(url);
  return type === 'doc' || type === 'docx' ? 'Word' : 'PDF';
}
