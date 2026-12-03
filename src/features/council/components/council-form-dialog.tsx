'use client';

import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { countLocaleErrors, LocaleTabsList } from '@/components/forms/locale-tabs-list';
import { RepeatedRows } from '@/components/forms/repeated-rows';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { FieldGroup, FieldLegend, FieldSet } from '@/components/ui/field';
import { LoadingButton } from '@/components/ui/loading-button';
import { Tabs, TabsContent } from '@/components/ui/tabs';
import { LOCALES, type Locale } from '@/i18n/config';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { useAppForm } from '@/lib/form';
import { councilMutations, councilQueries } from '../api/queries';
import type { CouncilPage, Localized } from '../api/types';
import { getCouncilSchema, type CouncilFormValues } from '../schemas/council';

const blank = (): Localized => ({ vi: '', en: '' });

const MAX_AVATAR_SIZE = 5 * 1024 * 1024;

/** The photos are uploaded on submit; only their addresses are saved. */
type FormValues = Omit<CouncilFormValues, 'experts'> & {
  experts: (CouncilFormValues['experts'][number] & { avatarFile?: File[] })[];
};

interface CouncilFormDialogProps {
  page: CouncilPage;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * One form for both languages: each tab shows the texts of a language, while the rows (experts,
 * steps) are shared, so adding a row in one tab adds it in the other.
 */
export function CouncilFormDialog({ page, open, onOpenChange }: CouncilFormDialogProps) {
  const [tab, setTab] = useState<Locale>(LOCALES[0]);
  const queryClient = useQueryClient();
  const { t } = useDashboardI18n();
  const schema = getCouncilSchema(t.validation);
  const text = t.council;

  const saveMutation = useMutation({
    ...councilMutations.save(),
    onSuccess: () => {
      toast.success(text.saved);
      onOpenChange(false);
    },
    onError: (error) => toast.error(error.message),
    onSettled: () => queryClient.invalidateQueries({ queryKey: councilQueries.all() })
  });

  const uploadMutation = useMutation({
    ...councilMutations.uploadAvatar(),
    onError: (error) => toast.error(error.message)
  });

  const form = useAppForm({
    defaultValues: {
      description: page.description,
      expertsEyebrow: page.expertsEyebrow,
      expertsTitle: page.expertsTitle,
      experts: page.experts,
      processTitle: page.processTitle,
      steps: page.steps
    } as FormValues,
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
    onSubmit: async ({ value, formApi }) => {
      const experts = [...value.experts];
      for (const [index, expert] of experts.entries()) {
        const file = expert.avatarFile?.[0];
        if (!file) continue;
        let avatarUrl: string;
        try {
          avatarUrl = await uploadMutation.mutateAsync(file);
        } catch {
          return; // Already reported by the mutation.
        }
        experts[index] = { ...expert, avatarUrl, avatarFile: undefined };
        // Kept, so saving again after an error does not upload the photo twice.
        formApi.setFieldValue(`experts[${index}].avatarUrl`, avatarUrl);
        formApi.setFieldValue(`experts[${index}].avatarFile`, undefined);
      }
      // Parsing applies the trimming that the validator only checks.
      saveMutation.mutate(schema.parse({ ...value, experts }));
    }
  });

  const formId = 'council-form';

  function renderFields(locale: Locale) {
    return (
      <div className='space-y-6 pt-2'>
        <form.AppField
          name={`description.${locale}`}
          children={(field) => (
            <field.TextareaField
              label={text.description}
              description={text.descriptionHint}
              rows={3}
              maxLength={1500}
              showCount
            />
          )}
        />

        <FieldSet>
          <FieldLegend variant='label'>{text.expertsSection}</FieldLegend>
          <div className='grid gap-3 md:grid-cols-2'>
            <form.AppField
              name={`expertsEyebrow.${locale}`}
              children={(field) => (
                <field.TextField
                  label={text.eyebrow}
                  placeholder={text.expertsEyebrowPlaceholder}
                  maxLength={300}
                />
              )}
            />
            <form.AppField
              name={`expertsTitle.${locale}`}
              children={(field) => (
                <field.TextField
                  label={text.sectionTitle}
                  placeholder={text.expertsTitlePlaceholder}
                  maxLength={300}
                />
              )}
            />
          </div>
          <RepeatedRows
            form={form}
            name='experts'
            title={text.experts}
            hint={text.expertsHint}
            addLabel={text.addExpert}
            removeLabel={text.removeRow}
            empty={{ name: blank(), field: blank(), organization: blank(), avatarUrl: '' }}
            max={60}
            renderRow={(index) => (
              <div className='grid gap-4 sm:grid-cols-[7rem_minmax(0,1fr)]'>
                <form.Subscribe selector={(state) => state.values.experts[index]?.avatarUrl ?? ''}>
                  {(currentUrl) => (
                    <form.AppField
                      name={`experts[${index}].avatarFile`}
                      children={(field) => (
                        <field.FileUploadField
                          label={text.expertAvatar}
                          maxSize={MAX_AVATAR_SIZE}
                          compact
                          currentUrl={currentUrl || undefined}
                          onRemoveCurrent={() =>
                            form.setFieldValue(`experts[${index}].avatarUrl`, '')
                          }
                        />
                      )}
                    />
                  )}
                </form.Subscribe>
                <div className='min-w-0 space-y-3'>
                  <form.AppField
                    name={`experts[${index}].name.${locale}`}
                    children={(field) => (
                      <field.TextField
                        label={text.expertName}
                        placeholder='PGS.TS. Nguyễn Văn A'
                        maxLength={300}
                      />
                    )}
                  />
                  <div className='grid gap-3 md:grid-cols-2'>
                    <form.AppField
                      name={`experts[${index}].field.${locale}`}
                      children={(field) => (
                        <field.TextField
                          label={text.expertField}
                          placeholder={text.expertFieldPlaceholder}
                          maxLength={300}
                        />
                      )}
                    />
                    <form.AppField
                      name={`experts[${index}].organization.${locale}`}
                      children={(field) => (
                        <field.TextField
                          label={text.expertOrganization}
                          placeholder={text.expertOrganizationPlaceholder}
                          maxLength={300}
                        />
                      )}
                    />
                  </div>
                </div>
              </div>
            )}
          />
        </FieldSet>

        <FieldSet>
          <FieldLegend variant='label'>{text.processSection}</FieldLegend>
          <form.AppField
            name={`processTitle.${locale}`}
            children={(field) => (
              <field.TextField
                label={text.sectionTitle}
                placeholder={text.processTitlePlaceholder}
                maxLength={300}
              />
            )}
          />
          <RepeatedRows
            form={form}
            name='steps'
            title={text.steps}
            hint={text.stepsHint}
            addLabel={text.addStep}
            removeLabel={text.removeRow}
            empty={{ title: blank(), description: blank() }}
            max={20}
            renderRow={(index) => (
              <div className='space-y-3'>
                <form.AppField
                  name={`steps[${index}].title.${locale}`}
                  children={(field) => (
                    <field.TextField label={`${text.stepTitle} ${index + 1}`} maxLength={300} />
                  )}
                />
                <form.AppField
                  name={`steps[${index}].description.${locale}`}
                  children={(field) => (
                    <field.TextareaField label={text.stepDescription} rows={2} maxLength={1500} />
                  )}
                />
              </div>
            )}
          />
        </FieldSet>
      </div>
    );
  }

  return (
    // Closing on an outside click would throw away what was written.
    <Dialog open={open} onOpenChange={onOpenChange} disablePointerDismissal>
      <DialogContent className='flex max-h-[92vh] flex-col sm:max-w-4xl'>
        <DialogHeader>
          <DialogTitle>{text.name}</DialogTitle>
          <DialogDescription>{text.dialogDescription}</DialogDescription>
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
                  <TabsContent key={locale} value={locale} keepMounted>
                    {renderFields(locale)}
                  </TabsContent>
                ))}
              </Tabs>
            </FieldGroup>
          </form>
        </div>

        <DialogFooter>
          <Button type='button' variant='outline' onClick={() => onOpenChange(false)}>
            {t.common.cancel}
          </Button>
          <LoadingButton
            loading={saveMutation.isPending || uploadMutation.isPending}
            type='submit'
            form={formId}
          >
            {t.common.saveChanges}
          </LoadingButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
