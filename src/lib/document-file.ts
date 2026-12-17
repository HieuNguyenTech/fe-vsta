import { PUBLIC_BACKEND_URL } from '@/lib/backend-url';

const pathOf = (url: string) => url.split(/[?#]/)[0].toLowerCase();

export function isDocxUrl(url: string) {
  return pathOf(url).endsWith('.docx');
}

/** The browser can show PDF and .docx. The old .doc format can only be downloaded. */
export function isViewableUrl(url: string) {
  return isDocxUrl(url) || pathOf(url).endsWith('.pdf');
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
  return /\.docx?$/.test(pathOf(url)) ? 'Word' : 'PDF';
}
