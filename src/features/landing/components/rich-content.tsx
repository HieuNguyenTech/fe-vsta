import { sanitizeContent } from '@/features/introduction/server';
import { isHtml } from '@/lib/rich-text';

/** Content written in the dashboard, sanitized before it is shown. */
export function RichContent({ content }: { content: string }) {
  if (!isHtml(content)) {
    return <div className='vsta-rich-text whitespace-pre-line'>{content}</div>;
  }
  // A wide table scrolls on its own, without dragging the text around it along.
  const html = sanitizeContent(content)
    .replaceAll('<table', '<div class="vsta-table"><table')
    .replaceAll('</table>', '</table></div>');
  return <div className='vsta-rich-text' dangerouslySetInnerHTML={{ __html: html }} />;
}
