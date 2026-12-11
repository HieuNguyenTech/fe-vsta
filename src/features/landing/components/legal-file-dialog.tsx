'use client';

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog';

/** A footer link that opens a PDF file in a dialog, without leaving the page. */
export function LegalFileDialog({
  label,
  url,
  className
}: {
  label: string;
  url: string;
  className?: string;
}) {
  return (
    <Dialog>
      <DialogTrigger className={className}>{label}</DialogTrigger>
      <DialogContent className='flex h-[90vh] flex-col gap-4 sm:max-w-4xl'>
        <DialogHeader>
          <DialogTitle>{label}</DialogTitle>
        </DialogHeader>
        {/* oxlint-disable-next-line react/iframe-missing-sandbox -- a sandbox stops the browser's PDF viewer. */}
        <iframe src={url} title={label} className='min-h-0 w-full flex-1 rounded-md border' />
      </DialogContent>
    </Dialog>
  );
}
