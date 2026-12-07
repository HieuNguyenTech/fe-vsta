'use client';

import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useState } from 'react';
import { AlertModal } from '@/components/modal/alert-modal';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import { LoadingButton } from '@/components/ui/loading-button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle
} from '@/components/ui/sheet';
import { useAppForm } from '@/lib/form';
import { categoryOptions } from '@/features/products/constants/product-options';
import { getProductSchema, type ProductFormValues } from '@/features/products/schemas/product';
import { productMutations, productQueries } from '../api/queries';
import type { Product } from '../api/types';

interface ProductFormSheetProps {
  product: Product;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Edits a product in a side sheet, without leaving the product list. */
export function ProductFormSheet({ product, open, onOpenChange }: ProductFormSheetProps) {
  const { t } = useDashboardI18n();

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className='flex flex-col sm:max-w-lg'>
        <SheetHeader>
          <SheetTitle>{t.products.editTitle}</SheetTitle>
          <SheetDescription>{product.name}</SheetDescription>
        </SheetHeader>
        {open && <ProductSheetForm product={product} onDone={() => onOpenChange(false)} />}
      </SheetContent>
    </Sheet>
  );
}

function ProductSheetForm({ product, onDone }: { product: Product; onDone: () => void }) {
  const { t } = useDashboardI18n();
  const queryClient = useQueryClient();

  const updateMutation = useMutation({
    ...productMutations.update(),
    onSuccess: () => {
      toast.success(t.products.updated);
      onDone();
    },
    onError: () => {
      toast.error(t.products.updateFailed);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: productQueries.all() })
  });

  const [confirmOpen, setConfirmOpen] = useState(false);
  const deleteMutation = useMutation({
    ...productMutations.delete(),
    onSuccess: () => {
      toast.success(t.products.deleted);
      setConfirmOpen(false);
      onDone();
    },
    onError: () => {
      toast.error(t.products.deleteFailed);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: productQueries.all() })
  });

  const form = useAppForm({
    defaultValues: {
      image: undefined,
      name: product.name,
      category: product.category,
      price: product.price,
      description: product.description
    } as ProductFormValues,
    validators: {
      onSubmit: getProductSchema(t.validation)
    },
    onSubmit: ({ value }) => {
      updateMutation.mutate({
        id: product.id,
        values: {
          name: value.name,
          category: value.category,
          price: value.price!,
          description: value.description
        }
      });
    }
  });

  return (
    <form
      className='flex min-h-0 flex-1 flex-col'
      onSubmit={(e) => {
        e.preventDefault();
        form.handleSubmit();
      }}
    >
      <div className='flex-1 overflow-y-auto px-4'>
        <FieldGroup>
          <form.AppField
            name='name'
            children={(field) => (
              <field.TextField
                label={t.products.name}
                required
                placeholder={t.products.namePlaceholder}
              />
            )}
          />
          <form.AppField
            name='category'
            children={(field) => (
              <field.SelectField
                label={t.products.category}
                required
                options={categoryOptions.map(({ value }) => ({
                  value,
                  label: t.products.formCategories[value]
                }))}
                placeholder={t.products.categoryPlaceholder}
              />
            )}
          />
          <form.AppField
            name='price'
            children={(field) => (
              <field.TextField
                label={t.products.price}
                required
                type='number'
                min={0}
                step={0.01}
                placeholder={t.products.pricePlaceholder}
              />
            )}
          />
          <form.AppField
            name='description'
            children={(field) => (
              <field.TextareaField
                label={t.common.description}
                required
                placeholder={t.products.descriptionPlaceholder}
                maxLength={500}
                rows={4}
              />
            )}
          />
        </FieldGroup>
      </div>
      <AlertModal
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => deleteMutation.mutate(product.id)}
        loading={deleteMutation.isPending}
      />
      <SheetFooter className='flex-row justify-end gap-2'>
        <Button
          type='button'
          variant='destructive'
          className='mr-auto'
          disabled={updateMutation.isPending}
          onClick={() => setConfirmOpen(true)}
        >
          <Icons.trash className='mr-2 h-4 w-4' /> {t.common.delete}
        </Button>
        <Button type='button' variant='outline' onClick={onDone}>
          {t.common.cancel}
        </Button>
        <LoadingButton loading={updateMutation.isPending} type='submit'>
          {t.products.submitUpdate}
        </LoadingButton>
      </SheetFooter>
    </form>
  );
}
