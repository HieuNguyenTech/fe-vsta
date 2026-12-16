'use client';

import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { interpolate } from '@/i18n/format';
import { useRef, useState } from 'react';
import { approvalMutations } from '@/features/approvals/api/queries';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import * as z from 'zod';
import { Icons } from '@/components/icons';
import { LocaleTabsList } from '@/components/forms/locale-tabs-list';
import { RepeatedRows } from '@/components/forms/repeated-rows';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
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
import { Tabs } from '@/components/ui/tabs';
import { LOCALES, type Locale } from '@/i18n/config';
import { LoadingButton } from '@/components/ui/loading-button';
import { useAuth } from '@/features/auth/components/auth-provider';
import { PERMISSIONS } from '@/features/auth/permissions';
import { VideoFileDropzone } from '@/features/videos/components/video-file-dropzone';
import { useAppForm } from '@/lib/form';
import { uploadImage } from '@/lib/upload-image';
import { myContentMutations } from '@/features/my-content/api';
import { omitOfficeFields } from '@/features/my-content/kinds';
import { researchMutations, researchQueries } from '../api/queries';
import { MAX_RESEARCH_FILE_SIZE } from '../api/service';
import type { ResearchProject, ResearchProjectPayload } from '../api/types';
import { RESEARCH_PROJECT_STATUSES } from '../kinds';
import {
  getResearchProjectSchema,
  type ResearchProjectFormValues
} from '../schemas/research-project';

const EMPTY_TEXT = { vi: '', en: '' };

type FormValues = ResearchProjectFormValues & { pdfFile?: File };

interface ResearchFormDialogProps {
  project?: ResearchProject;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** A member writes the project: the office keeps what is shown and what is related. */
  portal?: boolean;
}

/** What the upload of the member area takes. */
const MAX_MEMBER_FILE_SIZE = 5 * 1024 * 1024;

export function ResearchFormDialog({
  project,
  open,
  onOpenChange,
  portal = false
}: ResearchFormDialogProps) {
  const isEdit = !!project;
  const queryClient = useQueryClient();
  // What someone who may approve writes needs no review.
  const mayApprove = useAuth().can(PERMISSIONS.researchApprove) && !portal;
  const { t } = useDashboardI18n();
  const schema = getResearchProjectSchema(t.validation);
  const [progress, setProgress] = useState(0);
  // The saved address of the file; emptied when the person removes it.
  const [pdfUrl, setPdfUrl] = useState(project?.pdfUrl ?? '');
  const [relatedSearch, setRelatedSearch] = useState('');
  const [lang, setLang] = useState<Locale>(LOCALES[0]);

  // Every other project of the system can be picked as related.
  const all = useQuery({ ...researchQueries.list(), enabled: !portal });
  const relatedOptions = (all.data ?? [])
    .filter((item) => item.id !== project?.id)
    .map((item) => ({
      value: item.id,
      label: item.code ? `${item.code} — ${item.title.vi}` : item.title.vi
    }));
  const needle = normalize(relatedSearch);
  const shownRelated = needle
    ? relatedOptions.filter((option) => normalize(option.label).includes(needle))
    : relatedOptions;

  // Set by the button pressed: "save and send" also asks the office to review the new project.
  const sendAfterSave = useRef(false);
  const send = useMutation({
    ...approvalMutations.submit(),
    // The lists show the new status of the content too.
    onSettled: () => queryClient.invalidateQueries()
  });
  const handlers = {
    onSuccess: () => {
      // Sending reports for itself, once the request is made.
      if (sendAfterSave.current) return;
      const created = mayApprove ? t.research.createdApproved : t.research.created;
      toast.success(isEdit ? t.research.updated : created);
      onOpenChange(false);
    },
    onError: (error: Error) => toast.error(error.message),
    onSettled: () => queryClient.invalidateQueries({ queryKey: researchQueries.all() })
  };
  const createMutation = useMutation({
    ...researchMutations.create(),
    ...handlers
  });
  const updateMutation = useMutation({
    ...researchMutations.update(),
    ...handlers
  });
  const ownMutation = useMutation({ ...myContentMutations.save('research'), ...handlers });
  const officeUpload = useMutation({ ...researchMutations.uploadFile() });
  const memberUpload = useMutation({ mutationFn: (file: File) => uploadImage(file, 'research') });
  const uploading = officeUpload.isPending || memberUpload.isPending;

  const form = useAppForm({
    defaultValues: {
      title: project?.title ?? EMPTY_TEXT,
      code: project?.code ?? '',
      status: project?.status ?? 'planned',
      field: project?.field ?? EMPTY_TEXT,
      leader: project?.leader ?? '',
      hostOrganization: project?.hostOrganization ?? EMPTY_TEXT,
      startYear: project?.startYear ? String(project.startYear) : '',
      endYear: project?.endYear ? String(project.endYear) : '',
      objective: project?.objective ?? EMPTY_TEXT,
      contents: project?.contents ?? [],
      progress: (project?.progress ?? []).map((row) => ({
        ...row,
        year: String(row.year)
      })),
      related: project?.related ?? [],
      isPublished: project?.isPublished ?? false,
      pdfFile: undefined
    } as FormValues,
    validators: { onSubmit: schema },
    onSubmit: async ({ value }) => {
      try {
        const values = schema.parse(value);
        let pdf = pdfUrl;
        if (value.pdfFile) {
          pdf = portal
            ? await memberUpload.mutateAsync(value.pdfFile)
            : await officeUpload.mutateAsync({ file: value.pdfFile, onProgress: setProgress });
        }
        const payload: ResearchProjectPayload = {
          ...values,
          startYear: values.startYear ? Number(values.startYear) : null,
          endYear: values.endYear ? Number(values.endYear) : null,
          progress: values.progress.map((row) => ({
            ...row,
            year: Number(row.year)
          })),
          pdfUrl: pdf
        };
        if (portal) {
          const own = omitOfficeFields('research', payload);
          // A failed save is reported by `onError`.
          const id = await ownMutation
            .mutateAsync({ payload: own, id: project?.id })
            .catch(() => undefined);
          if (id && sendAfterSave.current) {
            try {
              await send.mutateAsync({ type: 'research', targetId: id });
              toast.success(t.approvals.sent);
            } catch (error) {
              // Saved as a draft: it can still be sent from the list.
              toast.error(error instanceof Error ? error.message : String(error));
            }
            onOpenChange(false);
          }
        } else if (project) updateMutation.mutate({ id: project.id, values: payload });
        else createMutation.mutate(payload);
      } catch (error) {
        toast.error(
          error instanceof z.ZodError
            ? error.issues[0].message
            : error instanceof Error
              ? error.message
              : t.research.uploadFailed
        );
      }
    }
  });

  const isPending =
    createMutation.isPending ||
    updateMutation.isPending ||
    ownMutation.isPending ||
    send.isPending ||
    uploading;
  const formId = `research-form-${project?.id ?? 'new'}`;
  const statusOptions = RESEARCH_PROJECT_STATUSES.map((value) => ({
    value,
    label: t.research.statuses[value]
  }));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='flex max-h-[92vh] flex-col gap-0 sm:max-w-4xl'>
        <DialogHeader>
          <DialogTitle>{isEdit ? t.research.editTitle : t.research.add}</DialogTitle>
          <DialogDescription>{t.research.sheetDescription}</DialogDescription>
        </DialogHeader>

        <Tabs value={lang} onValueChange={(value) => setLang(value as Locale)}>
          <form.Subscribe selector={(state) => state.fieldMeta}>
            {(fieldMeta) => <LocaleTabsList fieldMeta={fieldMeta} />}
          </form.Subscribe>
        </Tabs>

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
              <PerLocale lang={lang}>
                {(locale) => (
                  <form.AppField
                    name={`title.${locale}`}
                    children={(field) => <field.TextField label={t.research.name} required />}
                  />
                )}
              </PerLocale>
              <div className='grid gap-3 md:grid-cols-2'>
                <form.AppField
                  name='code'
                  children={(field) => (
                    <field.TextField
                      label={t.research.code}
                      placeholder={t.research.codePlaceholder}
                    />
                  )}
                />
                <form.AppField
                  name='status'
                  children={(field) => (
                    <field.SelectField label={t.research.status} required options={statusOptions} />
                  )}
                />
                <PerLocale lang={lang}>
                  {(locale) => (
                    <form.AppField
                      name={`field.${locale}`}
                      children={(field) => (
                        <field.TextField
                          label={t.research.field}
                          placeholder={t.research.fieldPlaceholder}
                        />
                      )}
                    />
                  )}
                </PerLocale>
                <form.AppField
                  name='leader'
                  children={(field) => <field.TextField label={t.research.leader} />}
                />
                <PerLocale lang={lang}>
                  {(locale) => (
                    <form.AppField
                      name={`hostOrganization.${locale}`}
                      children={(field) => <field.TextField label={t.research.hostOrganization} />}
                    />
                  )}
                </PerLocale>
                <div className='grid grid-cols-2 gap-3'>
                  <form.AppField
                    name='startYear'
                    children={(field) => (
                      <field.TextField label={t.research.startYear} placeholder='2024' />
                    )}
                  />
                  <form.AppField
                    name='endYear'
                    children={(field) => (
                      <field.TextField label={t.research.endYear} placeholder='2027' />
                    )}
                  />
                </div>
              </div>
              <PerLocale lang={lang}>
                {(locale) => (
                  <form.AppField
                    name={`objective.${locale}`}
                    children={(field) => (
                      <field.TextareaField label={t.research.objective} rows={4} />
                    )}
                  />
                )}
              </PerLocale>

              <RepeatedRows
                form={form}
                name='contents'
                title={t.research.contents}
                hint={t.research.contentsHint}
                addLabel={t.research.addContent}
                removeLabel={t.research.removeRow}
                empty={EMPTY_TEXT}
                renderRow={(index) => (
                  <PerLocale lang={lang}>
                    {(locale) => (
                      <form.AppField
                        name={`contents[${index}].${locale}`}
                        children={(field) => <field.TextField label={t.research.contentItem} />}
                      />
                    )}
                  </PerLocale>
                )}
              />

              <RepeatedRows
                form={form}
                name='progress'
                title={t.research.progress}
                hint={t.research.progressHint}
                addLabel={t.research.addProgress}
                removeLabel={t.research.removeRow}
                empty={{ year: '', title: EMPTY_TEXT, status: 'planned' }}
                renderRow={(index) => (
                  <div className='grid gap-3 md:grid-cols-[100px_1fr_180px]'>
                    <form.AppField
                      name={`progress[${index}].year`}
                      children={(field) => (
                        <field.TextField label={t.research.progressYear} placeholder='2026' />
                      )}
                    />
                    <PerLocale lang={lang}>
                      {(locale) => (
                        <form.AppField
                          name={`progress[${index}].title.${locale}`}
                          children={(field) => <field.TextField label={t.research.progressTitle} />}
                        />
                      )}
                    </PerLocale>
                    <form.AppField
                      name={`progress[${index}].status`}
                      children={(field) => (
                        <field.SelectField
                          label={t.research.progressStatus}
                          options={statusOptions}
                        />
                      )}
                    />
                  </div>
                )}
              />

              <div className='space-y-2'>
                <FieldLabel>{t.research.pdf}</FieldLabel>
                {pdfUrl && (
                  <p className='bg-muted/40 flex items-center gap-2 rounded-md border px-3 py-2 text-sm'>
                    <Icons.page aria-hidden className='size-4 shrink-0' />
                    <a
                      href={pdfUrl}
                      target='_blank'
                      rel='noreferrer'
                      className='min-w-0 flex-1 truncate hover:underline'
                    >
                      {t.research.currentFile}
                    </a>
                    <Button
                      type='button'
                      variant='ghost'
                      size='icon'
                      aria-label={t.research.removeFile}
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
                      maxSize={portal ? MAX_MEMBER_FILE_SIZE : MAX_RESEARCH_FILE_SIZE}
                      accept='application/pdf,.pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,.doc,.docx'
                      prompt='Kéo-thả hoặc chọn tệp PDF hoặc Word (.pdf, .doc, .docx)'
                      hint={t.research.fileHint}
                      tooLarge={t.videos.fileTooLarge}
                      notVideo={t.publications.notPdf}
                      removeLabel={t.videos.removeFile}
                    />
                  )}
                />
              </div>

              {!portal && (
                <>
                  <form.AppField
                    name='related'
                    mode='array'
                    children={(field) => (
                      <section className='overflow-hidden rounded-xl border'>
                        <div className='flex flex-wrap items-start justify-between gap-2 p-4'>
                          <div className='space-y-1'>
                            <h3 id={`${formId}-related`} className='text-sm font-medium'>
                              {t.research.related}
                            </h3>
                            <p className='text-muted-foreground text-sm'>
                              {t.research.relatedHint}
                            </p>
                          </div>
                          <Badge variant='secondary' aria-live='polite'>
                            {interpolate(t.research.relatedSelected, {
                              count: field.state.value.length
                            })}
                          </Badge>
                        </div>
                        {relatedOptions.length === 0 ? (
                          <p className='text-muted-foreground border-t p-4 text-center text-sm'>
                            {t.research.noRelated}
                          </p>
                        ) : (
                          <>
                            <div className='bg-muted/40 relative border-y p-3'>
                              <Icons.search
                                aria-hidden
                                className='text-muted-foreground absolute top-1/2 left-6 size-4 -translate-y-1/2'
                              />
                              <Input
                                type='search'
                                className='bg-background pl-9'
                                value={relatedSearch}
                                onChange={(e) => setRelatedSearch(e.target.value)}
                                placeholder={t.research.relatedSearch}
                                aria-label={t.research.relatedSearch}
                              />
                            </div>
                            {shownRelated.length === 0 ? (
                              <p className='text-muted-foreground p-4 text-center text-sm'>
                                {t.research.relatedNoMatch}
                              </p>
                            ) : (
                              <div
                                role='group'
                                aria-labelledby={`${formId}-related`}
                                className='max-h-56 divide-y overflow-y-auto'
                              >
                                {shownRelated.map((option) => (
                                  <label
                                    key={option.value}
                                    className='hover:bg-muted/50 has-data-checked:bg-primary/5 flex cursor-pointer items-center gap-3 px-4 py-3 text-sm'
                                  >
                                    <Checkbox
                                      checked={field.state.value.includes(option.value)}
                                      onCheckedChange={(checked) =>
                                        field.handleChange(
                                          checked === true
                                            ? [...field.state.value, option.value]
                                            : field.state.value.filter(
                                                (item) => item !== option.value
                                              )
                                        )
                                      }
                                    />
                                    <span className='min-w-0 wrap-anywhere'>{option.label}</span>
                                  </label>
                                ))}
                              </div>
                            )}
                          </>
                        )}
                      </section>
                    )}
                  />

                  <div className='rounded-xl border p-4'>
                    <form.AppField
                      name='isPublished'
                      children={(field) => (
                        <field.SwitchField
                          label={t.research.isPublished}
                          description={t.research.isPublishedHint}
                        />
                      )}
                    />
                  </div>
                </>
              )}
              {project && !portal && !mayApprove && (
                <p className='text-muted-foreground text-xs'>
                  {t.research.approval}: {t.research.approvals[project.approvalStatus]}.{' '}
                  {t.research.approvalHint}
                </p>
              )}
            </FieldGroup>
          </form>
        </div>

        {officeUpload.isPending && (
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
          {/* Members only, for a new project: one being edited may already be under review. */}
          {portal && !isEdit && (
            <LoadingButton
              loading={isPending}
              type='submit'
              form={formId}
              onClick={() => (sendAfterSave.current = true)}
            >
              {t.approvals.saveAndSend}
            </LoadingButton>
          )}
          <LoadingButton
            loading={isPending}
            type='submit'
            form={formId}
            variant={portal && !isEdit ? 'outline' : 'default'}
            onClick={() => (sendAfterSave.current = false)}
          >
            {isEdit ? t.common.saveChanges : t.research.add}
          </LoadingButton>
          <Button type='button' variant='outline' onClick={() => onOpenChange(false)}>
            {t.common.cancel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function ResearchFormDialogTrigger() {
  const [open, setOpen] = useState(false);
  const { can } = useAuth();
  const { t } = useDashboardI18n();
  if (!can(PERMISSIONS.researchManage)) return null;

  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Icons.add className='mr-2 h-4 w-4' /> {t.research.add}
      </Button>
      {/* Mounted on demand, so every new form starts empty. */}
      {open && <ResearchFormDialog open={open} onOpenChange={setOpen} />}
    </>
  );
}

/** Lower case without accents, so "chon tao" finds "Chọn tạo giống". */
function normalize(text: string) {
  return text.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd').toLowerCase().trim();
}

/** Draws `children` once per language and shows only the one being edited, so the hidden ones are still validated. */
function PerLocale({
  lang,
  children
}: {
  lang: Locale;
  children: (locale: Locale) => React.ReactNode;
}) {
  return LOCALES.map((locale) => (
    <div key={locale} className={locale === lang ? undefined : 'hidden'}>
      {children(locale)}
    </div>
  ));
}
