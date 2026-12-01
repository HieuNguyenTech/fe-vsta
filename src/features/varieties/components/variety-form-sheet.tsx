'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle
} from '@/components/ui/sheet';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { useAppForm } from '@/lib/form';
import { varietyMutations, varietyQueries } from '../api/queries';
import { CIRCULATION_FORMS, CROP_GROUPS, VALIDITIES, type ReviewedVariety } from '../api/types';
import { createVarietySchema, type VarietyValues } from '../schemas/variety';

const TEXT_FIELDS = [
  'author',
  'decisionNumber',
  'growthDuration',
  'averageYield',
  'region'
] as const;

/** The choices of a select, with their names in the language of the page. */
const options = <T extends string>(values: readonly T[], names: Record<T, string>) =>
  values.map((value) => ({ value, label: names[value] }));

/** Mounted only while open, so it always starts from the variety being edited. */
export function VarietyFormSheet({
  variety,
  onClose
}: {
  variety?: ReviewedVariety;
  onClose: () => void;
}) {
  const { t } = useDashboardI18n();
  const labels = t.varieties.fields;
  const queryClient = useQueryClient();
  const save = useMutation({
    ...varietyMutations.saveOwn(),
    onSuccess: () => {
      toast.success(t.varieties.submitted);
      onClose();
    },
    onError: (error) => toast.error(error.message),
    onSettled: () => queryClient.invalidateQueries({ queryKey: varietyQueries.all() })
  });

  const defaultValues: VarietyValues = {
    name: variety?.name ?? '',
    code: variety?.code ?? '',
    cropGroup: variety?.cropGroup ?? 'rice',
    species: variety?.species ?? '',
    form: variety?.form ?? 'recognised',
    author: variety?.author ?? '',
    decisionNumber: variety?.decisionNumber ?? '',
    issuedOn: variety?.issuedOn ?? '',
    growthDuration: variety?.growthDuration ?? '',
    averageYield: variety?.averageYield ?? '',
    region: variety?.region ?? '',
    validity: variety?.validity ?? 'valid',
    file: undefined,
    removeDocument: false
  };
  const form = useAppForm({
    defaultValues,
    validators: { onSubmit: createVarietySchema(t.varieties.errors) },
    // Failures are reported by `onError`.
    onSubmit: ({ value }) =>
      save.mutateAsync({ id: variety?.id, values: value }).catch(() => undefined)
  });

  return (
    <Sheet open onOpenChange={(open) => !open && !save.isPending && onClose()}>
      <SheetContent className='flex w-full flex-col sm:max-w-xl'>
        <SheetHeader>
          <SheetTitle>{variety ? t.varieties.edit : t.varieties.add}</SheetTitle>
          <SheetDescription>{t.varieties.reviewHint}</SheetDescription>
        </SheetHeader>
        <form
          noValidate
          className='flex min-h-0 flex-1 flex-col'
          onSubmit={(e) => {
            e.preventDefault();
            if (!form.state.isSubmitting) form.handleSubmit();
          }}
        >
          <FieldGroup className='flex-1 overflow-y-auto px-4 pb-4'>
            <form.AppField
              name='name'
              children={(field) => <field.TextField label={labels.name} required maxLength={200} />}
            />
            <form.AppField
              name='code'
              children={(field) => <field.TextField label={labels.code} required maxLength={50} />}
            />
            <form.AppField
              name='cropGroup'
              children={(field) => (
                <field.SelectField
                  label={labels.cropGroup}
                  required
                  options={options(CROP_GROUPS, t.varieties.cropGroups)}
                />
              )}
            />
            <form.AppField
              name='species'
              children={(field) => (
                <field.TextField label={labels.species} required maxLength={200} />
              )}
            />
            <form.AppField
              name='form'
              children={(field) => (
                <field.SelectField
                  label={labels.form}
                  required
                  options={options(CIRCULATION_FORMS, t.varieties.forms)}
                />
              )}
            />
            <form.AppField
              name='validity'
              children={(field) => (
                <field.SelectField
                  label={labels.validity}
                  required
                  options={options(VALIDITIES, t.varieties.validities)}
                />
              )}
            />
            <form.AppField
              name='issuedOn'
              children={(field) => <field.TextField label={labels.issuedOn} type='date' />}
            />
            {TEXT_FIELDS.map((name) => (
              <form.AppField
                key={name}
                name={name}
                children={(field) => (
                  <field.TextField
                    label={labels[name]}
                    maxLength={name === 'author' || name === 'region' ? 300 : 100}
                  />
                )}
              />
            ))}
            <form.Field
              name='file'
              children={(field) => {
                const error = field.state.meta.errors[0]?.message;

                return (
                  <Field data-invalid={!!error}>
                    <FieldLabel htmlFor={field.name}>{labels.document}</FieldLabel>
                    <Input
                      id={field.name}
                      type='file'
                      accept='application/pdf,.pdf'
                      aria-invalid={!!error}
                      onChange={(e) => field.handleChange(e.target.files?.[0])}
                    />
                    <FieldDescription>
                      {variety?.documentName
                        ? `${t.varieties.currentFile}: ${variety.documentName}`
                        : t.varieties.fileHint}
                    </FieldDescription>
                    {error && <FieldError>{error}</FieldError>}
                  </Field>
                );
              }}
            />
            {variety?.documentName && (
              <form.Field
                name='removeDocument'
                children={(field) => (
                  <Field orientation='horizontal'>
                    <Checkbox
                      id={field.name}
                      checked={field.state.value}
                      onCheckedChange={(checked) => field.handleChange(checked === true)}
                    />
                    <FieldLabel htmlFor={field.name} className='font-normal'>
                      {t.varieties.removeFile}
                    </FieldLabel>
                  </Field>
                )}
              />
            )}
          </FieldGroup>
          <SheetFooter className='flex-row justify-end border-t'>
            <Button type='button' variant='outline' disabled={save.isPending} onClick={onClose}>
              {t.common.cancel}
            </Button>
            <form.AppForm>
              <form.SubmitButton>{t.varieties.submit}</form.SubmitButton>
            </form.AppForm>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
