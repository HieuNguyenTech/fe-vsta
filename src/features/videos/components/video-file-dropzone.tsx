'use client';

import { useRef, useState, type DragEvent } from 'react';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { cn, formatBytes } from '@/lib/utils';

/** What the box takes unless told otherwise. */
const VIDEO_TYPES = 'video/mp4,video/webm,video/ogg,video/quicktime';

interface VideoFileDropzoneProps {
  file?: File;
  onChange: (file?: File) => void;
  maxSize: number;
  /** Shown inside the empty box. */
  prompt: string;
  hint: string;
  /** `{name}` is the rejected file, `{size}` its size. */
  tooLarge: string;
  notVideo: string;
  /** Comma-separated MIME types the box takes; videos by default. */
  accept?: string;
  removeLabel: string;
  /** Lets the box stretch to the height of its parent. */
  fill?: boolean;
  /** Icon of the chosen file; a video by default. */
  icon?: keyof typeof Icons;
}

/** A box to drop or pick one video file; it shows the chosen file, or why one was refused. */
export function VideoFileDropzone({
  file,
  onChange,
  maxSize,
  prompt,
  hint,
  tooLarge,
  notVideo,
  accept = VIDEO_TYPES,
  removeLabel,
  fill,
  icon = 'video'
}: VideoFileDropzoneProps) {
  const FileIcon = Icons[icon];
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string>();

  function choose(next?: File) {
    if (!next) return;
    const acceptedTypes = accept.split(',').map((item) => item.trim().toLowerCase());
    const fileName = next.name.toLowerCase();
    const matchesType = acceptedTypes.some((accepted) => {
      if (accepted.startsWith('.')) return fileName.endsWith(accepted);
      if (accepted.endsWith('/*')) return next.type.startsWith(accepted.slice(0, -1));
      return next.type.toLowerCase() === accepted;
    });

    if (!matchesType) {
      setError(notVideo);
    } else if (next.size > maxSize) {
      setError(
        tooLarge.replace('{size}', formatBytes(next.size)).replace('{max}', formatBytes(maxSize))
      );
    } else {
      setError(undefined);
      onChange(next);
    }
    if (input.current) input.current.value = '';
  }

  function onDrop(event: DragEvent) {
    event.preventDefault();
    setDragging(false);
    choose(event.dataTransfer.files[0]);
  }

  return (
    <div className={cn('space-y-2', fill && 'flex flex-1 flex-col')}>
      <input
        ref={input}
        type='file'
        accept={accept}
        className='sr-only'
        tabIndex={-1}
        onChange={(event) => choose(event.target.files?.[0])}
      />
      {file ? (
        <div className='bg-muted/40 flex items-center gap-3 rounded-lg border p-3'>
          <span className='bg-primary/10 text-primary flex size-10 shrink-0 items-center justify-center rounded-md'>
            <FileIcon aria-hidden className='size-5' />
          </span>
          <div className='min-w-0 flex-1'>
            <p className='truncate text-sm font-medium'>{file.name}</p>
            <p className='text-muted-foreground text-xs'>{formatBytes(file.size)}</p>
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
            'text-muted-foreground hover:bg-muted/40 flex w-full flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed px-4 py-8 text-center transition',
            fill && 'flex-1',
            'focus-visible:ring-ring focus-visible:ring-2 focus-visible:outline-none',
            dragging && 'border-primary bg-primary/5',
            error && 'border-destructive/60'
          )}
        >
          <Icons.upload aria-hidden className='size-8' />
          <span className='text-foreground text-sm font-medium'>{prompt}</span>
          <span className='text-xs'>{hint}</span>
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
