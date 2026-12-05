'use client';

import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { useState } from 'react';
import * as z from 'zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { FieldGroup, FieldLegend, FieldSet } from '@/components/ui/field';
import { LoadingButton } from '@/components/ui/loading-button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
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
import { useAppForm } from '@/lib/form';
import { bannerMutations, bannerQueries } from '../api/queries';
import type { Banner, BannerButton } from '../api/types';
import { getBannerSchema, type BannerFormValues } from '../schemas/banner';

type BannerFormValuesWithFile = BannerFormValues & { imageFile?: File[] };

const LOCALES = ['vi', 'en'] as const;
const BUTTONS = ['primaryButton', 'secondaryButton'] as const;

const toLocalized = (value?: Banner['title']) => ({ vi: value?.vi ?? '', en: value?.en ?? '' });
const toButton = (value?: BannerButton) => ({
  text: toLocalized(value?.text),
  url: toLocalized(value?.url)
});

type Language = (typeof LOCALES)[number];

/** The languages that have a field with an error. */
function invalidLanguages(fieldMeta: object) {
  const names = Object.entries(fieldMeta as Record<string, { errors?: unknown[] } | undefined>)
    .filter(([, meta]) => meta?.errors?.length)
    .map(([name]) => name);
  return LOCALES.filter((locale) => names.some((name) => name.endsWith(`.${locale}`)));
}

interface BannerFormDialogProps {
  banner?: Banner;
  /** Suggested position of a new banner: after the last one. */
  nextOrder?: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function BannerFormDialog({
  banner,
  nextOrder = 1,
  open,
  onOpenChange
}: BannerFormDialogProps) {
  const isEdit = !!banner;
  const queryClient = useQueryClient();
  const { t } = useDashboardI18n();
  const bannerSchema = getBannerSchema(t.validation);
  // The image may come from the chosen file, so its link is checked after the upload.
  const bannerFormSchema = bannerSchema.extend({ imageUrl: z.string().trim() });
  const [language, setLanguage] = useState<Language>('vi');

  const handlers = {
    onSuccess: () => {
      toast.success(isEdit ? t.banners.updated : t.banners.created);
      onOpenChange(false);
    },
    onError: (error: Error) => toast.error(error.message),
    onSettled: () => queryClient.invalidateQueries({ queryKey: bannerQueries.all() })
  };
  const createMutation = useMutation({ ...bannerMutations.create(), ...handlers });
  const updateMutation = useMutation({ ...bannerMutations.update(), ...handlers });
  const uploadMutation = useMutation({ ...bannerMutations.upload() });

  const form = useAppForm({
    defaultValues: {
      imageUrl: banner?.imageUrl ?? '',
      imageFile: undefined,
      label: toLocalized(banner?.label),
      title: toLocalized(banner?.title),
      description: toLocalized(banner?.description),
      primaryButton: toButton(banner?.primaryButton),
      secondaryButton: toButton(banner?.secondaryButton),
      order: banner?.order ?? nextOrder
    } as BannerFormValuesWithFile,
    validators: { onSubmit: bannerFormSchema },
    // Opens the language that has the error, unless the open one has errors too.
    onSubmitInvalid: ({ formApi }) => {
      const invalid = invalidLanguages(formApi.state.fieldMeta);
      if (invalid.length && !invalid.includes(language)) setLanguage(invalid[0]);
    },
    onSubmit: async ({ value }) => {
      try {
        // Parsing applies the trimming that the validator only checks.
        const imageUrl = value.imageFile?.[0]
          ? await uploadMutation.mutateAsync(value.imageFile[0])
          : value.imageUrl;
        const values = bannerSchema.parse({ ...value, imageUrl });
        if (banner) {
          updateMutation.mutate({ id: banner.id, values });
        } else {
          createMutation.mutate(values);
        }
      } catch (error) {
        toast.error(error instanceof Error ? error.message : t.banners.uploadFailed);
      }
    }
  });

  const isPending =
    createMutation.isPending || updateMutation.isPending || uploadMutation.isPending;
  const formId = `banner-form-${banner?.id ?? 'new'}`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='flex max-h-[90vh] flex-col sm:max-w-2xl'>
        <DialogHeader>
          <DialogTitle>{isEdit ? t.banners.editTitle : t.banners.add}</DialogTitle>
          <DialogDescription>{t.banners.sheetDescription}</DialogDescription>
        </DialogHeader>

        <div className='-mx-4 min-h-0 flex-1 overflow-y-auto'>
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
                name='imageFile'
                children={(field) => (
                  <field.FileUploadField
                    label={t.banners.upload}
                    description={t.banners.uploadHint}
                    maxSize={5 * 1024 * 1024}
                    currentUrl={banner?.imageUrl}
                  />
                )}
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
              <form.Subscribe
                selector={(state) => invalidLanguages(state.fieldMeta).join()}
                children={(invalid) => (
                  <Tabs value={language} onValueChange={(value) => setLanguage(value as Language)}>
                    <TabsList className='w-full'>
                      {LOCALES.map((locale) => (
                        <TabsTrigger key={locale} value={locale}>
                          {t.banners.languages[locale]}
                          {invalid.includes(locale) && (
                            <>
                              <span aria-hidden className='bg-destructive size-1.5 rounded-full' />
                              <span className='sr-only'>{t.banners.hasErrors}</span>
                            </>
                          )}
                        </TabsTrigger>
                      ))}
                    </TabsList>
                    {LOCALES.map((locale) => (
                      // Kept mounted, so both languages stay registered with the form.
                      <TabsContent key={locale} value={locale} keepMounted className='pt-3'>
                        <FieldGroup>
                          <form.AppField
                            name={`label.${locale}`}
                            children={(field) => <field.TextField label={t.banners.label} />}
                          />
                          <form.AppField
                            name={`title.${locale}`}
                            children={(field) => (
                              <field.TextareaField
                                label={t.banners.heading}
                                description={t.banners.headingHint}
                                rows={2}
                              />
                            )}
                          />
                          <form.AppField
                            name={`description.${locale}`}
                            children={(field) => (
                              <field.TextareaField label={t.banners.text} rows={3} />
                            )}
                          />
                          {BUTTONS.map((button) => (
                            <FieldSet key={button} className='rounded-lg border p-3'>
                              <FieldLegend variant='label' className='px-1'>
                                {t.banners[button]}
                              </FieldLegend>
                              <div className='grid items-start gap-4 sm:grid-cols-2'>
                                <form.AppField
                                  name={`${button}.text.${locale}`}
                                  children={(field) => (
                                    <field.TextField label={t.banners.buttonText} />
                                  )}
                                />
                                <form.AppField
                                  name={`${button}.url.${locale}`}
                                  children={(field) => (
                                    <field.TextField
                                      label={t.banners.buttonLink}
                                      placeholder='/...'
                                    />
                                  )}
                                />
                              </div>
                            </FieldSet>
                          ))}
                        </FieldGroup>
                      </TabsContent>
                    ))}
                  </Tabs>
                )}
              />
            </FieldGroup>
          </form>
        </div>

        <DialogFooter>
          <Button type='button' variant='outline' onClick={() => onOpenChange(false)}>
            {t.common.cancel}
          </Button>
          <LoadingButton loading={isPending} type='submit' form={formId}>
            {isEdit ? t.common.saveChanges : t.banners.add}
          </LoadingButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function BannerFormDialogTrigger() {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const { can } = useAuth();
  const { t } = useDashboardI18n();
  if (!can(PERMISSIONS.associationManage)) return null;

  // Read only while the form is open: the list has loaded by then.
  const banners = open ? queryClient.getQueryData(bannerQueries.list().queryKey) : undefined;
  const nextOrder = Math.max(0, ...(banners ?? []).map((item) => item.order)) + 1;

  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Icons.add className='mr-2 h-4 w-4' /> {t.banners.add}
      </Button>
      {/* Mounted on demand, so every new form starts empty. */}
      {open && <BannerFormDialog nextOrder={nextOrder} open={open} onOpenChange={setOpen} />}
    </>
  );
}
