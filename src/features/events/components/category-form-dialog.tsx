'use client';

import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { countLocaleErrors, LocaleTabsList } from '@/components/forms/locale-tabs-list';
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
import { FieldGroup } from '@/components/ui/field';
import { LoadingButton } from '@/components/ui/loading-button';
import { Tabs, TabsContent } from '@/components/ui/tabs';
import { slugify } from '@/features/blog/utils/slugify';
import { LOCALES, type Locale } from '@/i18n/config';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { useAppForm } from '@/lib/form';
import { eventCategoryMutations, eventCategoryQueries } from '../api/queries';
import type { EventCategory } from '../api/types';
import { getEventCategorySchema, type EventCategoryFormValues } from '../schemas/event';

interface CategoryFormDialogProps {
  category?: EventCategory;
  /** Suggested stored position of a new category: after the last one. */
  nextOrder?: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function EventCategoryFormDialog({
  category,
  nextOrder = 0,
  open,
  onOpenChange
}: CategoryFormDialogProps) {
  const isEdit = !!category;
  const [tab, setTab] = useState<Locale>(LOCALES[0]);
  const queryClient = useQueryClient();
  const { t } = useDashboardI18n();
  const schema = getEventCategorySchema(t.validation);

  const handlers = {
    onSuccess: () => {
      toast.success(isEdit ? t.categories.updated : t.categories.created);
      onOpenChange(false);
    },
    onError: (error: Error) => toast.error(error.message),
    onSettled: () => queryClient.invalidateQueries({ queryKey: eventCategoryQueries.all() })
  };
  const createMutation = useMutation({ ...eventCategoryMutations.create(), ...handlers });
  const updateMutation = useMutation({ ...eventCategoryMutations.update(), ...handlers });

  const form = useAppForm({
    defaultValues: {
      name: category?.name ?? { vi: '', en: '' },
      slug: category?.slug ?? { vi: '', en: '' },
      // Shown from 1, stored from 0.
      order: (category?.order ?? nextOrder) + 1
    } as EventCategoryFormValues,
    validators: { onSubmit: schema },
    // An error on a hidden tab would go unnoticed: open the first tab that has one.
    onSubmitInvalid: ({ formApi }) => {
      const invalid = LOCALES.filter(
        (locale) => countLocaleErrors(formApi.state.fieldMeta, locale) > 0
      );
      if (invalid.length > 0) {
        setTab((current) => (invalid.includes(current) ? current : invalid[0]));
      }
    },
    onSubmit: ({ value }) => {
      // Parsing applies the trimming that the validator only checks.
      const parsed = schema.parse(value);
      const values = { ...parsed, order: parsed.order - 1 };
      if (category) updateMutation.mutate({ id: category.id, values });
      else createMutation.mutate(values);
    }
  });

  const isPending = createMutation.isPending || updateMutation.isPending;
  const formId = `event-category-form-${category?.id ?? 'new'}`;

  return (
    // Closing on an outside click would throw away what was written.
    <Dialog open={open} onOpenChange={onOpenChange} disablePointerDismissal>
      <DialogContent className='flex max-h-[90vh] flex-col sm:max-w-xl'>
        <DialogHeader>
          <DialogTitle>{isEdit ? t.categories.editTitle : t.categories.add}</DialogTitle>
          <DialogDescription>{t.events.categoryDialogDescription}</DialogDescription>
        </DialogHeader>

        <div className='-mx-4 min-h-0 flex-1 overflow-auto px-4'>
          <form
            id={formId}
            noValidate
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
                      listeners={{
                        onBlur: ({ value }) => {
                          if (!form.getFieldValue(`slug.${locale}`)) {
                            form.setFieldValue(`slug.${locale}`, slugify(value));
                          }
                        }
                      }}
                      children={(field) => (
                        <field.TextField label={t.categories.name} required maxLength={200} />
                      )}
                    />
                    <form.AppField
                      name={`slug.${locale}`}
                      children={(field) => (
                        <field.TextField label={t.common.slugLabel} required maxLength={100} />
                      )}
                    />
                  </TabsContent>
                ))}
              </Tabs>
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

export function EventCategoryFormDialogTrigger() {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const { t } = useDashboardI18n();

  // Read only while the form is open: the list has loaded by then.
  const categories = open
    ? queryClient.getQueryData(eventCategoryQueries.list().queryKey)
    : undefined;
  const nextOrder = Math.max(-1, ...(categories ?? []).map((item) => item.order)) + 1;

  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Icons.add className='mr-2 h-4 w-4' /> {t.categories.add}
      </Button>
      {/* Mounted on demand, so every new form starts empty. */}
      {open && <EventCategoryFormDialog nextOrder={nextOrder} open={open} onOpenChange={setOpen} />}
    </>
  );
}
