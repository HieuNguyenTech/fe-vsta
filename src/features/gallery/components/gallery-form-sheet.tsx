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
import { galleryMutations, galleryQueries } from '../api/queries';
import type { GalleryImage } from '../api/types';
import { getGalleryImageSchema, type GalleryImageFormValues } from '../schemas/gallery-image';

type FormValues = GalleryImageFormValues & { imageFile?: File[] };

interface GalleryFormSheetProps {
  image?: GalleryImage;
  /** Suggested position of a new photo: after the last one. */
  nextOrder?: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function GalleryFormSheet({
  image,
  nextOrder = 1,
  open,
  onOpenChange
}: GalleryFormSheetProps) {
  const isEdit = !!image;
  const queryClient = useQueryClient();
  const { t } = useDashboardI18n();
  const schema = getGalleryImageSchema(t.validation);
  // The image may come from the upload instead of the URL, so it is checked after upload.
  const formSchema = schema.extend({ imageUrl: z.string().trim() });

  const handlers = {
    onSuccess: () => {
      toast.success(isEdit ? t.gallery.updated : t.gallery.created);
      onOpenChange(false);
    },
    onError: (error: Error) => toast.error(error.message),
    onSettled: () => queryClient.invalidateQueries({ queryKey: galleryQueries.all() })
  };
  const createMutation = useMutation({
    ...galleryMutations.create(),
    ...handlers
  });
  const updateMutation = useMutation({
    ...galleryMutations.update(),
    ...handlers
  });
  const uploadMutation = useMutation({ ...galleryMutations.upload() });

  const form = useAppForm({
    defaultValues: {
      title: image?.title ?? '',
      description: image?.description ?? '',
      imageUrl: image?.imageUrl ?? '',
      imageFile: undefined,
      order: image?.order ?? nextOrder
    } as FormValues,
    validators: { onSubmit: formSchema },
    onSubmit: async ({ value }) => {
      try {
        const imageUrl = value.imageFile?.[0]
          ? await uploadMutation.mutateAsync(value.imageFile[0])
          : value.imageUrl;
        const values = schema.parse({
          title: value.title,
          description: value.description,
          imageUrl,
          order: value.order
        });
        if (image) {
          updateMutation.mutate({ id: image.id, values });
        } else {
          createMutation.mutate(values);
        }
      } catch (error) {
        toast.error(error instanceof Error ? error.message : t.gallery.uploadFailed);
      }
    }
  });

  const isPending =
    createMutation.isPending || updateMutation.isPending || uploadMutation.isPending;
  const formId = `gallery-form-${image?.id ?? 'new'}`;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className='flex flex-col'>
        <SheetHeader>
          <SheetTitle>{isEdit ? t.gallery.editTitle : t.gallery.add}</SheetTitle>
          <SheetDescription>{t.gallery.sheetDescription}</SheetDescription>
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
                    label={t.gallery.upload}
                    description={t.gallery.uploadHint}
                    maxSize={5 * 1024 * 1024}
                    currentUrl={image?.imageUrl}
                  />
                )}
              />
              <form.AppField
                name='title'
                children={(field) => (
                  <field.TextField label={t.gallery.caption} description={t.gallery.captionHint} />
                )}
              />
              <form.AppField
                name='description'
                children={(field) => (
                  <field.TextareaField
                    label={t.gallery.description}
                    description={t.gallery.descriptionHint}
                    rows={4}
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
            {isEdit ? t.common.saveChanges : t.gallery.add}
          </LoadingButton>
          <Button type='button' variant='outline' onClick={() => onOpenChange(false)}>
            {t.common.cancel}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

export function GalleryFormSheetTrigger() {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const { can } = useAuth();
  const { t } = useDashboardI18n();
  if (!can(PERMISSIONS.associationManage)) return null;

  // Read only while the form is open: the list has loaded by then.
  const images = open ? queryClient.getQueryData(galleryQueries.list().queryKey) : undefined;
  const nextOrder = Math.max(0, ...(images ?? []).map((item) => item.order)) + 1;

  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Icons.add className='mr-2 h-4 w-4' /> {t.gallery.add}
      </Button>
      {/* Mounted on demand, so every new form starts empty. */}
      {open && <GalleryFormSheet nextOrder={nextOrder} open={open} onOpenChange={setOpen} />}
    </>
  );
}
