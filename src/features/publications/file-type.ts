/** Only a PDF opens in the reader; a Word file can only be downloaded. */
export function isPdfUrl(url: string) {
  const path = url.split(/[?#]/)[0].toLowerCase();
  return !/\.(doc|docx)$/.test(path);
}
