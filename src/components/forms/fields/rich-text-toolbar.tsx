'use client';

import { useRef } from 'react';
import { FilePanelExtension } from '@blocknote/core/extensions';
import {
  getFormattingToolbarItems,
  useBlockNoteEditor,
  useComponentsContext
} from '@blocknote/react';
import { toast } from 'sonner';
import { Icons } from '@/components/icons';
import { docxToHtml, polishBlocks } from '@/lib/import-docx';
import { interpolate } from '@/i18n/format';
import { useDashboardI18n } from '@/i18n/dashboard/provider';

const EMPTY_ROW = { cells: ['', '', ''] };

/** Always visible above the editor, so formatting does not depend on typing "/". */
export function RichTextToolbar() {
  const { t } = useDashboardI18n();
  const editor = useBlockNoteEditor();
  const Components = useComponentsContext()!;
  const fileInput = useRef<HTMLInputElement>(null);
  const { Root, Button } = Components.FormattingToolbar;

  // An empty paragraph is turned into the new block; otherwise it goes below.
  const insertBlock = (block: Parameters<typeof editor.insertBlocks>[0][number]) => {
    const current = editor.getTextCursorPosition().block;
    const isEmptyParagraph =
      current.type === 'paragraph' && Array.isArray(current.content) && !current.content.length;
    const [inserted] = isEmptyParagraph
      ? editor.replaceBlocks([current], [block]).insertedBlocks
      : editor.insertBlocks([block], current, 'after');
    // Dividers and media hold no text, so the cursor needs a paragraph after them.
    if (block.type === 'divider' || block.type === 'image' || block.type === 'video') {
      const [next] = editor.insertBlocks([{ type: 'paragraph' }], inserted, 'after');
      editor.setTextCursorPosition(next);
    } else {
      editor.setTextCursorPosition(inserted);
    }
    editor.focus();
    return inserted;
  };

  // Adds an empty media block and opens its panel, to upload a file or paste a link.
  const insertMedia = (type: 'image' | 'video') => {
    const block = insertBlock({ type });
    editor.getExtension(FilePanelExtension)?.showMenu(block.id);
  };

  // Turns the current block into a list item, and back into a paragraph.
  const toggleList = (type: 'bulletListItem' | 'numberedListItem') => {
    const current = editor.getTextCursorPosition().block;
    const selected = editor.getSelection()?.blocks ?? [current];
    const next = selected.every((block) => block.type === type) ? 'paragraph' : type;
    for (const block of selected) {
      // Tables, dividers and media have no text to put in a list.
      if (Array.isArray(block.content)) {
        editor.updateBlock(block, { type: next });
      }
    }
    editor.focus();
  };

  // Puts the content of a Word file where the cursor is.
  const importDoc = async (file: File) => {
    const name = file.name;
    const toastId = toast.loading(interpolate(t.editor.importing, { name }));
    try {
      const blocks = polishBlocks(editor.tryParseHTMLToBlocks(await docxToHtml(file)));
      if (blocks.length === 0) throw new Error('Empty document');
      const current = editor.getTextCursorPosition().block;
      const isEmptyParagraph =
        current.type === 'paragraph' && Array.isArray(current.content) && !current.content.length;
      if (isEmptyParagraph) editor.replaceBlocks([current], blocks);
      else editor.insertBlocks(blocks, current, 'after');
      toast.success(interpolate(t.editor.imported, { name }), { id: toastId });
    } catch {
      toast.error(interpolate(t.editor.importFailed, { name }), { id: toastId });
    }
  };

  const actions = [
    {
      label: t.editor.undo,
      icon: Icons.undo,
      onClick: () => {
        editor.undo();
      }
    },
    {
      label: t.editor.redo,
      icon: Icons.redo,
      onClick: () => {
        editor.redo();
      }
    },
    { label: t.editor.bulletList, icon: Icons.list, onClick: () => toggleList('bulletListItem') },
    {
      label: t.editor.numberedList,
      icon: Icons.listNumbers,
      onClick: () => toggleList('numberedListItem')
    },
    { label: t.editor.image, icon: Icons.media, onClick: () => insertMedia('image') },
    { label: t.editor.video, icon: Icons.video, onClick: () => insertMedia('video') },
    {
      label: t.editor.table,
      icon: Icons.table,
      onClick: () =>
        insertBlock({
          type: 'table',
          content: { type: 'tableContent', rows: [EMPTY_ROW, EMPTY_ROW, EMPTY_ROW] }
        })
    },
    { label: t.editor.importDoc, icon: Icons.upload, onClick: () => fileInput.current?.click() },
    { label: t.editor.divider, icon: Icons.minus, onClick: () => insertBlock({ type: 'divider' }) }
  ];

  return (
    <Root
      className='bg-background sticky top-0 z-10 w-full max-w-full flex-wrap rounded-b-none border-0 border-b shadow-none'
      trapFocus={false}
    >
      {actions.map(({ label, icon: Icon, onClick }) => (
        <Button
          key={label}
          label={label}
          mainTooltip={label}
          icon={<Icon className='size-4' />}
          onClick={onClick}
        />
      ))}
      {getFormattingToolbarItems()}
      <input
        ref={fileInput}
        type='file'
        hidden
        accept='.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document'
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (file) void importDoc(file);
        }}
      />
    </Root>
  );
}
