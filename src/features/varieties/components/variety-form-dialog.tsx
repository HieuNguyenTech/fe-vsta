'use client';

import { useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { FileDropzone } from '@/components/file-dropzone';
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { useAppForm } from '@/lib/form';
import { approvalMutations } from '@/features/approvals/api/queries';
import { productCategoryQueries } from '@/features/product-categories/api/queries';
import { varietyMutations, varietyQueries } from '../api/queries';
import { CIRCULATION_FORMS, VALIDITIES, type ReviewedVariety } from '../api/types';
import { createVarietySchema, type VarietyValues } from '../schemas/variety';

/** Short values: two to a row. */
const SHORT_FIELDS = ['decisionNumber', 'growthDuration', 'averageYield'] as const;
/** Long values: a row each. */
const LONG_FIELDS = ['author', 'region'] as const;

/** Names that differ only in letter case, accents or spacing are one category. */
const sameName = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/gi, 'd')
    .replace(/s+/g, ' ')
    .trim()
    .toLowerCase();

/** The choices of a select, with their names in the language of the page. */
const options = <T extends string>(values: readonly T[], names: Record<T, string>) =>
  values.map((value) => ({ value, label: names[value] }));

/**
 * A dialog, mounted only while open, so it always starts from the variety being edited.
 * With `manage`, the office corrects a variety of a member: its status and request stay.
 */
export function VarietyFormDialog({
  variety,
  manage = false,
  onClose
}: {
  variety?: ReviewedVariety;
  manage?: boolean;
  onClose: () => void;
}) {
  const { t } = useDashboardI18n();
  const labels = t.varieties.fields;
  const queryClient = useQueryClient();
  const save = useMutation({
    ...varietyMutations.saveOwn(),
    onError: (error) => toast.error(error.message),
    onSettled: () => queryClient.invalidateQueries({ queryKey: varietyQueries.all() })
  });
  const saveManaged = useMutation({
    ...varietyMutations.updateManaged(),
    onError: (error) => toast.error(error.message),
    // The approvals show the content too.
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: varietyQueries.all() }),
        queryClient.invalidateQueries({ queryKey: ['approvals'] })
      ])
  });
  const saving = save.isPending || saveManaged.isPending;
  const send = useMutation({
    ...approvalMutations.submit(),
    // The lists show the new status of the content too.
    onSettled: () => queryClient.invalidateQueries()
  });
  // Set by the button pressed: "save and send" also asks the office to review the new variety.
  const sendAfterSave = useRef(false);

  const submit = async (values: VarietyValues) => {
    if (manage && variety) {
      await saveManaged.mutateAsync({ id: variety.id, values });
      toast.success(t.varieties.saved);
      onClose();
      return;
    }
    const id = await save.mutateAsync({ id: variety?.id, values });
    if (sendAfterSave.current) {
      try {
        await send.mutateAsync({ type: 'product', targetId: id });
        toast.success(t.approvals.sent);
      } catch (error) {
        // Saved as a draft: it can still be sent from the list.
        toast.error(error instanceof Error ? error.message : String(error));
      }
    } else toast.success(t.varieties.saved);
    onClose();
  };

  // The office reads the categories from its own list: the one of the members is closed to it.
  const own = useQuery({ ...varietyQueries.categories(), enabled: !manage });
  const managed = useQuery({ ...productCategoryQueries.list(), enabled: manage });
  const categories = manage ? managed.data : own.data;
  const [newCategory, setNewCategory] = useState('');
  const [addingCategory, setAddingCategory] = useState(false);
  const duplicate = categories?.find(
    (category) => newCategory.trim() !== '' && sameName(category.name) === sameName(newCategory)
  );
  const addCategory = useMutation({
    ...varietyMutations.createCategory(),
    onSuccess: (created) => {
      // In the options before the field holds it, or the select would show the id.
      queryClient.setQueryData(varietyQueries.categories().queryKey, (current) => [
        ...(current ?? []),
        created
      ]);
      const { id } = created;
      setNewCategory('');
      setAddingCategory(false);
      form.setFieldValue('categoryId', id);
    },
    onError: (error) => toast.error(error.message),
    onSettled: () =>
      queryClient.invalidateQueries({
        queryKey: varietyQueries.categories().queryKey
      })
  });

  const defaultValues: VarietyValues = {
    name: variety?.name ?? '',
    categoryId: variety?.categoryId ?? '',
    code: variety?.code ?? '',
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
    // Failures of the save are reported by its `onError`.
    onSubmit: ({ value }) => submit(value).catch(() => undefined)
  });

  return (
    <Dialog open onOpenChange={(open) => !open && !saving && !send.isPending && onClose()}>
      <DialogContent className='flex max-h-[90vh] min-w-0 flex-col gap-4 overflow-hidden sm:max-w-3xl'>
        <DialogHeader>
          <DialogTitle>{variety ? t.varieties.edit : t.varieties.add}</DialogTitle>
          <DialogDescription>
            {manage ? variety?.ownerName : t.varieties.reviewHint}
          </DialogDescription>
        </DialogHeader>
        <form
          noValidate
          className='flex min-h-0 flex-1 flex-col'
          onSubmit={(e) => {
            e.preventDefault();
            if (!form.state.isSubmitting) form.handleSubmit();
          }}
        >
          <FieldGroup className='-mx-1 grid flex-1 grid-cols-[minmax(0,1fr)] content-start gap-x-4 gap-y-5 overflow-x-hidden overflow-y-auto px-1 pb-4 *:min-w-0 sm:grid-cols-[repeat(2,minmax(0,1fr))]'>
            <form.AppField
              name='name'
              children={(field) => <field.TextField label={labels.name} required maxLength={200} />}
            />
            <form.AppField
              name='code'
              children={(field) => <field.TextField label={labels.code} required maxLength={50} />}
            />
            <form.AppField
              name='categoryId'
              children={(field) =>
                categories ? (
                  <field.SelectField
                    label={labels.category}
                    required
                    options={categories.map(({ id, name }) => ({
                      value: id,
                      label: name
                    }))}
                    onAdd={manage ? undefined : () => setAddingCategory(true)}
                    addLabel={manage ? undefined : labels.addCategory}
                  />
                ) : (
                  // The select would show the id until the names are loaded.
                  <Skeleton className='h-11 w-full' />
                )
              }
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
            {SHORT_FIELDS.map((name) => (
              <form.AppField
                key={name}
                name={name}
                children={(field) => <field.TextField label={labels[name]} maxLength={100} />}
              />
            ))}
            <form.AppField
              name='issuedOn'
              children={(field) => <field.DateInputField label={labels.issuedOn} />}
            />
            {LONG_FIELDS.map((name) => (
              <div key={name} className='sm:col-span-2'>
                <form.AppField
                  name={name}
                  children={(field) => <field.TextField label={labels[name]} maxLength={300} />}
                />
              </div>
            ))}
            <div className='sm:col-span-2'>
              <form.Field
                name='file'
                children={(field) => {
                  const error = field.state.meta.errors[0]?.message;

                  return (
                    <Field data-invalid={!!error}>
                      <FieldLabel htmlFor={field.name}>{labels.document}</FieldLabel>
                      <FileDropzone
                        id={field.name}
                        file={field.state.value}
                        onChange={(file) => field.handleChange(file)}
                        accept='application/pdf,.pdf'
                        maxSize={5 * 1024 * 1024}
                        prompt={t.varieties.dropPrompt}
                        hint={t.varieties.fileHint}
                        tooLarge={t.varieties.fileHint}
                        wrongType={t.varieties.fileHint}
                        removeLabel={t.varieties.removeChosenFile}
                        invalid={!!error}
                        currentName={
                          variety?.documentName
                            ? `${t.varieties.currentFile}: ${variety.documentName}`
                            : undefined
                        }
                      />
                      {error && <FieldError>{error}</FieldError>}
                    </Field>
                  );
                }}
              />
            </div>
            <div className='sm:col-span-2'>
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
            </div>
          </FieldGroup>
          <DialogFooter className='flex-row justify-end border-t pt-4'>
            <Button type='button' variant='outline' disabled={saving} onClick={onClose}>
              {t.common.cancel}
            </Button>
            <form.AppForm>
              <form.SubmitButton
                variant={variety ? 'default' : 'outline'}
                onClick={() => (sendAfterSave.current = false)}
              >
                {t.varieties.save}
              </form.SubmitButton>
              {/* Only a new variety: one being edited may already be under review. */}
              {!variety && (
                <form.SubmitButton onClick={() => (sendAfterSave.current = true)}>
                  {t.approvals.saveAndSend}
                </form.SubmitButton>
              )}
            </form.AppForm>
          </DialogFooter>
        </form>
      </DialogContent>
      <Dialog open={addingCategory} onOpenChange={setAddingCategory}>
        <DialogContent className='sm:max-w-sm'>
          <DialogHeader>
            <DialogTitle>{labels.addCategory}</DialogTitle>
          </DialogHeader>
          <Input
            autoFocus
            value={newCategory}
            maxLength={150}
            placeholder={labels.category}
            onChange={(e) => setNewCategory(e.target.value)}
            aria-invalid={!!duplicate}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                if (newCategory.trim() && !duplicate && !addCategory.isPending)
                  addCategory.mutate(newCategory.trim());
              }
            }}
          />
          {duplicate && (
            <div className='text-destructive flex items-center justify-between gap-2 text-sm'>
              <span>
                {labels.categoryExists} ({duplicate.name})
              </span>
              <Button
                type='button'
                variant='link'
                size='sm'
                onClick={() => {
                  form.setFieldValue('categoryId', duplicate.id);
                  setNewCategory('');
                  setAddingCategory(false);
                }}
              >
                {labels.useExisting}
              </Button>
            </div>
          )}
          <DialogFooter className='flex-row justify-end'>
            <Button type='button' variant='outline' onClick={() => setAddingCategory(false)}>
              {t.common.cancel}
            </Button>
            <Button
              type='button'
              disabled={!newCategory.trim() || !!duplicate || addCategory.isPending}
              onClick={() => addCategory.mutate(newCategory.trim())}
            >
              {labels.addCategory}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Dialog>
  );
}
