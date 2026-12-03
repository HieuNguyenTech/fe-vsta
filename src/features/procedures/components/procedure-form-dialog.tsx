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
import { procedureMutations, procedureQueries } from '../api/queries';
import type { Localized, ProcedurePage } from '../api/types';
import type { ProcedureKey } from '../keys';
import { getProcedureSchema, type ProcedureFormValues } from '../schemas/procedure';
import { TemplateUrlField } from './template-url-field';

const blank = (): Localized => ({ vi: '', en: '' });

interface ProcedureFormDialogProps {
  procedureKey: ProcedureKey;
  page: ProcedurePage;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * One form for both languages: each tab shows the texts of a language, while the rows (cards,
 * steps, files) are shared, so adding a row in one tab adds it in the other.
 */
export function ProcedureFormDialog({
  procedureKey,
  page,
  open,
  onOpenChange
}: ProcedureFormDialogProps) {
  const [tab, setTab] = useState<Locale>(LOCALES[0]);
  const queryClient = useQueryClient();
  const { t } = useDashboardI18n();
  const schema = getProcedureSchema(t.validation);

  const saveMutation = useMutation({
    ...procedureMutations.save(),
    onSuccess: () => {
      toast.success(t.procedures.saved);
      onOpenChange(false);
    },
    onError: (error) => toast.error(error.message),
    onSettled: () => queryClient.invalidateQueries({ queryKey: procedureQueries.all() })
  });

  const form = useAppForm({
    defaultValues: {
      description: page.description,
      infoCards: page.infoCards,
      stepsTitle: page.stepsTitle,
      steps: page.steps,
      filesTitle: page.filesTitle,
      files: page.files,
      callout: page.callout
    } as ProcedureFormValues,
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
      saveMutation.mutate({ key: procedureKey, values: schema.parse(value) });
    }
  });

  const formId = `procedure-form-${procedureKey}`;
  const text = t.procedures;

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

        <RepeatedRows
          form={form}
          name='infoCards'
          title={text.infoCards}
          hint={text.infoCardsHint}
          addLabel={text.addInfoCard}
          removeLabel={text.removeRow}
          empty={{ label: blank(), value: blank() }}
          max={12}
          renderRow={(index) => (
            <div className='space-y-3'>
              <form.AppField
                name={`infoCards[${index}].label.${locale}`}
                children={(field) => (
                  <field.TextField
                    label={text.cardLabel}
                    placeholder={text.cardLabelPlaceholder}
                    maxLength={300}
                  />
                )}
              />
              <form.AppField
                name={`infoCards[${index}].value.${locale}`}
                children={(field) => (
                  <field.TextareaField label={text.cardValue} rows={2} maxLength={1500} />
                )}
              />
            </div>
          )}
        />

        <FieldSet>
          <FieldLegend variant='label'>{text.stepsSection}</FieldLegend>
          <form.AppField
            name={`stepsTitle.${locale}`}
            children={(field) => (
              <field.TextField
                label={text.sectionTitle}
                placeholder={text.stepsTitlePlaceholder}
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
            max={30}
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

        <FieldSet>
          <FieldLegend variant='label'>{text.filesSection}</FieldLegend>
          <form.AppField
            name={`filesTitle.${locale}`}
            children={(field) => (
              <field.TextField
                label={text.sectionTitle}
                placeholder={text.filesTitlePlaceholder}
                maxLength={300}
              />
            )}
          />
          <RepeatedRows
            form={form}
            name='files'
            title={text.files}
            hint={text.filesHint}
            addLabel={text.addFile}
            removeLabel={text.removeRow}
            empty={{ title: blank(), description: blank(), url: blank() }}
            max={30}
            renderRow={(index) => (
              <div className='space-y-3'>
                <form.AppField
                  name={`files[${index}].title.${locale}`}
                  children={(field) => <field.TextField label={text.fileTitle} maxLength={300} />}
                />
                <form.AppField
                  name={`files[${index}].description.${locale}`}
                  children={(field) => (
                    <field.TextField
                      label={text.fileDescription}
                      placeholder={text.fileDescriptionPlaceholder}
                      maxLength={1500}
                    />
                  )}
                />
                <form.Field
                  name={`files[${index}].url.${locale}`}
                  children={(field) => (
                    <TemplateUrlField
                      label={text.fileUrl}
                      value={field.state.value}
                      onChange={field.handleChange}
                      error={field.state.meta.errors[0]?.message}
                      uploadLabel={text.uploadFile}
                      placeholder={text.fileUrlPlaceholder}
                      tooLarge={text.fileTooLarge}
                    />
                  )}
                />
              </div>
            )}
          />
        </FieldSet>

        <FieldSet>
          <FieldLegend variant='label'>{text.callout}</FieldLegend>
          <p className='text-muted-foreground -mt-2 text-xs'>{text.calloutHint}</p>
          <form.AppField
            name={`callout.title.${locale}`}
            children={(field) => <field.TextField label={text.calloutTitle} maxLength={300} />}
          />
          <form.AppField
            name={`callout.description.${locale}`}
            children={(field) => (
              <field.TextareaField label={text.calloutDescription} rows={2} maxLength={1500} />
            )}
          />
          <div className='grid gap-3 md:grid-cols-2'>
            <form.AppField
              name={`callout.buttonLabel.${locale}`}
              children={(field) => <field.TextField label={text.buttonLabel} maxLength={300} />}
            />
            <form.AppField
              name={`callout.buttonUrl.${locale}`}
              children={(field) => (
                <field.TextField
                  label={text.buttonUrl}
                  placeholder='/vi/tra-cuu-giong/...'
                  description={text.buttonUrlHint}
                  maxLength={2000}
                />
              )}
            />
          </div>
        </FieldSet>
      </div>
    );
  }

  return (
    // Closing on an outside click would throw away what was written.
    <Dialog open={open} onOpenChange={onOpenChange} disablePointerDismissal>
      <DialogContent className='flex max-h-[92vh] flex-col sm:max-w-4xl'>
        <DialogHeader>
          <DialogTitle>{text.names[procedureKey]}</DialogTitle>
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
          <LoadingButton loading={saveMutation.isPending} type='submit' form={formId}>
            {t.common.saveChanges}
          </LoadingButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
