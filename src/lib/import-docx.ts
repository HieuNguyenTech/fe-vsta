import { COLORS_DEFAULT } from '@blocknote/core';
import { uploadEditorMedia } from '@/lib/editor-media';
import { applyMarkers, markDocx } from '@/lib/docx-formatting';

/**
 * How the usual Word styles come out in the editor. Names are those of Word, in English and
 * in Vietnamese, since a Vietnamese Word names its built-in styles in Vietnamese.
 */
const STYLE_MAP = [
  "p[style-name='Title'] => h1:fresh",
  "p[style-name='Tiêu đề'] => h1:fresh",
  "p[style-name='Subtitle'] => h2:fresh",
  "p[style-name='Tiêu đề phụ'] => h2:fresh",
  "p[style-name='Heading 4'] => h4:fresh",
  "p[style-name='Quote'] => blockquote:fresh",
  "p[style-name='Intense Quote'] => blockquote:fresh",
  "p[style-name='Trích dẫn'] => blockquote:fresh",
  // The editor keeps no class, so a caption is told apart by being italic.
  "p[style-name='Caption'] => p:fresh > em",
  "p[style-name='Chú thích'] => p:fresh > em",
  "p[style-name='caption'] => p:fresh > em",
  'u => u',
  'strike => s'
];

/** Converts a Word file to HTML. Embedded images are stored in the media library. */
export async function docxToHtml(file: File) {
  const mammoth = (await import('mammoth')).default;
  const { value } = await mammoth.convertToHtml(
    { arrayBuffer: await markDocx(await file.arrayBuffer()) },
    {
      styleMap: STYLE_MAP,
      convertImage: mammoth.images.imgElement(async (image) => {
        const buffer = await image.readAsArrayBuffer();
        const type = image.contentType;
        const ext = type.split('/')[1] ?? 'png';
        const src = await uploadEditorMedia(new File([buffer], `word.${ext}`, { type }));
        return { src };
      })
    }
  );
  return applyMarkers(value);
}

/** Red, green and blue of a color written as `#rrggbb` or `rgb(r, g, b)`. */
function toChannels(color: string) {
  const hex = /^#([0-9a-f]{6})$/i.exec(color);
  if (hex) {
    const value = Number.parseInt(hex[1], 16);
    return [value >> 16, (value >> 8) & 255, value & 255];
  }
  const rgb = /^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/.exec(color);
  return rgb ? [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])] : undefined;
}

/** The editor only shows the colors of its palette, so a color of Word becomes the nearest. */
function nearestColor(color: string) {
  const wanted = toChannels(color);
  if (!wanted) return color;
  let best = color;
  let bestDistance = Infinity;
  for (const [name, { text }] of Object.entries(COLORS_DEFAULT)) {
    if (name === 'default') continue;
    const channels = toChannels(text);
    if (!channels) continue;
    const distance = channels.reduce((sum, value, i) => sum + (value - wanted[i]) ** 2, 0);
    if (distance < bestDistance) {
      best = name;
      bestDistance = distance;
    }
  }
  return best;
}

interface LooseBlock {
  type: string;
  props?: Record<string, unknown>;
  content?: unknown;
  children?: LooseBlock[];
}

/** Text that is wholly italic: what a caption looks like once Word's style is gone. */
function isItalic(block: LooseBlock) {
  const content = block.content;
  return (
    Array.isArray(content) &&
    content.length > 0 &&
    content.every(
      (part: { type?: string; text?: string; styles?: { italic?: boolean } }) =>
        part.type !== 'text' || !part.text?.trim() || part.styles?.italic
    )
  );
}

/**
 * Finishes what Word's styles cannot say: a caption under an image is centered, and the
 * first row of a table is its header.
 */
export function polishBlocks<T extends LooseBlock>(blocks: T[]): T[] {
  const colored = JSON.parse(
    JSON.stringify(blocks).replace(
      /"textColor":"([^"]+)"/g,
      (_, color: string) => `"textColor":"${nearestColor(color)}"`
    )
  ) as T[];
  return colored.map((block, index) => {
    const previous = colored[index - 1];
    if (block.type === 'paragraph' && previous?.type === 'image' && isItalic(block)) {
      return { ...block, props: { ...block.props, textAlignment: 'center' } };
    }
    if (block.type === 'image') {
      return { ...block, props: { ...block.props, textAlignment: 'center' } };
    }
    if (block.type === 'table') {
      const content = block.content as { type: 'tableContent'; headerRows?: number };
      return { ...block, content: { ...content, headerRows: 1 } };
    }
    return block;
  });
}
