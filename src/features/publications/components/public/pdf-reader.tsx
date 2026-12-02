'use client';

import { createContext, useCallback, useContext, useState } from 'react';

const ReaderContext = createContext<{ page: number; goTo: (page: number) => void } | null>(null);

/** Shares the page the reader shows between the table of contents and the reader. */
export function ReaderProvider({
  initialPage = 1,
  children
}: {
  initialPage?: number;
  children: React.ReactNode;
}) {
  const [page, setPage] = useState(initialPage);
  const goTo = useCallback((next: number) => {
    setPage(next);
    // The reader sits further down the page: bring it into view.
    document.getElementById('reader')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  return <ReaderContext.Provider value={{ page, goTo }}>{children}</ReaderContext.Provider>;
}

/** An entry of the table of contents: it opens the reader at that page, without leaving the page. */
export function ContentsEntry({
  page,
  className,
  children
}: {
  page: number;
  className?: string;
  children: React.ReactNode;
}) {
  const reader = useContext(ReaderContext);
  return (
    <button type='button' onClick={() => reader?.goTo(page)} className={className}>
      {children}
    </button>
  );
}

/** The PDF, opened at the page the person chose. */
export function PdfFrame({
  src,
  title,
  className
}: {
  src: string;
  title: string;
  className?: string;
}) {
  const reader = useContext(ReaderContext);
  const page = reader?.page ?? 1;

  return (
    // A new frame for each page: the viewer of every browser then opens at that page.
    <iframe key={page} src={`${src}#page=${page}`} title={title} className={className} />
  );
}
