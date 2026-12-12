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
import { logoMutations, logoQueries } from '../api/queries';
import type { Logo, LogoKind } from '../api/types';
import { getLogoSchema, type LogoFormValues } from '../schemas/logo';

type LogoFormValuesWithFile = LogoFormValues & { imageFile?: File[] };

interface LogoFormSheetProps {
  logo?: Logo;
  kind?: LogoKind;
  /** Suggested position of a new logo: after the last one. */
  nextOrder?: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function LogoFormSheet({
  logo,
  kind = logo?.kind ?? 'carousel',
  nextOrder = 1,
  open,
  onOpenChange
}: LogoFormSheetProps) {
  const isEdit = !!logo;
  const isLink = kind === 'link';
  const queryClient = useQueryClient();
  const { t } = useDashboardI18n();
  const logoSchema = getLogoSchema(t.validation, isLink);
  // The image may come from the upload instead of the URL, so it is checked after upload.
  const logoFormSchema = logoSchema.extend({ imageUrl: z.string().trim() });

  const handlers = {
    onSuccess: () => {
      toast.success(isEdit ? t.logos.updated : t.logos.created);
      onOpenChange(false);
    },
    onError: (error: Error) => toast.error(error.message),
    onSettled: () => queryClient.invalidateQueries({ queryKey: logoQueries.all() })
  };
  const createMutation = useMutation({
    ...logoMutations.create(),
    ...handlers
  });
  const updateMutation = useMutation({
    ...logoMutations.update(),
    ...handlers
  });
  const uploadMutation = useMutation({ ...logoMutations.upload() });

  const form = useAppForm({
    defaultValues: {
      name: logo?.name ?? '',
      imageUrl: logo?.imageUrl ?? '',
      imageFile: undefined,
      linkUrl: logo?.linkUrl ?? '',
      order: logo?.order ?? nextOrder
    } as LogoFormValuesWithFile,
    validators: { onSubmit: logoFormSchema },
    onSubmit: async ({ value }) => {
      if (!value.imageFile?.[0] && !value.imageUrl.trim()) {
        toast.error(t.validation.imageRequired);
        return;
      }
      try {
        const imageUrl = value.imageFile?.[0]
          ? await uploadMutation.mutateAsync(value.imageFile[0])
          : value.imageUrl;
        const parsed = logoSchema.parse({
          name: value.name,
          imageUrl,
          linkUrl: value.linkUrl,
          order: value.order
        });
        const values = { ...parsed, linkUrl: parsed.linkUrl || null, kind };
        if (logo) {
          updateMutation.mutate({ id: logo.id, values });
        } else {
          createMutation.mutate(values);
        }
      } catch (error) {
        toast.error(
          error instanceof z.ZodError
            ? (error.issues[0]?.message ?? t.logos.uploadFailed)
            : error instanceof Error
              ? error.message
              : t.logos.uploadFailed
        );
      }
    }
  });

  const isPending =
    createMutation.isPending || updateMutation.isPending || uploadMutation.isPending;
  const formId = `logo-form-${logo?.id ?? 'new'}`;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className='flex flex-col'>
        <SheetHeader>
          <SheetTitle>{isEdit ? t.logos.editTitle : t.logos.add}</SheetTitle>
          <SheetDescription>{t.logos.sheetDescription}</SheetDescription>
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
                name='name'
                children={(field) => (
                  <field.TextField label={isLink ? t.logos.linkTitle : t.logos.name} required />
                )}
              />
              <form.AppField
                name='imageFile'
                children={(field) => (
                  <field.FileUploadField
                    label={t.logos.upload}
                    description={t.logos.uploadHint}
                    maxSize={5 * 1024 * 1024}
                    currentUrl={logo?.imageUrl}
                  />
                )}
              />
              <form.AppField
                name='linkUrl'
                children={(field) => (
                  <field.TextField
                    label={isLink ? t.logos.linkUrlRequired : t.logos.linkUrl}
                    required={isLink}
                    placeholder='https://'
                    description={isLink ? t.logos.linkCardUrlHint : t.logos.linkUrlHint}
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
            {isEdit ? t.common.saveChanges : t.logos.add}
          </LoadingButton>
          <Button type='button' variant='outline' onClick={() => onOpenChange(false)}>
            {t.common.cancel}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

export function LogoFormSheetTrigger({ kind = 'carousel' }: { kind?: LogoKind }) {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const { can } = useAuth();
  const { t } = useDashboardI18n();
  if (!can(PERMISSIONS.associationManage)) return null;

  // Read only while the form is open: the list has loaded by then.
  const logos = open ? queryClient.getQueryData(logoQueries.list(kind).queryKey) : undefined;
  const nextOrder = Math.max(0, ...(logos ?? []).map((item) => item.order)) + 1;

  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Icons.add className='mr-2 h-4 w-4' /> {t.logos.add}
      </Button>
      {/* Mounted on demand, so every new form starts empty. */}
      {open && (
        <LogoFormSheet kind={kind} nextOrder={nextOrder} open={open} onOpenChange={setOpen} />
      )}
    </>
  );
}
