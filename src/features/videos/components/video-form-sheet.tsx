'use client';

import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { interpolate } from '@/i18n/format';
import { useState } from 'react';
import * as z from 'zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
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
import { videoMutations, videoQueries } from '../api/queries';
import { MAX_VIDEO_SIZE } from '../api/service';
import type { Video } from '../api/types';
import { VideoFileDropzone } from './video-file-dropzone';
import { VIDEO_TYPES } from '../video-types';
import { getVideoSchema, type VideoFormValues } from '../schemas/video';

interface VideoFormSheetProps {
  video?: Video;
  /** Suggested position of a new video: after the last one. */
  nextOrder?: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function VideoFormSheet({ video, nextOrder = 1, open, onOpenChange }: VideoFormSheetProps) {
  const isEdit = !!video;
  const [progress, setProgress] = useState(0);
  const [source, setSource] = useState<'link' | 'file'>('link');
  const queryClient = useQueryClient();
  const { t } = useDashboardI18n();
  const schema = getVideoSchema(t.validation);
  // The video may come from the chosen file instead of the link, so the link is checked after upload.
  const formSchema = schema.extend({ videoUrl: z.string().trim() });

  const handlers = {
    onSuccess: () => {
      toast.success(isEdit ? t.videos.updated : t.videos.created);
      onOpenChange(false);
    },
    onError: (error: Error) => toast.error(error.message),
    onSettled: () => queryClient.invalidateQueries({ queryKey: videoQueries.all() })
  };
  const createMutation = useMutation({ ...videoMutations.create(), ...handlers });
  const updateMutation = useMutation({ ...videoMutations.update(), ...handlers });
  const uploadMutation = useMutation({ ...videoMutations.upload() });

  const form = useAppForm({
    defaultValues: {
      title: video?.title ?? '',
      type: video?.type ?? 'report',
      duration: video?.duration ?? '',
      description: video?.description ?? '',
      videoUrl: video?.videoUrl ?? '',
      order: video?.order ?? nextOrder
    } as VideoFormValues & { videoFile?: File },
    validators: { onSubmit: formSchema },
    onSubmit: async ({ value }) => {
      try {
        const videoUrl =
          source === 'file' && value.videoFile
            ? await uploadMutation.mutateAsync({ file: value.videoFile, onProgress: setProgress })
            : value.videoUrl;
        const values = schema.parse({ ...value, videoUrl });
        if (video) updateMutation.mutate({ id: video.id, values });
        else createMutation.mutate(values);
      } catch (error) {
        toast.error(
          error instanceof z.ZodError
            ? error.issues[0].message
            : error instanceof Error
              ? error.message
              : t.videos.uploadFailed
        );
      }
    }
  });

  const isPending =
    createMutation.isPending || updateMutation.isPending || uploadMutation.isPending;
  const formId = `video-form-${video?.id ?? 'new'}`;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className='flex flex-col'>
        <SheetHeader>
          <SheetTitle>{isEdit ? t.videos.editTitle : t.videos.add}</SheetTitle>
          <SheetDescription>{t.videos.sheetDescription}</SheetDescription>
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
              <Tabs value={source} onValueChange={(value) => setSource(value as 'link' | 'file')}>
                <TabsList className='w-full'>
                  <TabsTrigger value='link'>{t.videos.sourceLink}</TabsTrigger>
                  <TabsTrigger value='file'>{t.videos.sourceFile}</TabsTrigger>
                </TabsList>
                <TabsContent value='link' className='pt-3'>
                  <form.AppField
                    name='videoUrl'
                    children={(field) => (
                      <field.TextField
                        label={t.videos.videoUrl}
                        placeholder='https://www.youtube.com/watch?v=...'
                        description={t.videos.videoUrlHint}
                      />
                    )}
                  />
                </TabsContent>
                <TabsContent value='file' className='pt-3'>
                  <form.Field
                    name='videoFile'
                    children={(field) => (
                      <VideoFileDropzone
                        file={field.state.value}
                        onChange={field.handleChange}
                        maxSize={MAX_VIDEO_SIZE}
                        prompt={t.videos.dropPrompt}
                        hint={t.videos.uploadHint}
                        tooLarge={t.videos.fileTooLarge}
                        notVideo={t.videos.notVideo}
                        removeLabel={t.videos.removeFile}
                      />
                    )}
                  />
                </TabsContent>
              </Tabs>
              <form.AppField
                name='title'
                children={(field) => <field.TextField label={t.videos.name} required />}
              />
              <form.AppField
                name='type'
                children={(field) => (
                  <field.SelectField
                    label={t.videos.type}
                    required
                    options={VIDEO_TYPES.map((value) => ({ value, label: t.videos.types[value] }))}
                  />
                )}
              />
              <form.AppField
                name='duration'
                children={(field) => (
                  <field.TextField
                    label={t.videos.duration}
                    placeholder='12:40'
                    description={t.videos.durationHint}
                  />
                )}
              />
              <form.AppField
                name='description'
                children={(field) => (
                  <field.TextareaField
                    label={t.videos.description}
                    description={t.videos.descriptionHint}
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

        {uploadMutation.isPending && (
          <div className='space-y-1 px-4' role='status'>
            <div className='bg-muted h-2 overflow-hidden rounded-full'>
              <div
                className='bg-primary h-full transition-[width]'
                style={{ width: `${Math.round(progress * 100)}%` }}
              />
            </div>
            <p className='text-muted-foreground text-xs'>
              {interpolate(t.videos.uploading, { percent: Math.round(progress * 100) })}
            </p>
          </div>
        )}

        <SheetFooter>
          <LoadingButton loading={isPending} type='submit' form={formId}>
            {isEdit ? t.common.saveChanges : t.videos.add}
          </LoadingButton>
          <Button type='button' variant='outline' onClick={() => onOpenChange(false)}>
            {t.common.cancel}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

export function VideoFormSheetTrigger() {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const { can } = useAuth();
  const { t } = useDashboardI18n();
  if (!can(PERMISSIONS.associationManage)) return null;

  // Read only while the form is open: the list has loaded by then.
  const videos = open ? queryClient.getQueryData(videoQueries.list().queryKey) : undefined;
  const nextOrder = Math.max(0, ...(videos ?? []).map((item) => item.order)) + 1;

  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Icons.add className='mr-2 h-4 w-4' /> {t.videos.add}
      </Button>
      {/* Mounted on demand, so every new form starts empty. */}
      {open && <VideoFormSheet nextOrder={nextOrder} open={open} onOpenChange={setOpen} />}
    </>
  );
}
