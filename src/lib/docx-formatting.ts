import JSZip from 'jszip';

/**
 * Mammoth reads the content of a Word file but not its alignment or text colors. Before it runs,
 * these are written into the text as markers (characters of the private use area, which no
 * document has), and `applyMarkers` turns them into inline styles in the HTML it returns.
 */
const OPEN = '\uE000';
const SEP = '\uE001';
const CLOSE = '\uE002';
const END = '\uE003';

const ALIGNMENTS: Record<string, string> = {
  center: 'center',
  right: 'right',
  end: 'right',
  both: 'justify'
};

const marker = (text: string) => `<w:r><w:t xml:space="preserve">${text}</w:t></w:r>`;

/** The XML of a document, with a marker for each centered paragraph and each colored run. */
export function markDocumentXml(xml: string) {
  return xml.replace(/<w:p(?=[\s>])[^>]*>[\s\S]*?<\/w:p>/g, (paragraph) => {
    let result = paragraph.replace(/<w:r(?=[\s>])[^>]*>[\s\S]*?<\/w:r>/g, (run) => {
      const color = /<w:color w:val="([0-9A-Fa-f]{6})"/.exec(run)?.[1];
      if (!color || color === '000000') return run;
      return run.replace(
        /<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>/g,
        (_, text: string) =>
          `<w:t xml:space="preserve">${OPEN}C:${color}${SEP}${text}${CLOSE}</w:t>`
      );
    });
    const align = ALIGNMENTS[/<w:jc w:val="(\w+)"/.exec(paragraph)?.[1] ?? ''];
    if (align) {
      const mark = marker(`${OPEN}A:${align}${END}`);
      result = result.includes('</w:pPr>')
        ? result.replace('</w:pPr>', `</w:pPr>${mark}`)
        : result.replace(/^<w:p(?=[\s>])[^>]*>/, (open) => open + mark);
    }
    return result;
  });
}

/** The same Word file, with the markers in it. */
export async function markDocx(buffer: ArrayBuffer) {
  const zip = await JSZip.loadAsync(buffer);
  const document = zip.file('word/document.xml');
  if (!document) return buffer;
  zip.file('word/document.xml', markDocumentXml(await document.async('string')));
  return zip.generateAsync({ type: 'arraybuffer' });
}

/** Turns the markers in the HTML of mammoth into styles. */
export function applyMarkers(html: string) {
  return html
    .replace(
      new RegExp(`<(p|h[1-6])>((?:<[^>]+>)*)${OPEN}A:(\\w+)${END}`, 'g'),
      (_, tag: string, inner: string, align: string) =>
        `<${tag} style="text-align:${align}">${inner}`
    )
    .replace(
      new RegExp(`${OPEN}C:([0-9A-Fa-f]{6})${SEP}([^${CLOSE}]*)${CLOSE}`, 'g'),
      (_, color: string, text: string) => `<span style="color:#${color}">${text}</span>`
    )
    .replace(new RegExp(`${OPEN}A:\\w+${END}`, 'g'), '');
}
