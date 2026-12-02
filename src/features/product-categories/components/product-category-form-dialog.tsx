'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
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
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { useAppForm } from '@/lib/form';
import { productCategoryMutations, productCategoryQueries } from '../api/queries';
import type { ProductCategory } from '../api/types';
import {
  createProductCategorySchema,
  type ProductCategoryValues
} from '../schemas/product-category';

/** A dialog, mounted only while open, so it always starts from the category being edited. */
export function ProductCategoryFormDialog({
  category,
  onClose
}: {
  category?: ProductCategory;
  onClose: () => void;
}) {
  const { t } = useDashboardI18n();
  const labels = t.productCategories;
  const queryClient = useQueryClient();
  const save = useMutation({
    ...productCategoryMutations.save(),
    onSuccess: () => {
      toast.success(labels.saved);
      onClose();
    },
    onError: (error) => toast.error(error.message),
    onSettled: () => queryClient.invalidateQueries({ queryKey: productCategoryQueries.all() })
  });

  const defaultValues: ProductCategoryValues = {
    name: category?.name ?? '',
    description: category?.description ?? ''
  };
  const form = useAppForm({
    defaultValues,
    validators: { onSubmit: createProductCategorySchema(labels) },
    // Failures are reported by `onError`.
    onSubmit: ({ value }) =>
      save.mutateAsync({ id: category?.id, values: value }).catch(() => undefined)
  });

  return (
    <Dialog open onOpenChange={(open) => !open && !save.isPending && onClose()}>
      <DialogContent className='flex max-h-[90vh] min-w-0 flex-col gap-4 sm:max-w-lg'>
        <DialogHeader>
          <DialogTitle>{category ? labels.edit : labels.add}</DialogTitle>
          <DialogDescription className='sr-only'>{labels.description}</DialogDescription>
        </DialogHeader>
        <form
          noValidate
          className='flex min-h-0 flex-1 flex-col'
          onSubmit={(e) => {
            e.preventDefault();
            if (!form.state.isSubmitting) form.handleSubmit();
          }}
        >
          <FieldGroup className='flex-1 overflow-y-auto px-1 pb-4'>
            <form.AppField
              name='name'
              children={(field) => <field.TextField label={labels.name} required maxLength={150} />}
            />
            <form.AppField
              name='description'
              children={(field) => (
                <field.TextareaField label={labels.descriptionField} maxLength={2000} />
              )}
            />
          </FieldGroup>
          <DialogFooter className='flex-row justify-end border-t pt-4'>
            <Button type='button' variant='outline' disabled={save.isPending} onClick={onClose}>
              {t.common.cancel}
            </Button>
            <form.AppForm>
              <form.SubmitButton>{t.common.saveChanges}</form.SubmitButton>
            </form.AppForm>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
