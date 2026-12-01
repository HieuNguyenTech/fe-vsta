/** Content saved before the rich text editor existed is plain text, without any tag. */
export function isHtml(value: string) {
  return /<\/?[a-z][^>]*>/i.test(value);
}

/** Keeps the line breaks of plain text when it is opened in the editor. */
export function plainTextToHtml(text: string) {
  const escaped = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return escaped.replace(/\r?\n/g, '<br>');
}
