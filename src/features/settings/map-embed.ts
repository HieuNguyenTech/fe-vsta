/**
 * The map address in the embed code copied from Google Maps (the whole `<iframe>` or its `src`);
 * empty when it is not a Google Maps embed, so that no other page can be framed.
 */
export function mapEmbedSrc(code: string) {
  const src = (/\ssrc=["']([^"']+)["']/i.exec(code)?.[1] ?? code).trim().replace(/&amp;/g, '&');
  return /^https:\/\/www\.google\.com\/maps\/(d\/)?embed[/?]\S+$/.test(src) ? src : '';
}
