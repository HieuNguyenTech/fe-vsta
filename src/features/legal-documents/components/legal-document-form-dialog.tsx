'use client';

import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { interpolate } from '@/i18n/format';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import * as z from 'zod';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { LoadingButton } from '@/components/ui/loading-button';
import { useAuth } from '@/features/auth/components/auth-provider';
import { PERMISSIONS } from '@/features/auth/permissions';
import { VideoFileDropzone } from '@/features/videos/components/video-file-dropzone';
import { useAppForm } from '@/lib/form';
import { legalDocumentMutations, legalDocumentQueries } from '../api/queries';
import { MAX_LEGAL_FILE_SIZE } from '../api/service';
import type { LegalDocument, LegalDocumentPayload } from '../api/types';
import { LEGAL_DOCUMENT_STATUSES, LEGAL_DOCUMENT_TYPES } from '../kinds';
import { getLegalDocumentSchema, type LegalDocumentFormValues } from '../schemas/legal-document';

type FormValues = LegalDocumentFormValues & { pdfFile?: File; wordFile?: File };

const WORD_TYPES =
  'application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document';

interface LegalDocumentFormDialogProps {
  document?: LegalDocument;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function LegalDocumentFormDialog({
  document,
  open,
  onOpenChange
}: LegalDocumentFormDialogProps) {
  const isEdit = !!document;
  const queryClient = useQueryClient();
  const { t } = useDashboardI18n();
  const schema = getLegalDocumentSchema(t.validation);
  const [progress, setProgress] = useState(0);
  // The saved addresses of the files; emptied when the person removes them.
  const [pdfUrl, setPdfUrl] = useState(document?.pdfUrl ?? '');
  const [wordUrl, setWordUrl] = useState(document?.wordUrl ?? '');
  const [relatedSearch, setRelatedSearch] = useState('');

  // Every other document of the system can be picked as related.
  const all = useQuery(legalDocumentQueries.list());
  const relatedOptions = (all.data ?? [])
    .filter((item) => item.id !== document?.id)
    .map((item) => ({
      value: item.id,
      label: item.number ? `${item.number} — ${item.title}` : item.title
    }));

  // The search ignores case and accents; a document hidden by it stays picked.
  const needle = normalize(relatedSearch);
  const shownRelated = needle
    ? relatedOptions.filter((option) => normalize(option.label).includes(needle))
    : relatedOptions;

  const handlers = {
    onSuccess: () => {
      toast.success(isEdit ? t.legalDocuments.updated : t.legalDocuments.created);
      onOpenChange(false);
    },
    onError: (error: Error) => toast.error(error.message),
    onSettled: () => queryClient.invalidateQueries({ queryKey: legalDocumentQueries.all() })
  };
  const createMutation = useMutation({
    ...legalDocumentMutations.create(),
    ...handlers
  });
  const updateMutation = useMutation({
    ...legalDocumentMutations.update(),
    ...handlers
  });
  const uploadMutation = useMutation({
    ...legalDocumentMutations.uploadFile()
  });

  const form = useAppForm({
    defaultValues: {
      title: document?.title ?? '',
      number: document?.number ?? '',
      type: document?.type ?? 'law',
      status: document?.status ?? 'effective',
      issuer: document?.issuer ?? '',
      issuedDate: document?.issuedDate ?? '',
      effectiveDate: document?.effectiveDate ?? '',
      scope: document?.scope ?? '',
      outline: document?.outline ?? [],
      related: document?.related ?? [],
      references: document?.references ?? [],
      pdfFile: undefined,
      wordFile: undefined
    } as FormValues,
    validators: { onSubmit: schema },
    onSubmit: async ({ value }) => {
      try {
        const values = schema.parse(value);
        const pdf = value.pdfFile
          ? await uploadMutation.mutateAsync({
              file: value.pdfFile,
              onProgress: setProgress
            })
          : pdfUrl;
        const word = value.wordFile
          ? await uploadMutation.mutateAsync({
              file: value.wordFile,
              onProgress: setProgress
            })
          : wordUrl;
        const payload: LegalDocumentPayload = {
          ...values,
          issuedDate: values.issuedDate || null,
          effectiveDate: values.effectiveDate || null,
          pdfUrl: pdf,
          wordUrl: word
        };
        if (document) updateMutation.mutate({ id: document.id, values: payload });
        else createMutation.mutate(payload);
      } catch (error) {
        toast.error(
          error instanceof z.ZodError
            ? error.issues[0].message
            : error instanceof Error
              ? error.message
              : t.legalDocuments.uploadFailed
        );
      }
    }
  });

  const isPending =
    createMutation.isPending || updateMutation.isPending || uploadMutation.isPending;
  const formId = `legal-document-form-${document?.id ?? 'new'}`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='flex max-h-[92vh] flex-col gap-0 sm:max-w-4xl'>
        <DialogHeader>
          <DialogTitle>{isEdit ? t.legalDocuments.editTitle : t.legalDocuments.add}</DialogTitle>
          <DialogDescription>{t.legalDocuments.sheetDescription}</DialogDescription>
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
                children={(field) => <field.TextField label={t.legalDocuments.name} required />}
              />
              <div className='grid gap-3 md:grid-cols-2'>
                <form.AppField
                  name='number'
                  children={(field) => (
                    <field.TextField label={t.legalDocuments.number} placeholder='31/2018/QH14' />
                  )}
                />
                <form.AppField
                  name='issuer'
                  children={(field) => (
                    <field.TextField
                      label={t.legalDocuments.issuer}
                      placeholder={t.legalDocuments.issuerPlaceholder}
                    />
                  )}
                />
                <form.AppField
                  name='type'
                  children={(field) => (
                    <field.SelectField
                      label={t.legalDocuments.type}
                      required
                      options={LEGAL_DOCUMENT_TYPES.map((value) => ({
                        value,
                        label: t.legalDocuments.types[value]
                      }))}
                    />
                  )}
                />
                <form.AppField
                  name='status'
                  children={(field) => (
                    <field.SelectField
                      label={t.legalDocuments.status}
                      required
                      options={LEGAL_DOCUMENT_STATUSES.map((value) => ({
                        value,
                        label: t.legalDocuments.statuses[value]
                      }))}
                    />
                  )}
                />
                <form.AppField
                  name='issuedDate'
                  children={(field) => (
                    <field.TextField label={t.legalDocuments.issuedDate} type='date' />
                  )}
                />
                <form.AppField
                  name='effectiveDate'
                  children={(field) => (
                    <field.TextField label={t.legalDocuments.effectiveDate} type='date' />
                  )}
                />
              </div>
              <form.AppField
                name='scope'
                children={(field) => (
                  <field.TextareaField
                    label={t.legalDocuments.scope}
                    description={t.legalDocuments.scopeHint}
                    rows={4}
                  />
                )}
              />

              <RepeatedRows
                form={form}
                name='outline'
                title={t.legalDocuments.outline}
                hint={t.legalDocuments.outlineHint}
                addLabel={t.legalDocuments.addOutline}
                removeLabel={t.legalDocuments.removeRow}
                empty={{ label: '', title: '' }}
                renderRow={(index) => (
                  <div className='grid grid-cols-[130px_1fr] gap-3'>
                    <form.AppField
                      name={`outline[${index}].label`}
                      children={(field) => (
                        <field.TextField
                          label={t.legalDocuments.outlineLabel}
                          placeholder='Chương I'
                        />
                      )}
                    />
                    <form.AppField
                      name={`outline[${index}].title`}
                      children={(field) => (
                        <field.TextField label={t.legalDocuments.outlineTitle} />
                      )}
                    />
                  </div>
                )}
              />

              <div className='grid items-start gap-4 md:grid-cols-2'>
                <FileSlot
                  label={t.legalDocuments.pdf}
                  url={pdfUrl}
                  onRemove={() => setPdfUrl('')}
                  currentLabel={t.legalDocuments.currentFile}
                  removeLabel={t.legalDocuments.removeFile}
                >
                  <form.Field
                    name='pdfFile'
                    children={(field) => (
                      <VideoFileDropzone
                        file={field.state.value}
                        onChange={field.handleChange}
                        maxSize={MAX_LEGAL_FILE_SIZE}
                        accept='application/pdf'
                        prompt={t.legalDocuments.pdfPrompt}
                        hint={t.legalDocuments.fileHint}
                        tooLarge={t.videos.fileTooLarge}
                        notVideo={t.publications.notPdf}
                        removeLabel={t.videos.removeFile}
                      />
                    )}
                  />
                </FileSlot>
                <FileSlot
                  label={t.legalDocuments.word}
                  url={wordUrl}
                  onRemove={() => setWordUrl('')}
                  currentLabel={t.legalDocuments.currentFile}
                  removeLabel={t.legalDocuments.removeFile}
                >
                  <form.Field
                    name='wordFile'
                    children={(field) => (
                      <VideoFileDropzone
                        file={field.state.value}
                        onChange={field.handleChange}
                        maxSize={MAX_LEGAL_FILE_SIZE}
                        accept={WORD_TYPES}
                        prompt={t.legalDocuments.wordPrompt}
                        hint={t.legalDocuments.fileHint}
                        tooLarge={t.videos.fileTooLarge}
                        notVideo={t.legalDocuments.notWord}
                        removeLabel={t.videos.removeFile}
                      />
                    )}
                  />
                </FileSlot>
              </div>

              <form.AppField
                name='related'
                mode='array'
                children={(field) =>
                  relatedOptions.length === 0 ? (
                    <p className='text-muted-foreground text-sm'>{t.legalDocuments.noRelated}</p>
                  ) : (
                    <div className='space-y-2'>
                      <Input
                        type='search'
                        value={relatedSearch}
                        onChange={(e) => setRelatedSearch(e.target.value)}
                        placeholder={t.legalDocuments.relatedSearch}
                        aria-label={t.legalDocuments.relatedSearch}
                      />
                      <p className='text-muted-foreground text-xs' aria-live='polite'>
                        {interpolate(t.legalDocuments.relatedSelected, {
                          count: field.state.value.length
                        })}
                      </p>
                      {shownRelated.length === 0 ? (
                        <p className='text-muted-foreground rounded-md border p-3 text-sm'>
                          {t.legalDocuments.relatedNoMatch}
                        </p>
                      ) : (
                        <field.CheckboxGroupField
                          label={t.legalDocuments.related}
                          description={t.legalDocuments.relatedHint}
                          options={shownRelated}
                          className='grid max-h-56 gap-2 overflow-y-auto rounded-md border p-3'
                        />
                      )}
                    </div>
                  )
                }
              />

              <RepeatedRows
                form={form}
                name='references'
                title={t.legalDocuments.references}
                hint={t.legalDocuments.referencesHint}
                addLabel={t.legalDocuments.addReference}
                removeLabel={t.legalDocuments.removeRow}
                empty={{ title: '', url: '' }}
                renderRow={(index) => (
                  <div className='grid gap-3 md:grid-cols-2'>
                    <form.AppField
                      name={`references[${index}].title`}
                      children={(field) => (
                        <field.TextField label={t.legalDocuments.referenceTitle} />
                      )}
                    />
                    <form.AppField
                      name={`references[${index}].url`}
                      children={(field) => (
                        <field.TextField
                          label={t.legalDocuments.referenceUrl}
                          placeholder='https://'
                        />
                      )}
                    />
                  </div>
                )}
              />
            </FieldGroup>
          </form>
        </div>

        {uploadMutation.isPending && (
          <div className='space-y-1 px-4' role='status'>
            <div className='bg-muted h-2 overflow-hidden rounded-full'>
              <div
                className='bg-primary h-full transition-[width]'
                style={{ width: `${Math.round(progress * 100)}%` }}
              />
            </div>
            <p className='text-muted-foreground text-xs'>
              {interpolate(t.videos.uploading, {
                percent: Math.round(progress * 100)
              })}
            </p>
          </div>
        )}

        <DialogFooter>
          <LoadingButton loading={isPending} type='submit' form={formId}>
            {isEdit ? t.common.saveChanges : t.legalDocuments.add}
          </LoadingButton>
          <Button type='button' variant='outline' onClick={() => onOpenChange(false)}>
            {t.common.cancel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** A saved file with a link to it and a button to drop it, above the box for a new one. */
function FileSlot({
  label,
  url,
  onRemove,
  currentLabel,
  removeLabel,
  children
}: {
  label: string;
  url: string;
  onRemove: () => void;
  currentLabel: string;
  removeLabel: string;
  children: React.ReactNode;
}) {
  return (
    <div className='space-y-2'>
      <FieldLabel>{label}</FieldLabel>
      {url && (
        <p className='bg-muted/40 flex items-center gap-2 rounded-md border px-3 py-2 text-sm'>
          <Icons.page aria-hidden className='size-4 shrink-0' />
          <a
            href={url}
            target='_blank'
            rel='noreferrer'
            className='min-w-0 flex-1 truncate hover:underline'
          >
            {currentLabel}
          </a>
          <Button
            type='button'
            variant='ghost'
            size='icon'
            aria-label={removeLabel}
            onClick={onRemove}
          >
            <Icons.close className='size-4' />
          </Button>
        </p>
      )}
      {children}
    </div>
  );
}

/** A list of rows the person adds to and removes from, each row drawn by `renderRow`. */
function RepeatedRows({
  form,
  name,
  title,
  hint,
  addLabel,
  removeLabel,
  empty,
  renderRow
}: {
  form: { Field: React.ComponentType<any> };
  name: 'outline' | 'references';
  title: string;
  hint: string;
  addLabel: string;
  removeLabel: string;
  empty: Record<string, string>;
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
          <Button type='button' variant='outline' size='sm' onClick={() => field.pushValue(empty)}>
            <Icons.add className='mr-2 size-4' /> {addLabel}
          </Button>
        </fieldset>
      )}
    </form.Field>
  );
}

export function LegalDocumentFormDialogTrigger() {
  const [open, setOpen] = useState(false);
  const { can } = useAuth();
  const { t } = useDashboardI18n();
  if (!can(PERMISSIONS.legalManage)) return null;

  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Icons.add className='mr-2 h-4 w-4' /> {t.legalDocuments.add}
      </Button>
      {/* Mounted on demand, so every new form starts empty. */}
      {open && <LegalDocumentFormDialog open={open} onOpenChange={setOpen} />}
    </>
  );
}

/** Lower case without accents, so "luat trong trot" finds "Luật Trồng trọt". */
function normalize(text: string) {
  return text.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd').toLowerCase().trim();
}
