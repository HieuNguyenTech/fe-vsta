'use client';

import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import * as z from 'zod';
import { countLocaleErrors, LocaleTabsList } from '@/components/forms/locale-tabs-list';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { FieldGroup } from '@/components/ui/field';
import { LoadingButton } from '@/components/ui/loading-button';
import { Tabs, TabsContent } from '@/components/ui/tabs';
import { LOCALES, type Locale } from '@/i18n/config';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { useAppForm } from '@/lib/form';
import { pageContentMutations, pageContentQueries } from '../api/queries';
import type { PageContent } from '../api/types';
import type { ContentPageKey } from '../pages';
import { getPageContentSchema, type PageContentFormValues } from '../schemas/page-content';
import { PageBodyFields } from './page-body-fields';

const MAX_COVER_SIZE = 5 * 1024 * 1024;

/** The chosen file is uploaded on submit; only its URL is saved. */
type FormValues = PageContentFormValues & { coverFile?: File[] };

interface PageContentDialogProps {
  pageKey: ContentPageKey;
  page: PageContent;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function PageContentDialog({ pageKey, page, open, onOpenChange }: PageContentDialogProps) {
  const [tab, setTab] = useState<Locale>(LOCALES[0]);
  const queryClient = useQueryClient();
  const { t } = useDashboardI18n();
  const pageContentSchema = getPageContentSchema(t.validation);
  const formSchema = pageContentSchema.extend({
    coverFile: z.custom<File[] | undefined>()
  });

  const saveMutation = useMutation({
    ...pageContentMutations.save(),
    onSuccess: () => {
      toast.success(t.pageContent.saved);
      onOpenChange(false);
    },
    onError: (error) => toast.error(error.message),
    onSettled: () => queryClient.invalidateQueries({ queryKey: pageContentQueries.all() })
  });

  const uploadMutation = useMutation({
    ...pageContentMutations.uploadCover(),
    onError: (error) => toast.error(error.message)
  });

  const form = useAppForm({
    defaultValues: {
      description: page.description,
      coverImageUrl: page.coverImageUrl,
      coverCaption: page.coverCaption,
      coverFile: undefined,
      content: page.content
    } as FormValues,
    validators: { onSubmit: formSchema },
    // An error on a hidden tab would go unnoticed: open the first tab that has one.
    onSubmitInvalid: ({ formApi }) => {
      const invalid = LOCALES.filter(
        (locale) => countLocaleErrors(formApi.state.fieldMeta, locale) > 0
      );
      if (invalid.length > 0) {
        setTab((current) => (invalid.includes(current) ? current : invalid[0]));
      }
    },
    onSubmit: async ({ value, formApi }) => {
      let { coverImageUrl } = value;
      const file = value.coverFile?.[0];
      if (file) {
        try {
          coverImageUrl = await uploadMutation.mutateAsync(file);
        } catch {
          return; // Already reported by the mutation.
        }
        // Kept, so saving again after an error does not upload the file twice.
        formApi.setFieldValue('coverImageUrl', coverImageUrl);
        formApi.setFieldValue('coverFile', undefined);
      }
      // Parsing applies the trimming that the validator only checks.
      const values = pageContentSchema.parse({ ...value, coverImageUrl });
      saveMutation.mutate({ key: pageKey, values });
    }
  });

  const isPending = uploadMutation.isPending || saveMutation.isPending;
  const formId = `page-content-form-${pageKey}`;

  return (
    // Closing on an outside click would throw away what was written.
    <Dialog open={open} onOpenChange={onOpenChange} disablePointerDismissal>
      <DialogContent className='flex max-h-[90vh] flex-col sm:max-w-4xl'>
        <DialogHeader>
          <DialogTitle>{t.pageContent.names[pageKey]}</DialogTitle>
          <DialogDescription>{t.pageContent.dialogDescription}</DialogDescription>
        </DialogHeader>

        <div className='-mx-4 min-h-0 flex-1 overflow-auto px-4'>
          <form
            id={formId}
            className='py-1'
            onSubmit={(e) => {
              e.preventDefault();
              form.handleSubmit();
            }}
          >
            <FieldGroup>
              <Tabs value={tab} onValueChange={(value) => setTab(value as Locale)}>
                <form.Subscribe selector={(state) => state.fieldMeta}>
                  {(fieldMeta) => <LocaleTabsList fieldMeta={fieldMeta} />}
                </form.Subscribe>
                {LOCALES.map((locale) => (
                  // Kept mounted, so the hidden language is still validated.
                  <TabsContent key={locale} value={locale} className='space-y-4 pt-2' keepMounted>
                    <PageBodyFields
                      form={form}
                      fields={{
                        description: `description.${locale}`,
                        coverCaption: `coverCaption.${locale}`,
                        content: `content.${locale}`
                      }}
                    />
                  </TabsContent>
                ))}
              </Tabs>
              <form.Subscribe selector={(state) => state.values.coverImageUrl}>
                {(currentUrl) => (
                  <form.AppField
                    name='coverFile'
                    children={(field) => (
                      <field.FileUploadField
                        label={t.introduction.cover}
                        description={t.introduction.coverHint}
                        maxSize={MAX_COVER_SIZE}
                        currentUrl={currentUrl}
                        onRemoveCurrent={() => form.setFieldValue('coverImageUrl', '')}
                      />
                    )}
                  />
                )}
              </form.Subscribe>
            </FieldGroup>
          </form>
        </div>

        <DialogFooter>
          <Button type='button' variant='outline' onClick={() => onOpenChange(false)}>
            {t.common.cancel}
          </Button>
          <LoadingButton loading={isPending} type='submit' form={formId}>
            {t.common.saveChanges}
          </LoadingButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
