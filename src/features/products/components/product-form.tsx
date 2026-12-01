'use client';

import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { Button } from '@/components/ui/button';
import { LoadingButton } from '@/components/ui/loading-button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { FieldGroup } from '@/components/ui/field';
import { useAppForm } from '@/lib/form';
import { categoryOptions } from '@/features/products/constants/product-options';
import { getProductSchema, type ProductFormValues } from '@/features/products/schemas/product';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { productMutations, productQueries } from '../api/queries';
import type { Product } from '../api/types';

export default function ProductForm({
  initialData,
  pageTitle
}: {
  initialData: Product | null;
  pageTitle: string;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const isEdit = !!initialData;
  const { t } = useDashboardI18n();

  const createMutation = useMutation({
    ...productMutations.create(),
    onSuccess: () => {
      toast.success(t.products.created);
      router.push('/dashboard/product');
    },
    onError: () => {
      toast.error(t.products.createFailed);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: productQueries.all() })
  });

  const updateMutation = useMutation({
    ...productMutations.update(),
    onSuccess: () => {
      toast.success(t.products.updated);
      router.push('/dashboard/product');
    },
    onError: () => {
      toast.error(t.products.updateFailed);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: productQueries.all() })
  });

  const form = useAppForm({
    defaultValues: {
      image: undefined,
      name: initialData?.name ?? '',
      category: initialData?.category ?? '',
      price: initialData?.price,
      description: initialData?.description ?? ''
    } as ProductFormValues,
    validators: {
      onSubmit: getProductSchema(t.validation)
    },
    onSubmit: ({ value }) => {
      const payload = {
        name: value.name,
        category: value.category,
        price: value.price!,
        description: value.description
      };

      if (isEdit) {
        updateMutation.mutate({ id: initialData.id, values: payload });
      } else {
        createMutation.mutate(payload);
      }
    }
  });

  const isPending = createMutation.isPending || updateMutation.isPending;

  return (
    <Card className='mx-auto w-full max-w-3xl'>
      <CardHeader>
        <CardTitle className='text-left text-2xl font-bold'>{pageTitle}</CardTitle>
      </CardHeader>
      <CardContent>
        <form
          className='space-y-8'
          onSubmit={(e) => {
            e.preventDefault();
            form.handleSubmit();
          }}
        >
          <FieldGroup>
            <form.AppField
              name='image'
              children={(field) => (
                <field.FileUploadField
                  label={t.products.image}
                  description={t.products.imageHint}
                  maxSize={5 * 1024 * 1024}
                  maxFiles={4}
                />
              )}
            />

            <div className='grid grid-cols-1 gap-6 md:grid-cols-2'>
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
            </div>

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

          <div className='flex justify-end gap-2'>
            <Button type='button' variant='outline' onClick={() => router.back()}>
              {t.common.cancel}
            </Button>
            <LoadingButton loading={isPending} type='submit'>
              {isEdit ? t.products.submitUpdate : t.products.submitCreate}
            </LoadingButton>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
