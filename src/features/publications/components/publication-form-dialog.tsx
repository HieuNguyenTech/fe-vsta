'use client';

import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { interpolate } from '@/i18n/format';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import * as z from 'zod';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { FieldGroup, FieldLabel } from '@/components/ui/field';
import { LoadingButton } from '@/components/ui/loading-button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { useAuth } from '@/features/auth/components/auth-provider';
import { PERMISSIONS } from '@/features/auth/permissions';
import { VideoFileDropzone } from '@/features/videos/components/video-file-dropzone';
import { useAppForm } from '@/lib/form';
import { publicationMutations, publicationQueries } from '../api/queries';
import { MAX_PDF_SIZE } from '../api/service';
import type { Publication, PublicationPayload } from '../api/types';
import { PUBLICATION_KINDS } from '../kinds';
import { getPublicationSchema, type PublicationFormValues } from '../schemas/publication';

const DOCUMENT_TYPES =
  'application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document';

type FormValues = PublicationFormValues & { coverFile?: File[]; pdfFile?: File };

interface PublicationFormDialogProps {
  publication?: Publication;
  /** Suggested position of a new publication: after the last one. */
  nextOrder?: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function PublicationFormDialog({
  publication,
  nextOrder = 1,
  open,
  onOpenChange
}: PublicationFormDialogProps) {
  const isEdit = !!publication;
  const queryClient = useQueryClient();
  const { t } = useDashboardI18n();
  const schema = getPublicationSchema(t.validation);
  const [progress, setProgress] = useState(0);
  // The saved addresses of the images and file; emptied when the person removes them.
  const [coverUrl, setCoverUrl] = useState(publication?.coverUrl ?? '');
  const [pdfUrl, setPdfUrl] = useState(publication?.pdfUrl ?? '');

  // Every other publication can be offered as related reading.
  const all = useQuery(publicationQueries.list());
  const relatedOptions = (all.data ?? [])
    .filter((item) => item.id !== publication?.id)
    .map((item) => ({
      value: item.id,
      label: item.year ? `${item.title} (${item.year})` : item.title
    }));

  const handlers = {
    onSuccess: () => {
      toast.success(isEdit ? t.publications.updated : t.publications.created);
      onOpenChange(false);
    },
    onError: (error: Error) => toast.error(error.message),
    onSettled: () => queryClient.invalidateQueries({ queryKey: publicationQueries.all() })
  };
  const createMutation = useMutation({ ...publicationMutations.create(), ...handlers });
  const updateMutation = useMutation({ ...publicationMutations.update(), ...handlers });
  const coverMutation = useMutation({ ...publicationMutations.uploadCover() });
  const pdfMutation = useMutation({ ...publicationMutations.uploadPdf() });

  const form = useAppForm({
    defaultValues: {
      title: publication?.title ?? '',
      kind: publication?.kind ?? 'report',
      year: publication?.year ? String(publication.year) : '',
      pageCount: publication?.pageCount ? String(publication.pageCount) : '',
      description: publication?.description ?? '',
      about: publication?.about ?? '',
      stats: publication?.stats ?? [],
      chapters: (publication?.chapters ?? []).map((item) => ({ ...item, page: String(item.page) })),
      excerpts: publication?.excerpts ?? [],
      related: publication?.related ?? [],
      order: publication?.order ?? nextOrder,
      coverFile: undefined,
      pdfFile: undefined
    } as FormValues,
    validators: { onSubmit: schema },
    onSubmit: async ({ value }) => {
      try {
        const values = schema.parse(value);
        const cover = value.coverFile?.[0]
          ? await coverMutation.mutateAsync(value.coverFile[0])
          : coverUrl;
        const pdf = value.pdfFile
          ? await pdfMutation.mutateAsync({ file: value.pdfFile, onProgress: setProgress })
          : pdfUrl;
        const payload: PublicationPayload = {
          ...values,
          year: values.year ? Number(values.year) : null,
          pageCount: values.pageCount ? Number(values.pageCount) : null,
          chapters: values.chapters.map((item) => ({ ...item, page: Number(item.page) })),
          coverUrl: cover,
          pdfUrl: pdf
        };
        if (publication) updateMutation.mutate({ id: publication.id, values: payload });
        else createMutation.mutate(payload);
      } catch (error) {
        toast.error(
          error instanceof z.ZodError
            ? error.issues[0].message
            : error instanceof Error
              ? error.message
              : t.publications.uploadFailed
        );
      }
    }
  });

  const isPending =
    createMutation.isPending ||
    updateMutation.isPending ||
    coverMutation.isPending ||
    pdfMutation.isPending;
  const formId = `publication-form-${publication?.id ?? 'new'}`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='flex max-h-[92vh] flex-col gap-0 sm:max-w-5xl'>
        <DialogHeader>
          <DialogTitle>{isEdit ? t.publications.editTitle : t.publications.add}</DialogTitle>
          <DialogDescription>{t.publications.sheetDescription}</DialogDescription>
        </DialogHeader>

        <div className='flex-1 overflow-auto'>
          <form
            id={formId}
            className='space-y-4 p-4'
            onSubmit={(e) => {
              e.preventDefault();
              form.handleSubmit();
            }}
          >
            <FieldGroup>
              <form.AppField
                name='title'
                children={(field) => <field.TextField label={t.publications.name} required />}
              />
              <div className='grid grid-cols-3 gap-3'>
                <form.AppField
                  name='kind'
                  children={(field) => (
                    <field.SelectField
                      label={t.publications.kind}
                      required
                      options={PUBLICATION_KINDS.map((value) => ({
                        value,
                        label: t.publications.kinds[value]
                      }))}
                    />
                  )}
                />
                <form.AppField
                  name='year'
                  children={(field) => (
                    <field.TextField label={t.publications.year} placeholder='2026' />
                  )}
                />
                <form.AppField
                  name='pageCount'
                  children={(field) => (
                    <field.TextField label={t.publications.pageCount} placeholder='120' />
                  )}
                />
              </div>
              <form.AppField
                name='description'
                children={(field) => (
                  <field.TextareaField
                    label={t.publications.description}
                    description={t.publications.descriptionHint}
                    rows={3}
                  />
                )}
              />
              <form.AppField
                name='about'
                children={(field) => (
                  <field.TextareaField
                    label={t.publications.about}
                    description={t.publications.aboutHint}
                    rows={6}
                  />
                )}
              />

              <div className='grid items-start gap-4 md:grid-cols-2'>
                <form.AppField
                  name='coverFile'
                  children={(field) => (
                    <field.FileUploadField
                      label={t.publications.cover}
                      description={t.publications.coverHint}
                      maxSize={5 * 1024 * 1024}
                      currentUrl={coverUrl || undefined}
                      onRemoveCurrent={() => setCoverUrl('')}
                    />
                  )}
                />

                <div className='space-y-2'>
                  <FieldLabel>{t.publications.pdf}</FieldLabel>
                  {pdfUrl && (
                    <p className='bg-muted/40 flex items-center gap-2 rounded-md border px-3 py-2 text-sm'>
                      <Icons.page aria-hidden className='size-4 shrink-0' />
                      <a
                        href={pdfUrl}
                        target='_blank'
                        rel='noreferrer'
                        className='min-w-0 flex-1 truncate hover:underline'
                      >
                        {t.publications.currentPdf}
                      </a>
                      <Button
                        type='button'
                        variant='ghost'
                        size='icon'
                        aria-label={t.publications.removePdf}
                        onClick={() => setPdfUrl('')}
                      >
                        <Icons.close className='size-4' />
                      </Button>
                    </p>
                  )}
                  <form.Field
                    name='pdfFile'
                    children={(field) => (
                      <VideoFileDropzone
                        file={field.state.value}
                        onChange={field.handleChange}
                        maxSize={MAX_PDF_SIZE}
                        accept={DOCUMENT_TYPES}
                        prompt={t.publications.pdfPrompt}
                        hint={t.publications.pdfHint}
                        tooLarge={t.videos.fileTooLarge}
                        notVideo={t.publications.notPdf}
                        removeLabel={t.videos.removeFile}
                      />
                    )}
                  />
                </div>
              </div>

              <RepeatedRows
                form={form}
                name='stats'
                title={t.publications.stats}
                hint={t.publications.statsHint}
                addLabel={t.publications.addStat}
                removeLabel={t.publications.removeRow}
                empty={{ value: '', label: '' }}
                max={4}
                renderRow={(index) => (
                  <div className='grid grid-cols-[110px_1fr] gap-3'>
                    <form.AppField
                      name={`stats[${index}].value`}
                      children={(field) => (
                        <field.TextField label={t.publications.statValue} placeholder='75' />
                      )}
                    />
                    <form.AppField
                      name={`stats[${index}].label`}
                      children={(field) => (
                        <field.TextField
                          label={t.publications.statLabel}
                          placeholder={t.publications.statLabelPlaceholder}
                        />
                      )}
                    />
                  </div>
                )}
              />

              <RepeatedRows
                form={form}
                name='chapters'
                title={t.publications.chapters}
                hint={t.publications.chaptersHint}
                addLabel={t.publications.addChapter}
                removeLabel={t.publications.removeRow}
                empty={{ title: '', page: '' }}
                renderRow={(index) => (
                  <div className='grid grid-cols-[1fr_90px] gap-3'>
                    <form.AppField
                      name={`chapters[${index}].title`}
                      children={(field) => <field.TextField label={t.publications.chapterTitle} />}
                    />
                    <form.AppField
                      name={`chapters[${index}].page`}
                      children={(field) => <field.TextField label={t.publications.chapterPage} />}
                    />
                  </div>
                )}
              />

              <RepeatedRows
                form={form}
                name='excerpts'
                title={t.publications.excerpts}
                hint={t.publications.excerptsHint}
                addLabel={t.publications.addExcerpt}
                removeLabel={t.publications.removeRow}
                empty={{ label: '', text: '' }}
                max={6}
                renderRow={(index) => (
                  <div className='space-y-3'>
                    <form.AppField
                      name={`excerpts[${index}].label`}
                      children={(field) => (
                        <field.TextField
                          label={t.publications.excerptLabel}
                          placeholder={t.publications.excerptLabelPlaceholder}
                        />
                      )}
                    />
                    <form.AppField
                      name={`excerpts[${index}].text`}
                      children={(field) => (
                        <field.TextareaField label={t.publications.excerptText} rows={3} />
                      )}
                    />
                  </div>
                )}
              />

              <form.AppField
                name='related'
                mode='array'
                children={(field) =>
                  relatedOptions.length === 0 ? (
                    <p className='text-muted-foreground text-sm'>{t.publications.noRelated}</p>
                  ) : (
                    <field.CheckboxGroupField
                      label={t.publications.related}
                      description={t.publications.relatedHint}
                      options={relatedOptions}
                      className='grid max-h-56 gap-2 overflow-y-auto rounded-md border p-3'
                    />
                  )
                }
              />

              <form.AppField
                name='order'
                children={(field) => (
                  <field.TextField
                    label={t.common.displayOrder}
                    type='number'
                    min={0}
                    required
                    description={t.common.displayOrderHint}
                  />
                )}
              />
            </FieldGroup>
          </form>
        </div>

        {pdfMutation.isPending && (
          <div className='space-y-1 px-4' role='status'>
            <div className='bg-muted h-2 overflow-hidden rounded-full'>
              <div
                className='bg-primary h-full transition-[width]'
                style={{ width: `${Math.round(progress * 100)}%` }}
              />
            </div>
            <p className='text-muted-foreground text-xs'>
              {interpolate(t.videos.uploading, { percent: Math.round(progress * 100) })}
            </p>
          </div>
        )}

        <DialogFooter>
          <LoadingButton loading={isPending} type='submit' form={formId}>
            {isEdit ? t.common.saveChanges : t.publications.add}
          </LoadingButton>
          <Button type='button' variant='outline' onClick={() => onOpenChange(false)}>
            {t.common.cancel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** A list of rows the person adds to and removes from, each row drawn by `renderRow`. */
function RepeatedRows<Name extends 'stats' | 'chapters' | 'excerpts'>({
  form,
  name,
  title,
  hint,
  addLabel,
  removeLabel,
  empty,
  max = 100,
  renderRow
}: {
  form: { Field: React.ComponentType<any> };
  name: Name;
  title: string;
  hint: string;
  addLabel: string;
  removeLabel: string;
  empty: FormValues[Name][number];
  max?: number;
  renderRow: (index: number) => React.ReactNode;
}) {
  return (
    <form.Field name={name} mode='array'>
      {(field: {
        state: { value: unknown[] };
        pushValue: (row: unknown) => void;
        removeValue: (index: number) => void;
      }) => (
        <fieldset className='space-y-3'>
          <div>
            <legend className='text-sm font-medium'>{title}</legend>
            <p className='text-muted-foreground text-xs'>{hint}</p>
          </div>
          {field.state.value.map((_, index) => (
            <div key={index} className='bg-muted/30 flex items-start gap-2 rounded-md border p-3'>
              <div className='min-w-0 flex-1'>{renderRow(index)}</div>
              <Button
                type='button'
                variant='ghost'
                size='icon'
                aria-label={removeLabel}
                onClick={() => field.removeValue(index)}
              >
                <Icons.trash className='size-4' />
              </Button>
            </div>
          ))}
          {field.state.value.length < max && (
            <Button
              type='button'
              variant='outline'
              size='sm'
              onClick={() => field.pushValue(empty)}
            >
              <Icons.add className='mr-2 size-4' /> {addLabel}
            </Button>
          )}
        </fieldset>
      )}
    </form.Field>
  );
}

export function PublicationFormDialogTrigger() {
  const [open, setOpen] = useState(false);
  const { can } = useAuth();
  const { t } = useDashboardI18n();
  // The table shows one page: the whole list gives the next place.
  const items = useQuery({ ...publicationQueries.list(), enabled: open }).data;
  if (!can(PERMISSIONS.associationManage)) return null;

  const nextOrder = Math.max(0, ...(items ?? []).map((item) => item.order)) + 1;

  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Icons.add className='mr-2 h-4 w-4' /> {t.publications.add}
      </Button>
      {/* Mounted on demand, so every new form starts empty. */}
      {open && <PublicationFormDialog nextOrder={nextOrder} open={open} onOpenChange={setOpen} />}
    </>
  );
}
