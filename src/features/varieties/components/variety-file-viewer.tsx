'use client';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';

/**
 * Shows a decision file in the page. `url` is the file's address under `/api/backend`: the proxy
 * serves a PDF inline when asked with `?inline=1`, instead of saving it.
 */
export function VarietyFileViewer({
  url,
  name,
  onClose
}: {
  url: string;
  name: string;
  onClose: () => void;
}) {
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className='flex h-[90vh] min-w-0 flex-col gap-3 overflow-hidden sm:max-w-5xl'>
        <DialogHeader>
          <DialogTitle className='truncate pr-8'>{name}</DialogTitle>
          <DialogDescription className='sr-only'>{name}</DialogDescription>
        </DialogHeader>
        <iframe
          title={name}
          src={`${url}?inline=1`}
          className='min-h-0 w-full flex-1 rounded-md border'
        />
      </DialogContent>
    </Dialog>
  );
}
