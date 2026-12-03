'use client';

import { Icons } from '@/components/icons';
import Image from 'next/image';
import * as React from 'react';
import Dropzone, { type DropzoneProps, type FileRejection } from 'react-dropzone';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog';
import { Progress } from '@/components/ui/progress';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useControllableState } from '@/hooks/use-controllable-state';
import { cn, formatBytes } from '@/lib/utils';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { interpolate } from '@/i18n/format';

export interface FileUploaderProps extends React.HTMLAttributes<HTMLDivElement> {
  /**
   * Value of the uploader.
   * @type File[]
   * @default undefined
   * @example value={files}
   */
  value?: File[];

  /**
   * Function to be called when the value changes.
   * @type React.Dispatch<React.SetStateAction<File[]>>
   * @default undefined
   * @example onValueChange={(files) => setFiles(files)}
   */
  onValueChange?: React.Dispatch<React.SetStateAction<File[]>>;

  /**
   * Function to be called when files are uploaded.
   * @type (files: File[]) => Promise<void>
   * @default undefined
   * @example onUpload={(files) => uploadFiles(files)}
   */
  onUpload?: (files: File[]) => Promise<void>;

  /**
   * Progress of the uploaded files.
   * @type Record<string, number> | undefined
   * @default undefined
   * @example progresses={{ "file1.png": 50 }}
   */
  progresses?: Record<string, number>;

  /**
   * Accepted file types for the uploader.
   * @type { [key: string]: string[]}
   * @default
   * ```ts
   * { "image/*": [] }
   * ```
   * @example accept={["image/png", "image/jpeg"]}
   */
  accept?: DropzoneProps['accept'];

  /**
   * Maximum file size for the uploader.
   * @type number | undefined
   * @default 1024 * 1024 * 2 // 2MB
   * @example maxSize={1024 * 1024 * 2} // 2MB
   */
  maxSize?: DropzoneProps['maxSize'];

  /**
   * Maximum number of files for the uploader.
   * @type number | undefined
   * @default 1
   * @example maxFiles={5}
   */
  maxFiles?: DropzoneProps['maxFiles'];

  /**
   * Whether the uploader should accept multiple files.
   * @type boolean
   * @default false
   * @example multiple
   */
  multiple?: boolean;

  /**
   * Whether the uploader is disabled.
   * @type boolean
   * @default false
   * @example disabled
   */
  disabled?: boolean;

  /**
   * Address of the image that is already saved. Shown inside the box until another one is chosen.
   * Used by single file uploaders only.
   */
  currentUrl?: string;

  /** Offers to remove the saved image. */
  onRemoveCurrent?: () => void;

  /** Alternative text of the image in the box. */
  previewAlt?: string;

  /**
   * A small box for a single image, such as an avatar: the hints and the file name are left out
   * and the buttons shrink. The width is set by the parent.
   * @default false
   */
  compact?: boolean;
}

export function FileUploader(props: FileUploaderProps) {
  const {
    value: valueProp,
    onValueChange,
    onUpload,
    progresses,
    accept = { 'image/*': [] },
    maxSize = 1024 * 1024 * 2,
    maxFiles = 1,
    multiple = false,
    disabled = false,
    className,
    currentUrl,
    onRemoveCurrent,
    previewAlt,
    compact = false,
    ...dropzoneProps
  } = props;
  // One file only: it is shown inside the box, and another one replaces it.
  const single = maxFiles === 1 && !multiple;
  const { t } = useDashboardI18n();

  const [files, setFiles] = useControllableState({
    prop: valueProp,
    onChange: onValueChange
  });

  const onDrop = React.useCallback(
    (acceptedFiles: File[], rejectedFiles: FileRejection[]) => {
      if (single && acceptedFiles.length > 1) {
        toast.error(t.upload.oneAtATime);
        return;
      }

      if (!single && (files?.length ?? 0) + acceptedFiles.length > maxFiles) {
        toast.error(interpolate(t.upload.tooMany, { count: maxFiles }));
        return;
      }

      const newFiles = acceptedFiles.map((file) =>
        Object.assign(file, {
          preview: URL.createObjectURL(file)
        })
      );

      // A rejected file must not take away the one already chosen.
      const kept = single && newFiles.length > 0 ? [] : (files ?? []);
      const updatedFiles = [...kept, ...newFiles];

      setFiles(updatedFiles);

      if (rejectedFiles.length > 0) {
        rejectedFiles.forEach(({ file }) => {
          toast.error(interpolate(t.upload.rejected, { name: file.name }));
        });
      }

      if (onUpload && updatedFiles.length > 0 && updatedFiles.length <= maxFiles) {
        const count = updatedFiles.length;

        toast.promise(onUpload(updatedFiles), {
          loading: interpolate(t.upload.uploading, { count }),
          success: () => {
            setFiles([]);
            return interpolate(t.upload.uploaded, { count });
          },
          error: interpolate(t.upload.failed, { count })
        });
      }
    },

    [files, maxFiles, single, onUpload, setFiles, t]
  );

  function onRemove(index: number) {
    if (!files) return;
    const newFiles = files.filter((_, i) => i !== index);
    setFiles(newFiles);
    onValueChange?.(newFiles);
  }

  // Revoke preview url when component unmounts
  React.useEffect(() => {
    return () => {
      if (!files) return;
      files.forEach((file) => {
        if (isFileWithPreview(file)) {
          URL.revokeObjectURL(file.preview);
        }
      });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const isDisabled = disabled || (!single && (files?.length ?? 0) >= maxFiles);
  const file = single ? files?.[0] : undefined;
  const hasImage = single && Boolean(file || currentUrl);
  // Taking back a chosen file brings the saved image back; only then can that one be removed.
  const remove = file ? () => onRemove(0) : onRemoveCurrent;
  const image = file ? (
    <FilePreview file={file} alt={previewAlt ?? file.name} />
  ) : currentUrl ? (
    <Preview src={currentUrl} alt={previewAlt ?? ''} />
  ) : null;

  return (
    <div className='relative flex flex-col gap-6 overflow-hidden'>
      <Dropzone
        onDrop={onDrop}
        accept={accept}
        maxSize={maxSize}
        maxFiles={maxFiles}
        multiple={maxFiles > 1 || multiple}
        disabled={isDisabled}
      >
        {({ getRootProps, getInputProps, isDragActive }) => (
          // The image buttons sit beside the box, so pressing them does not open the file dialog.
          <div className='relative'>
            <div
              {...getRootProps()}
              className={cn(
                'group border-muted-foreground/25 hover:bg-muted/25 relative grid h-52 w-full cursor-pointer place-items-center rounded-lg border-2 border-dashed px-5 py-2.5 text-center transition',
                'ring-offset-background focus-visible:ring-ring focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-hidden',
                compact && 'h-28 px-1.5 py-1',
                isDragActive && 'border-muted-foreground/50',
                isDisabled && 'pointer-events-none opacity-60',
                hasImage && 'overflow-hidden p-0',
                className
              )}
              {...dropzoneProps}
            >
              <input {...getInputProps()} aria-label={t.upload.label} />
              {hasImage ? (
                <>
                  {image}
                  <span
                    className={cn(
                      'bg-background/85 text-foreground absolute inset-x-0 bottom-0 flex flex-col px-3 py-1.5 text-xs backdrop-blur-sm',
                      compact && 'items-center px-1 py-1 text-[10px]',
                      isDragActive && 'inset-0 items-center justify-center text-sm font-medium'
                    )}
                  >
                    {isDragActive ? (
                      t.upload.drop
                    ) : (
                      <>
                        {file && !compact && (
                          <span className='truncate font-medium'>
                            {file.name} · {formatBytes(file.size)}
                          </span>
                        )}
                        <span className='text-muted-foreground'>{t.upload.replace}</span>
                      </>
                    )}
                  </span>
                </>
              ) : isDragActive ? (
                compact ? (
                  <Icons.upload className='text-muted-foreground size-7' aria-hidden='true' />
                ) : (
                  <div className='flex flex-col items-center justify-center gap-4 sm:px-5'>
                    <div className='rounded-full border border-dashed p-3'>
                      <Icons.upload className='text-muted-foreground size-7' aria-hidden='true' />
                    </div>
                    <p className='text-muted-foreground font-medium'>{t.upload.drop}</p>
                  </div>
                )
              ) : single && compact ? (
                <div className='text-muted-foreground flex flex-col items-center justify-center gap-1'>
                  <Icons.imagePlus aria-hidden='true' className='size-8' stroke={1} />
                  <span className='text-primary text-[11px] font-bold'>{t.upload.choose}</span>
                </div>
              ) : single ? (
                <div className='text-muted-foreground flex flex-col items-center justify-center gap-2'>
                  <Icons.imagePlus aria-hidden='true' className='size-12' stroke={1} />
                  <p className='text-sm'>
                    <span className='block italic'>{t.upload.dragImage}</span>
                    <span className='text-primary block font-bold'>{t.upload.choose}</span>
                  </p>
                  <p className='text-xs'>
                    {interpolate(t.upload.limitOne, { size: formatBytes(maxSize) })}
                  </p>
                </div>
              ) : (
                <div className='flex flex-col items-center justify-center gap-4 sm:px-5'>
                  <div className='rounded-full border border-dashed p-3'>
                    <Icons.upload className='text-muted-foreground size-7' aria-hidden='true' />
                  </div>
                  <div className='space-y-px'>
                    <p className='text-muted-foreground font-medium'>{t.upload.dragOrClick}</p>
                    <p className='text-muted-foreground/70 text-sm'>
                      {maxFiles > 1
                        ? interpolate(t.upload.limitMany, {
                            count: maxFiles === Infinity ? t.upload.multiple : maxFiles,
                            size: formatBytes(maxSize)
                          })
                        : interpolate(t.upload.limitOne, { size: formatBytes(maxSize) })}
                    </p>
                  </div>
                </div>
              )}
            </div>
            {hasImage && (
              <div
                className={cn(
                  'absolute top-2 right-2 flex gap-2',
                  compact && 'top-1 right-1 gap-1'
                )}
              >
                <Dialog>
                  <DialogTrigger
                    render={
                      <Button
                        type='button'
                        variant='secondary'
                        size='icon'
                        className={cn('size-8 rounded-full shadow-sm', compact && 'size-6')}
                      />
                    }
                  >
                    <Icons.eye />
                    <span className='sr-only'>{t.upload.view}</span>
                  </DialogTrigger>
                  <DialogContent className='sm:max-w-5xl'>
                    <DialogHeader>
                      <DialogTitle className='truncate pr-8'>
                        {previewAlt || file?.name || t.upload.view}
                      </DialogTitle>
                    </DialogHeader>
                    <div className='relative h-[75vh] overflow-hidden rounded-md'>{image}</div>
                  </DialogContent>
                </Dialog>
                {remove && !isDisabled && (
                  <Button
                    type='button'
                    variant='secondary'
                    size='icon'
                    onClick={remove}
                    className={cn('size-8 rounded-full shadow-sm', compact && 'size-6')}
                  >
                    <Icons.close />
                    <span className='sr-only'>{t.upload.remove}</span>
                  </Button>
                )}
              </div>
            )}
          </div>
        )}
      </Dropzone>
      {!single && files?.length ? (
        <ScrollArea className='h-fit w-full px-3'>
          <div className='max-h-48 space-y-4'>
            {files?.map((file, index) => (
              <FileCard
                key={index}
                file={file}
                onRemove={() => onRemove(index)}
                progress={progresses?.[file.name]}
              />
            ))}
          </div>
        </ScrollArea>
      ) : null}
    </div>
  );
}

function Preview({ src, alt }: { src: string; alt: string }) {
  return (
    // Saved images live on the backend, whose host differs between environments.
    <Image src={src} alt={alt} fill unoptimized className='bg-muted object-contain' />
  );
}

/** A file that is not uploaded yet, shown from an address that lives as long as the preview. */
function FilePreview({ file, alt }: { file: File; alt: string }) {
  const show = React.useCallback(
    (image: HTMLImageElement) => {
      const url = URL.createObjectURL(file);
      image.src = url;
      return () => URL.revokeObjectURL(url);
    },
    [file]
  );

  return (
    // A local file: there is nothing for `next/image` to optimize.
    // oxlint-disable-next-line next/no-img-element
    <img ref={show} alt={alt} className='bg-muted absolute inset-0 size-full object-contain' />
  );
}

interface FileCardProps {
  file: File;
  onRemove: () => void;
  progress?: number;
}

function FileCard({ file, progress, onRemove }: FileCardProps) {
  const { t } = useDashboardI18n();

  return (
    <div className='relative flex items-center space-x-4'>
      <div className='flex flex-1 space-x-4'>
        {isFileWithPreview(file) ? (
          <Image
            src={file.preview}
            alt={file.name}
            width={48}
            height={48}
            loading='lazy'
            className='aspect-square shrink-0 rounded-md object-cover'
          />
        ) : null}
        <div className='flex w-full flex-col gap-2'>
          <div className='space-y-px'>
            <p className='text-foreground/80 line-clamp-1 text-sm font-medium'>{file.name}</p>
            <p className='text-muted-foreground text-xs'>{formatBytes(file.size)}</p>
          </div>
          {progress ? <Progress value={progress} /> : null}
        </div>
      </div>
      <div className='flex items-center gap-2'>
        <Button
          type='button'
          variant='ghost'
          size='icon'
          onClick={onRemove}
          disabled={progress !== undefined && progress < 100}
          className='size-8 rounded-full'
        >
          <Icons.close className='text-muted-foreground' />
          <span className='sr-only'>{t.upload.remove}</span>
        </Button>
      </div>
    </div>
  );
}

function isFileWithPreview(file: File): file is File & { preview: string } {
  return 'preview' in file && typeof file.preview === 'string';
}
