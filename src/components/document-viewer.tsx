import { getViewerUrl, isDocxUrl } from '@/lib/document-file';
import { cn } from '@/lib/utils';

/** Reads a PDF or .docx file inside the page. */
export function DocumentViewer({
  url,
  title,
  page,
  className
}: {
  url: string;
  title: string;
  /** Page a PDF opens at; a Word file has no fixed pages. */
  page?: number;
  className?: string;
}) {
  const src = getViewerUrl(url);

  return (
    <iframe
      title={title}
      src={page && !isDocxUrl(url) ? `${src}#page=${page}` : src}
      loading='lazy'
      className={cn('min-h-[720px] w-full bg-white', className)}
    />
  );
}
