'use client';

import { useRef, useState, type DragEvent } from 'react';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { cn, formatBytes } from '@/lib/utils';

interface FileDropzoneProps {
  file?: File;
  onChange: (file?: File) => void;
  /** Comma-separated MIME types and extensions the box takes. */
  accept: string;
  /** In bytes. */
  maxSize?: number;
  /** Shown inside the empty box. */
  prompt: string;
  hint?: string;
  /** `{size}` is the size of the rejected file, `{max}` the limit. */
  tooLarge?: string;
  wrongType?: string;
  removeLabel: string;
  /** A file already saved: shown while no new one is chosen. */
  currentName?: string;
  invalid?: boolean;
  id?: string;
}

/** A box to drop or pick one file; it shows the chosen file, or why one was refused. */
export function FileDropzone({
  file,
  onChange,
  accept,
  maxSize,
  prompt,
  hint,
  tooLarge,
  wrongType,
  removeLabel,
  currentName,
  invalid,
  id
}: FileDropzoneProps) {
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string>();

  function choose(next?: File) {
    if (input.current) input.current.value = '';
    if (!next) return;
    const allowed = accept.split(',').map((item) => item.trim().toLowerCase());
    const extension = `.${next.name.split('.').pop()?.toLowerCase()}`;
    if (!allowed.includes(next.type.toLowerCase()) && !allowed.includes(extension)) {
      setError(wrongType ?? hint);
    } else if (maxSize && next.size > maxSize) {
      setError(
        (tooLarge ?? hint ?? '')
          .replace('{size}', formatBytes(next.size))
          .replace('{max}', formatBytes(maxSize))
      );
    } else {
      setError(undefined);
      onChange(next);
    }
  }

  function onDrop(event: DragEvent) {
    event.preventDefault();
    setDragging(false);
    choose(event.dataTransfer.files[0]);
  }

  const shown = file ? { name: file.name, size: formatBytes(file.size) } : undefined;

  return (
    <div className='space-y-2'>
      <input
        ref={input}
        id={id}
        type='file'
        accept={accept}
        className='sr-only'
        tabIndex={-1}
        onChange={(event) => choose(event.target.files?.[0])}
      />
      {shown ? (
        <div className='bg-muted/40 flex items-center gap-3 rounded-lg border p-3'>
          <span className='bg-primary/10 text-primary flex size-10 shrink-0 items-center justify-center rounded-md'>
            <Icons.page aria-hidden className='size-5' />
          </span>
          <div className='min-w-0 flex-1'>
            <p className='truncate text-sm font-medium'>{shown.name}</p>
            <p className='text-muted-foreground text-xs'>{shown.size}</p>
          </div>
          <Button
            type='button'
            variant='ghost'
            size='icon'
            aria-label={removeLabel}
            onClick={() => {
              setError(undefined);
              onChange(undefined);
            }}
          >
            <Icons.close className='size-4' />
          </Button>
        </div>
      ) : (
        <button
          type='button'
          onClick={() => input.current?.click()}
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={cn(
            'text-muted-foreground hover:bg-muted/40 flex w-full flex-col items-center gap-2 rounded-lg border-2 border-dashed px-4 py-6 text-center transition',
            'focus-visible:ring-ring focus-visible:ring-2 focus-visible:outline-none',
            dragging && 'border-primary bg-primary/5',
            (error || invalid) && 'border-destructive/60'
          )}
        >
          <Icons.upload aria-hidden className='size-7' />
          <span className='text-foreground text-sm font-medium'>{prompt}</span>
          {hint && <span className='text-xs'>{hint}</span>}
          {currentName && (
            <span className='bg-muted text-foreground mt-1 max-w-full truncate rounded-md px-2 py-1 text-xs'>
              {currentName}
            </span>
          )}
        </button>
      )}
      {error && (
        <p
          role='alert'
          className='text-destructive bg-destructive/10 flex items-start gap-2 rounded-md px-3 py-2 text-xs'
        >
          <Icons.warning aria-hidden className='mt-0.5 size-4 shrink-0' />
          <span className='break-all'>{error}</span>
        </p>
      )}
    </div>
  );
}
