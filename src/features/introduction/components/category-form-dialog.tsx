'use client';

import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import * as z from 'zod';
import { countLocaleErrors, LocaleTabsList } from '@/components/forms/locale-tabs-list';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import { LoadingButton } from '@/components/ui/loading-button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { Tabs, TabsContent } from '@/components/ui/tabs';
import { useAuth } from '@/features/auth/components/auth-provider';
import { PERMISSIONS } from '@/features/auth/permissions';
import { PageBodyFields } from '@/features/page-content/components/page-body-fields';
import { LOCALES, type Locale } from '@/i18n/config';
import { useAppForm } from '@/lib/form';
import { introductionMutations, introductionQueries } from '../api/queries';
import type { IntroductionCategory } from '../api/types';
import {
  getIntroductionCategorySchema,
  type IntroductionCategoryFormValues
} from '../schemas/introduction-category';

const MAX_COVER_SIZE = 5 * 1024 * 1024;

/** The chosen file is uploaded on submit; only its URL is saved. */
type FormValues = IntroductionCategoryFormValues & { coverFile?: File[] };

interface CategoryFormDialogProps {
  category?: IntroductionCategory;
  /** Suggested position of a new category: the end of the menu. */
  nextOrder?: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CategoryFormDialog({
  category,
  nextOrder = 0,
  open,
  onOpenChange
}: CategoryFormDialogProps) {
  const isEdit = !!category;
  const [tab, setTab] = useState<Locale>(LOCALES[0]);
  const queryClient = useQueryClient();
  const { t } = useDashboardI18n();
  const introductionCategorySchema = getIntroductionCategorySchema(t.validation);
  const formSchema = introductionCategorySchema.extend({
    coverFile: z.custom<File[] | undefined>()
  });

  const handlers = {
    onSuccess: () => {
      toast.success(isEdit ? t.categories.updated : t.categories.created);
      onOpenChange(false);
    },
    onError: (error: Error) => toast.error(error.message),
    onSettled: () => queryClient.invalidateQueries({ queryKey: introductionQueries.all() })
  };
  const createMutation = useMutation({
    ...introductionMutations.create(),
    ...handlers
  });
  const updateMutation = useMutation({
    ...introductionMutations.update(),
    ...handlers
  });

  const uploadMutation = useMutation({
    ...introductionMutations.uploadCover(),
    onError: (error) => toast.error(error.message)
  });

  const form = useAppForm({
    defaultValues: {
      name: category?.name ?? { vi: '', en: '' },
      slug: category?.slug ?? { vi: '', en: '' },
      description: category?.description ?? { vi: '', en: '' },
      coverImageUrl: category?.coverImageUrl ?? '',
      coverCaption: category?.coverCaption ?? { vi: '', en: '' },
      coverFile: undefined,
      content: category?.content ?? { vi: '', en: '' },
      // Shown from 1, stored from 0.
      order: (category?.order ?? nextOrder) + 1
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
      const parsed = introductionCategorySchema.parse({
        ...value,
        coverImageUrl
      });
      const values = { ...parsed, order: parsed.order - 1 };
      if (category) {
        updateMutation.mutate({ id: category.id, values });
      } else {
        createMutation.mutate(values);
      }
    }
  });

  const isPending =
    uploadMutation.isPending || createMutation.isPending || updateMutation.isPending;
  const formId = `introduction-category-form-${category?.id ?? 'new'}`;

  return (
    // Closing on an outside click would throw away what was written.
    <Dialog open={open} onOpenChange={onOpenChange} disablePointerDismissal>
      <DialogContent className='flex max-h-[90vh] flex-col sm:max-w-4xl'>
        <DialogHeader>
          <DialogTitle>{isEdit ? t.categories.editTitle : t.categories.add}</DialogTitle>
          <DialogDescription>{t.introduction.dialogDescription}</DialogDescription>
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
                    <form.AppField
                      name={`name.${locale}`}
                      children={(field) => <field.TextField label={t.categories.name} required />}
                    />
                    <form.AppField
                      name={`slug.${locale}`}
                      children={(field) => (
                        <field.TextField
                          label={t.common.slugLabel}
                          required
                          placeholder={locale === 'vi' ? 'lich-su-hinh-thanh' : 'history'}
                        />
                      )}
                    />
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
              <form.AppField
                name='order'
                children={(field) => (
                  <field.TextField
                    label={t.common.displayOrder}
                    type='number'
                    min={1}
                    required
                    description={t.common.displayOrderHint}
                  />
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
            {isEdit ? t.common.saveChanges : t.categories.add}
          </LoadingButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function CategoryFormDialogTrigger() {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const { can } = useAuth();
  const { t } = useDashboardI18n();
  if (!can(PERMISSIONS.associationManage)) return null;

  // Read only while the form is open: the list has loaded by then.
  const categories = open
    ? queryClient.getQueryData(introductionQueries.detail().queryKey)?.categories
    : undefined;
  const nextOrder = Math.max(-1, ...(categories ?? []).map((item) => item.order)) + 1;

  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Icons.add className='mr-2 h-4 w-4' /> {t.categories.add}
      </Button>
      {/* Mounted on demand, so every new form starts empty. */}
      {open && <CategoryFormDialog nextOrder={nextOrder} open={open} onOpenChange={setOpen} />}
    </>
  );
}
