'use client';

import { useState, type ReactNode } from 'react';
import { useDropzone } from 'react-dropzone';
import { toast } from 'sonner';
import { Icons } from '@/components/icons';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { LoadingButton } from '@/components/ui/loading-button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import { cn } from '@/lib/utils';

/** One row of the file: what it gives, and what is wrong with it. */
export type ImportRow<T> = { line: number; item: T; errors: string[] };

export type ImportPreview<T> = { rows: ImportRow<T>[] } | { headerError: string };

/** `row` counts the items sent from 1; `label` names the item, such as an email. */
export type ImportResult = {
  created: number;
  failed: { row: number; label: string; message: string }[];
};

export type ImportColumn<T> = { header: string; cell: (item: T) => ReactNode; className?: string };

type Step = 'upload' | 'review';

type ImportDialogProps<T> = {
  title: string;
  description?: string;
  /** What one row of the file is, such as `hội viên`. */
  noun: string;
  onDownloadTemplate: () => void;
  read: (file: File) => Promise<ImportPreview<T>>;
  columns: ImportColumn<T>[];
  maxRows: number;
  /** More choices under the file, such as whether to send mail. */
  options?: ReactNode;
  /** Shown above the rows, such as what the choices will do. */
  reviewNote?: ReactNode;
  onImport: (items: T[]) => Promise<ImportResult>;
  onClose: () => void;
};

/**
 * Two steps: choose the file, then check its rows before anything is added. The template holds
 * the details of each column.
 */
export function ImportDialog<T>({
  title,
  description,
  noun,
  onDownloadTemplate,
  read,
  columns,
  maxRows,
  options,
  reviewNote,
  onImport,
  onClose
}: ImportDialogProps<T>) {
  const [step, setStep] = useState<Step>('upload');
  const [file, setFile] = useState<File>();
  const [checking, setChecking] = useState(false);
  const [importing, setImporting] = useState(false);
  const [problem, setProblem] = useState<string>();
  const [rows, setRows] = useState<ImportRow<T>[]>([]);
  const [onlyErrors, setOnlyErrors] = useState(false);
  const [failures, setFailures] = useState<ImportResult['failed']>();

  const valid = rows.filter((row) => !row.errors.length);
  const invalidCount = rows.length - valid.length;
  const tooMany = valid.length > maxRows;
  const shown = onlyErrors ? rows.filter((row) => row.errors.length) : rows;

  const dropzone = useDropzone({
    accept: {
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
      'text/csv': ['.csv']
    },
    multiple: false,
    onDropAccepted: ([chosen]) => {
      setFile(chosen);
      setProblem(undefined);
    },
    onDropRejected: () => toast.error('Chỉ nhận một file .xlsx hoặc .csv.')
  });

  /** Reads the file; the review step opens only when it has rows to show. */
  async function check() {
    if (!file) return;
    setChecking(true);
    setProblem(undefined);
    try {
      const result = await read(file);
      if ('headerError' in result) {
        setProblem(
          `File thiếu cột bắt buộc: ${result.headerError}. Hãy dùng dòng tiêu đề của file mẫu.`
        );
      } else if (!result.rows.length) {
        setProblem('File không có dòng dữ liệu nào.');
      } else {
        setRows(result.rows);
        setOnlyErrors(false);
        setFailures(undefined);
        setStep('review');
      }
    } catch {
      setProblem('Không đọc được file. Hãy dùng file mẫu và lưu dạng .xlsx.');
    } finally {
      setChecking(false);
    }
  }

  async function submit() {
    setImporting(true);
    try {
      const { created, failed } = await onImport(valid.map((row) => row.item));
      if (created) toast.success(`Đã thêm ${created} ${noun}.`);
      if (!failed.length) return onClose();
      // `row` counts the items sent; show the line of the file instead.
      setFailures(failed.map((item) => ({ ...item, row: valid[item.row - 1]?.line ?? item.row })));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Nhập dữ liệu thất bại.');
    } finally {
      setImporting(false);
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !importing && onClose()}>
      <DialogContent className='flex max-h-[90vh] flex-col sm:max-w-5xl'>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>

        <Steps step={step} />

        <div className='-mx-1 flex-1 space-y-4 overflow-y-auto px-1'>
          {step === 'upload' ? (
            <>
              <div className='bg-muted/40 space-y-2 rounded-md border p-4 text-sm'>
                <p className='flex items-center gap-2 font-medium'>
                  <Icons.info aria-hidden className='size-4' />
                  Hướng dẫn
                </p>
                <ol className='text-muted-foreground list-decimal space-y-1 pl-5'>
                  <li>
                    <button
                      type='button'
                      className='text-primary font-medium underline underline-offset-4'
                      onClick={onDownloadTemplate}
                    >
                      Tải file mẫu
                    </button>
                    , mở bằng Excel hoặc Google Sheets.
                  </li>
                  <li>
                    Điền mỗi {noun} một dòng, từ dòng 5. Ghi chú từng cột nằm ngay trong file.
                  </li>
                  <li>Lưu file, kéo thả vào ô bên dưới rồi bấm “Kiểm tra”.</li>
                </ol>
              </div>

              <div
                {...dropzone.getRootProps()}
                className={cn(
                  'flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed p-6 text-center transition-colors',
                  'hover:border-primary/60 hover:bg-muted/40',
                  dropzone.isDragActive && 'border-primary bg-primary/5',
                  file && 'border-primary/50'
                )}
              >
                <input {...dropzone.getInputProps()} />
                <div className='bg-muted rounded-full p-3'>
                  {file ? (
                    <Icons.fileTypeXls aria-hidden className='text-primary size-6' />
                  ) : (
                    <Icons.upload aria-hidden className='text-muted-foreground size-6' />
                  )}
                </div>
                {file ? (
                  <>
                    <p className='text-sm font-medium'>{file.name}</p>
                    <p className='text-muted-foreground text-xs'>
                      {(file.size / 1024).toFixed(1)} KB · Kéo thả hoặc bấm để chọn file khác
                    </p>
                  </>
                ) : (
                  <>
                    <p className='text-sm font-medium'>
                      {dropzone.isDragActive ? 'Thả file vào đây' : 'Kéo thả file vào đây'}
                    </p>
                    <p className='text-muted-foreground text-xs'>
                      hoặc <span className='text-primary underline'>bấm để chọn file</span> · .xlsx,
                      .csv
                    </p>
                  </>
                )}
              </div>

              {options}

              {problem && <Notice>{problem}</Notice>}
            </>
          ) : (
            <>
              <div className='flex flex-wrap items-center gap-2 text-sm'>
                <span className='text-muted-foreground'>{file?.name}:</span>
                <span>{rows.length} dòng</span>
                <Badge variant='secondary'>{valid.length} hợp lệ</Badge>
                {invalidCount > 0 && (
                  <Badge variant='destructive'>{invalidCount} có lỗi, sẽ bỏ qua</Badge>
                )}
                {invalidCount > 0 && (
                  <Button
                    variant='link'
                    size='sm'
                    className='h-auto p-0'
                    onClick={() => setOnlyErrors((value) => !value)}
                  >
                    {onlyErrors ? 'Hiện tất cả' : 'Chỉ hiện dòng lỗi'}
                  </Button>
                )}
                {reviewNote && (
                  <span className='text-muted-foreground ml-auto inline-flex items-center gap-1 text-xs'>
                    <Icons.info aria-hidden className='size-3.5' />
                    {reviewNote}
                  </span>
                )}
              </div>

              {tooMany && (
                <Notice>
                  Mỗi lần nhập tối đa {maxRows} {noun}. Hãy chia nhỏ file.
                </Notice>
              )}

              {failures && (
                <Notice>
                  <p className='font-medium'>{failures.length} dòng không thêm được.</p>
                  <ul className='mt-1 list-disc pl-5'>
                    {failures.map((item) => (
                      <li key={item.row}>
                        Dòng {item.row} ({item.label}): {item.message}
                      </li>
                    ))}
                  </ul>
                </Notice>
              )}

              <div className='max-h-[50vh] overflow-auto rounded-md border'>
                <Table>
                  <TableHeader className='bg-muted sticky top-0 z-10'>
                    <TableRow>
                      <TableHead className='w-14'>Dòng</TableHead>
                      {columns.map((column) => (
                        <TableHead key={column.header}>{column.header}</TableHead>
                      ))}
                      <TableHead>Kiểm tra</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {shown.map(({ line, item, errors }) => (
                      <TableRow
                        key={line}
                        className={cn(errors.length && 'bg-destructive/5 hover:bg-destructive/10')}
                      >
                        <TableCell className='text-muted-foreground'>{line}</TableCell>
                        {columns.map((column) => (
                          <TableCell key={column.header} className={column.className}>
                            {column.cell(item)}
                          </TableCell>
                        ))}
                        <TableCell className='min-w-48'>
                          {errors.length ? (
                            <ul className='text-destructive space-y-0.5 text-xs'>
                              {errors.map((error) => (
                                <li key={error}>{error}</li>
                              ))}
                            </ul>
                          ) : (
                            <span className='inline-flex items-center gap-1 text-xs text-emerald-600'>
                              <Icons.circleCheck aria-hidden className='size-4' />
                              Hợp lệ
                            </span>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </>
          )}
        </div>

        <DialogFooter>
          {step === 'upload' ? (
            <>
              <Button variant='outline' onClick={onClose}>
                Hủy
              </Button>
              <LoadingButton loading={checking} disabled={!file} onClick={() => void check()}>
                Kiểm tra
                <Icons.chevronRight aria-hidden className='size-4' />
              </LoadingButton>
            </>
          ) : failures ? (
            <Button onClick={onClose}>Đóng</Button>
          ) : (
            <>
              <Button
                variant='outline'
                onClick={() => setStep('upload')}
                disabled={importing}
                className='sm:mr-auto'
              >
                <Icons.chevronLeft aria-hidden className='size-4' />
                Quay lại
              </Button>
              <Button variant='outline' onClick={onClose} disabled={importing}>
                Hủy
              </Button>
              <LoadingButton
                loading={importing}
                disabled={!valid.length || tooMany}
                onClick={() => void submit()}
              >
                {valid.length ? `Nhập ${valid.length} ${noun}` : `Nhập ${noun}`}
              </LoadingButton>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Where the user is: 1. the file, 2. its rows. */
function Steps({ step }: { step: Step }) {
  const items: [Step, string][] = [
    ['upload', 'Tải file lên'],
    ['review', 'Kiểm tra dữ liệu']
  ];
  const current = items.findIndex(([key]) => key === step);
  return (
    <ol className='flex items-center gap-2 text-sm'>
      {items.map(([key, label], i) => (
        <li key={key} className='flex items-center gap-2'>
          {i > 0 && <span className={cn('h-px w-10', i <= current ? 'bg-primary' : 'bg-border')} />}
          <span
            className={cn(
              'flex size-6 items-center justify-center rounded-full border text-xs font-medium',
              i < current && 'border-primary bg-primary text-primary-foreground',
              i === current && 'border-primary text-primary',
              i > current && 'text-muted-foreground'
            )}
          >
            {i < current ? <Icons.check aria-hidden className='size-3.5' /> : i + 1}
          </span>
          <span className={cn(i === current ? 'font-medium' : 'text-muted-foreground')}>
            {label}
          </span>
        </li>
      ))}
    </ol>
  );
}

function Notice({ children }: { children: ReactNode }) {
  return (
    <div
      role='alert'
      className='border-destructive/30 bg-destructive/5 text-destructive flex gap-2 rounded-md border p-3 text-sm'
    >
      <Icons.alertCircle aria-hidden className='mt-0.5 size-4 shrink-0' />
      <div>{children}</div>
    </div>
  );
}
