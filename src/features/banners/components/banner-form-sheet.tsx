'use client';

import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { useState } from 'react';
import * as z from 'zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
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
import { useAuth } from '@/features/auth/components/auth-provider';
import { PERMISSIONS } from '@/features/auth/permissions';
import { useAppForm } from '@/lib/form';
import { bannerMutations, bannerQueries } from '../api/queries';
import type { Banner } from '../api/types';
import { getBannerSchema, type BannerFormValues } from '../schemas/banner';

type BannerFormValuesWithFile = BannerFormValues & { imageFile?: File[] };

interface BannerFormSheetProps {
  banner?: Banner;
  /** Suggested position of a new banner: after the last one. */
  nextOrder?: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function BannerFormSheet({
  banner,
  nextOrder = 1,
  open,
  onOpenChange
}: BannerFormSheetProps) {
  const isEdit = !!banner;
  const queryClient = useQueryClient();
  const { t } = useDashboardI18n();
  const bannerSchema = getBannerSchema(t.validation);
  const bannerFormSchema = bannerSchema.extend({ imageUrl: z.string().trim() });

  const handlers = {
    onSuccess: () => {
      toast.success(isEdit ? t.banners.updated : t.banners.created);
      onOpenChange(false);
    },
    onError: (error: Error) => toast.error(error.message),
    onSettled: () => queryClient.invalidateQueries({ queryKey: bannerQueries.all() })
  };
  const createMutation = useMutation({ ...bannerMutations.create(), ...handlers });
  const updateMutation = useMutation({ ...bannerMutations.update(), ...handlers });
  const uploadMutation = useMutation({ ...bannerMutations.upload() });

  const form = useAppForm({
    defaultValues: {
      imageUrl: banner?.imageUrl ?? '',
      imageFile: undefined,
      order: banner?.order ?? nextOrder
    } as BannerFormValuesWithFile,
    validators: { onSubmit: bannerFormSchema },
    onSubmit: async ({ value }) => {
      try {
        // Parsing applies the trimming that the validator only checks.
        const imageUrl = value.imageFile?.[0]
          ? await uploadMutation.mutateAsync(value.imageFile[0])
          : value.imageUrl;
        const values = bannerSchema.parse({ imageUrl, order: value.order });
        if (banner) {
          updateMutation.mutate({ id: banner.id, values });
        } else {
          createMutation.mutate(values);
        }
      } catch (error) {
        toast.error(error instanceof Error ? error.message : t.banners.uploadFailed);
      }
    }
  });

  const isPending =
    createMutation.isPending || updateMutation.isPending || uploadMutation.isPending;
  const formId = `banner-form-${banner?.id ?? 'new'}`;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className='flex flex-col'>
        <SheetHeader>
          <SheetTitle>{isEdit ? t.banners.editTitle : t.banners.add}</SheetTitle>
          <SheetDescription>{t.banners.sheetDescription}</SheetDescription>
        </SheetHeader>

        <div className='flex-1 overflow-auto'>
          <form
            id={formId}
            className='space-y-4 p-4'
            onSubmit={(e) => {
              e.preventDefault();
              form.handleSubmit();
            }}
          >
            <FieldGroup>
              <form.AppField
                name='imageFile'
                children={(field) => (
                  <field.FileUploadField
                    label={t.banners.upload}
                    description={t.banners.uploadHint}
                    maxSize={5 * 1024 * 1024}
                    currentUrl={banner?.imageUrl}
                  />
                )}
              />
              <form.AppField
                name='order'
                children={(field) => (
                  <field.TextField
                    label={t.common.displayOrder}
                    type='number'
                    min={0}
                    required
                    description={t.common.displayOrderHint}
                  />
                )}
              />
            </FieldGroup>
          </form>
        </div>

        <SheetFooter>
          <LoadingButton loading={isPending} type='submit' form={formId}>
            {isEdit ? t.common.saveChanges : t.banners.add}
          </LoadingButton>
          <Button type='button' variant='outline' onClick={() => onOpenChange(false)}>
            {t.common.cancel}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

export function BannerFormSheetTrigger() {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const { can } = useAuth();
  const { t } = useDashboardI18n();
  if (!can(PERMISSIONS.associationManage)) return null;

  // Read only while the form is open: the list has loaded by then.
  const banners = open ? queryClient.getQueryData(bannerQueries.list().queryKey) : undefined;
  const nextOrder = Math.max(0, ...(banners ?? []).map((item) => item.order)) + 1;

  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Icons.add className='mr-2 h-4 w-4' /> {t.banners.add}
      </Button>
      {/* Mounted on demand, so every new form starts empty. */}
      {open && <BannerFormSheet nextOrder={nextOrder} open={open} onOpenChange={setOpen} />}
    </>
  );
}
