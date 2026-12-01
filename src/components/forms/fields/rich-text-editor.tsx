'use client';

import { useState } from 'react';
import {
  BlockNoteEditor,
  BlockNoteSchema,
  COLORS_DEFAULT,
  defaultBlockSpecs
} from '@blocknote/core';
import { en, vi } from '@blocknote/core/locales';
import { BlockNoteViewEditor, useCreateBlockNote } from '@blocknote/react';
import { BlockNoteView } from '@blocknote/shadcn';
import '@blocknote/shadcn/style.css';
import { useTheme } from 'next-themes';
import { toast } from 'sonner';
import { getMediaError, uploadEditorMedia } from '@/lib/editor-media';
import { isHtml, plainTextToHtml } from '@/lib/rich-text';
import { RichTextToolbar } from './rich-text-toolbar';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { interpolate } from '@/i18n/format';

// No audio or file blocks, which are not needed, and no check list or toggle blocks, which
// need inputs or scripts that sanitized content cannot keep.
const {
  paragraph,
  heading,
  quote,
  bulletListItem,
  numberedListItem,
  codeBlock,
  table,
  divider,
  image,
  video
} = defaultBlockSpecs;
const schema = BlockNoteSchema.create({
  blockSpecs: {
    paragraph,
    heading,
    quote,
    bulletListItem,
    numberedListItem,
    codeBlock,
    table,
    divider,
    image,
    video
  }
});

/** The browser reports colors as `rgb(…)`, whatever the HTML says. */
function toRgb(hex: string) {
  const value = Number.parseInt(hex.slice(1), 16);
  return `rgb(${value >> 16}, ${(value >> 8) & 255}, ${value & 255})`;
}

/** Blocks for saved HTML, or `undefined` for an empty document. */
function parseContent(value: string) {
  if (!value) return undefined;
  const html = isHtml(value) ? value : plainTextToHtml(value);
  const blocks = BlockNoteEditor.create({ schema }).tryParseHTMLToBlocks(html);
  if (blocks.length === 0) return undefined;

  // Exported colors are plain CSS. Turn them back into the names the editor shows.
  const json = JSON.stringify(blocks).replace(
    /"(textColor|backgroundColor)":"(rgb[^"]+|#[0-9a-f]{6})"/g,
    (match, key: string, color: string) => {
      const part = key === 'textColor' ? 'text' : 'background';
      const name = Object.entries(COLORS_DEFAULT).find(
        ([, hex]) => hex[part] === color || toRgb(hex[part]) === color
      )?.[0];
      return name ? `"${key}":"${name}"` : match;
    }
  );
  return JSON.parse(json) as typeof blocks;
}

type Block = (typeof schema.BlockNoteEditor.document)[number];

/** A media block without a file would be saved as the text "Add image". */
function withoutEmptyMedia(blocks: Block[]): Block[] {
  return blocks
    .filter((block) => !((block.type === 'image' || block.type === 'video') && !block.props.url))
    .map((block) => ({ ...block, children: withoutEmptyMedia(block.children) }));
}

export interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  onBlur: () => void;
}

/**
 * Browser only: load it through `RichTextField`, which skips server rendering.
 * `value` is read once, when the editor is created.
 */
export default function RichTextEditor({ value, onChange, onBlur }: RichTextEditorProps) {
  const { resolvedTheme } = useTheme();
  const { locale, t } = useDashboardI18n();
  const [initialContent] = useState(() => parseContent(value));

  /** Tells why the editor cannot take a file, and returns whether that is the case. */
  const reportInvalid = (file: File) => {
    const error = getMediaError(file);
    if (error) toast.error(interpolate(t.editor[error], { name: file.name }));
    return !!error;
  };

  const uploadFile = async (file: File) => {
    if (reportInvalid(file)) throw new Error('Invalid media file');
    const toastId = toast.loading(interpolate(t.editor.uploading, { name: file.name }));
    try {
      const url = await uploadEditorMedia(file);
      toast.dismiss(toastId);
      return url;
    } catch (error) {
      toast.error(interpolate(t.editor.uploadFailed, { name: file.name }), {
        id: toastId,
        description: error instanceof Error ? error.message : undefined
      });
      throw error;
    }
  };

  const editor = useCreateBlockNote({
    schema,
    initialContent,
    dictionary: locale === 'vi' ? vi : en,
    uploadFile
  });

  // Stops dropped or pasted files that cannot be used before the editor adds a block for them.
  const filterFiles = (event: React.SyntheticEvent, data: DataTransfer) => {
    if (Array.from(data.files).filter(reportInvalid).length === 0) return;
    event.preventDefault();
    event.stopPropagation();
  };

  const handleChange = () => {
    const html = editor.blocksToHTMLLossy(withoutEmptyMedia(editor.document));
    // An empty document still holds markup such as <p></p>.
    const hasContent =
      /<(table|hr|img|video)/i.test(html) || html.replace(/<[^>]*>|\uFFFC/g, '').trim() !== '';
    onChange(hasContent ? html : '');
  };

  return (
    // These handlers only guard the form and the editor, which provides the interaction.
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions
    <div
      className='border-input rounded-lg border'
      onBlur={onBlur}
      // The panel that embeds a link is a form of its own. Its submit must stop here, or it
      // would also save the form around the editor.
      onSubmit={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
      onDropCapture={(e) => filterFiles(e, e.dataTransfer)}
      onPasteCapture={(e) => filterFiles(e, e.clipboardData)}
    >
      {/* The fixed toolbar replaces the one that floats over a selection. */}
      <BlockNoteView
        editor={editor}
        theme={resolvedTheme === 'dark' ? 'dark' : 'light'}
        onChange={handleChange}
        formattingToolbar={false}
        renderEditor={false}
      >
        <RichTextToolbar />
        {/* Long content scrolls in here, so the toolbar stays within reach. */}
        <div className='max-h-[60vh] min-h-72 overflow-y-auto py-3'>
          <BlockNoteViewEditor />
        </div>
      </BlockNoteView>
    </div>
  );
}
