'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { approvalMutations } from '@/features/approvals/api/queries';
import { toast } from 'sonner';
import * as z from 'zod';
import { countLocaleErrors, LocaleTabsList } from '@/components/forms/locale-tabs-list';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { FieldGroup } from '@/components/ui/field';
import { LoadingButton } from '@/components/ui/loading-button';
import { Tabs } from '@/components/ui/tabs';
import { slugify } from '@/features/blog/utils/slugify';
import { PROVINCES } from '@/features/landing/constants/provinces';
import { LOCALES, type Locale } from '@/i18n/config';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { interpolate } from '@/i18n/format';
import { useAppForm } from '@/lib/form';
import { myContentMutations } from '@/features/my-content/api';
import { omitOfficeFields } from '@/features/my-content/kinds';
import { eventMutations, eventQueries } from '../api/queries';
import type { EventDetail, EventPayload } from '../api/types';
import { getEventSchema } from '../schemas/event';
import { fromVietnamInput } from '../utils/format';
import { AgendaEditor } from './agenda-editor';
import { eventFormDefaults } from './event-form-values';
import { SpeakersEditor } from './speakers-editor';

const LIST_URL = '/dashboard/events';
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

/** `portal`: a member writes the event; the office keeps the status. */
export function EventForm({ event, portal = false }: { event?: EventDetail; portal?: boolean }) {
  const listUrl = portal ? '/portal/events' : LIST_URL;
  const router = useRouter();
  const queryClient = useQueryClient();
  const [lang, setLang] = useState<Locale>(LOCALES[0]);
  const formRef = useRef<HTMLFormElement>(null);
  const { t } = useDashboardI18n();
  const eventSchema = getEventSchema(t.validation);
  // Optional: the form values have no key for an image until a file is chosen.
  const formSchema = eventSchema.safeExtend({
    coverFile: z.custom<File[] | undefined>().optional()
  });

  // Set by the button pressed: "save and send" also asks the office to review the new event.
  const sendAfterSave = useRef(false);
  const send = useMutation({
    ...approvalMutations.submit(),
    // The lists show the new status of the content too.
    onSettled: () => queryClient.invalidateQueries()
  });
  const handlers = {
    onSuccess: () => {
      // Sending reports for itself, once the request is made.
      if (sendAfterSave.current) return;
      toast.success(event ? t.events.updated : t.events.created);
      router.push(listUrl);
    },
    onError: (error: Error) => toast.error(error.message),
    onSettled: () => queryClient.invalidateQueries({ queryKey: eventQueries.all() })
  };
  const ownMutation = useMutation({ ...myContentMutations.save('event'), ...handlers });
  const createMutation = useMutation({ ...eventMutations.create(), ...handlers });
  const updateMutation = useMutation({ ...eventMutations.update(), ...handlers });
  const uploadMutation = useMutation({
    ...eventMutations.uploadImage(),
    onError: (error) => toast.error(error.message)
  });

  // A city written before it was picked from the list stays selectable.
  const cityOptions = [...new Set([event?.city.vi, event?.city.en, ...PROVINCES])]
    .filter((city): city is string => Boolean(city))
    .map((city) => ({ value: city, label: city }));

  const form = useAppForm({
    defaultValues: eventFormDefaults(event),
    validators: { onSubmit: formSchema },
    // An error in the hidden language would go unnoticed: show the language that has one.
    onSubmitInvalid: ({ formApi }) => {
      const invalid = LOCALES.filter(
        (locale) => countLocaleErrors(formApi.state.fieldMeta, locale) > 0
      );
      if (invalid.length > 0) {
        setLang((current) => (invalid.includes(current) ? current : invalid[0]));
      }
      toast.error(t.events.checkFields);
      // Once the right language is on screen, bring the first error into view.
      requestAnimationFrame(() => {
        const fields = formRef.current?.querySelectorAll<HTMLElement>('[data-invalid=true]');
        const field = Array.from(fields ?? []).find((item) => item.offsetParent !== null);
        field?.scrollIntoView({ block: 'center' });
        field
          ?.querySelector<HTMLElement>('input:not([type=hidden]), textarea, button')
          ?.focus({ preventScroll: true });
      });
    },
    onSubmit: async ({ value, formApi }) => {
      let { coverImageUrl } = value;
      const file = value.coverFile?.[0];
      if (file) {
        try {
          coverImageUrl = await uploadMutation.mutateAsync(file);
        } catch {
          return; // Already reported by the mutation.
        }
        // Kept, so saving again after an error does not upload the file twice.
        formApi.setFieldValue('coverImageUrl', coverImageUrl);
        formApi.setFieldValue('coverFile', undefined);
      }
      const speakers = [...value.speakers];
      for (const [index, speaker] of speakers.entries()) {
        const picture = speaker.avatarFile?.[0];
        if (!picture) continue;
        try {
          const avatarUrl = await uploadMutation.mutateAsync(picture);
          speakers[index] = { ...speaker, avatarUrl, avatarFile: [] };
          formApi.setFieldValue(`speakers[${index}]`, speakers[index]);
        } catch {
          return;
        }
      }
      // Parsing applies the trimming that the validator only checks, and drops the file.
      const parsed = eventSchema.parse({ ...value, coverImageUrl, speakers });
      const values: EventPayload = {
        ...parsed,
        speakers: parsed.speakers.map(({ avatarFile: _, ...speaker }) => speaker),
        startAt: fromVietnamInput(parsed.startAt),
        endAt: fromVietnamInput(parsed.endAt),
        // `null` removes the limit.
        capacity: parsed.capacity ?? null
      };
      try {
        // Awaited, so the save button stays busy until the request ends.
        if (portal) {
          const payload = omitOfficeFields('event', values);
          const id = await ownMutation.mutateAsync({ payload, id: event?.id });
          if (sendAfterSave.current) {
            try {
              await send.mutateAsync({ type: 'event', targetId: id });
              toast.success(t.approvals.sent);
            } catch (error) {
              // Saved as a draft: it can still be sent from the list.
              toast.error(error instanceof Error ? error.message : String(error));
            }
            router.push(listUrl);
          }
        } else if (event) await updateMutation.mutateAsync({ id: event.id, values });
        else await createMutation.mutateAsync(values);
      } catch {
        // Already reported by the mutation.
      }
    }
  });

  return (
    // The key handler only stops implicit submission; it adds no interaction.
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <form
      ref={formRef}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        form.handleSubmit();
      }}
      // Enter in a text input must not save a half written event.
      onKeyDown={(e) => {
        if (e.key === 'Enter' && e.target instanceof HTMLInputElement) e.preventDefault();
      }}
    >
      <div className='bg-background sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 py-2'>
        <Tabs value={lang} onValueChange={(value) => setLang(value as Locale)}>
          <form.Subscribe selector={(state) => state.fieldMeta}>
            {(fieldMeta) => <LocaleTabsList fieldMeta={fieldMeta} />}
          </form.Subscribe>
        </Tabs>
        <div className='flex gap-2'>
          <Button type='button' variant='outline' onClick={() => router.push(listUrl)}>
            {t.common.cancel}
          </Button>
          <form.Subscribe selector={(state) => state.isSubmitting}>
            {(isSubmitting) => (
              <>
                <LoadingButton
                  type='submit'
                  loading={isSubmitting}
                  variant={portal && !event ? 'outline' : 'default'}
                  onClick={() => (sendAfterSave.current = false)}
                >
                  {event ? t.common.saveChanges : t.events.createSubmit}
                </LoadingButton>
                {/* Members only, for a new event: one being edited may already be under review. */}
                {portal && !event && (
                  <LoadingButton
                    type='submit'
                    loading={isSubmitting}
                    onClick={() => (sendAfterSave.current = true)}
                  >
                    {t.approvals.saveAndSend}
                  </LoadingButton>
                )}
              </>
            )}
          </form.Subscribe>
        </div>
      </div>

      <div className='mt-4 grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]'>
        <div className='space-y-4'>
          <Card>
            <CardHeader>
              <CardTitle>{t.events.general}</CardTitle>
            </CardHeader>
            <CardContent>
              <FieldGroup>
                <form.Subscribe selector={(state) => state.values.coverImageUrl}>
                  {(currentUrl) => (
                    <form.AppField
                      name='coverFile'
                      children={(field) => (
                        <field.FileUploadField
                          label={t.events.cover}
                          description={t.events.imageHint}
                          maxSize={MAX_IMAGE_SIZE}
                          currentUrl={currentUrl}
                          onRemoveCurrent={() => form.setFieldValue('coverImageUrl', '')}
                        />
                      )}
                    />
                  )}
                </form.Subscribe>
                {!portal && (
                  <form.AppField
                    name='status'
                    children={(field) => (
                      <field.ComboboxField
                        label={t.common.status}
                        description={t.events.statusHint}
                        searchPlaceholder={t.events.searchStatus}
                        options={Object.entries(t.events.status).map(([value, label]) => ({
                          value,
                          label
                        }))}
                      />
                    )}
                  />
                )}
                <form.AppField
                  name='startAt'
                  children={(field) => (
                    <field.DateInputField label={t.events.startAt} withTime required />
                  )}
                />
                <form.AppField
                  name='endAt'
                  children={(field) => (
                    <field.DateInputField
                      label={t.events.endAt}
                      withTime
                      required
                      description={t.events.timeHint}
                    />
                  )}
                />
              </FieldGroup>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t.events.registration}</CardTitle>
            </CardHeader>
            <CardContent>
              <FieldGroup>
                <form.AppField
                  name='registrationEnabled'
                  children={(field) => (
                    <field.SwitchField
                      label={t.events.registrationEnabled}
                      description={t.events.registrationEnabledHint}
                    />
                  )}
                />
                <form.AppField
                  name='registrationDeadline'
                  children={(field) => (
                    <field.DateInputField
                      label={t.events.deadline}
                      description={t.events.deadlineHint}
                    />
                  )}
                />
                <form.AppField
                  name='capacity'
                  children={(field) => (
                    <field.TextField
                      label={t.events.capacity}
                      type='number'
                      min={1}
                      description={t.events.capacityHint}
                    />
                  )}
                />
                {LOCALES.map((locale) => (
                  // Kept mounted, so the hidden language is still validated.
                  <div key={locale} className={locale === lang ? undefined : 'hidden'}>
                    <form.AppField
                      name={`registrationNote.${locale}`}
                      children={(field) => (
                        <field.TextareaField
                          label={`${t.events.registrationNote} (${t.form.languages[locale]})`}
                          rows={2}
                          showCount
                          maxLength={500}
                          placeholder={t.events.registrationNotePlaceholder}
                        />
                      )}
                    />
                  </div>
                ))}
              </FieldGroup>
            </CardContent>
          </Card>
        </div>

        <div className='min-w-0 space-y-4'>
          <Card>
            <CardHeader>
              <CardTitle>
                {interpolate(t.events.contentIn, { language: t.form.languages[lang] })}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {LOCALES.map((locale) => (
                <div key={locale} className={locale === lang ? undefined : 'hidden'}>
                  <FieldGroup>
                    <form.AppField
                      name={`title.${locale}`}
                      listeners={{
                        // Fills an empty slug only, so a published URL never changes by itself.
                        onBlur: ({ value }) => {
                          if (!form.getFieldValue(`slug.${locale}`)) {
                            form.setFieldValue(`slug.${locale}`, slugify(value));
                          }
                        }
                      }}
                      children={(field) => (
                        <field.TextField
                          label={t.events.eventTitle}
                          required
                          showCount
                          maxLength={200}
                          placeholder={t.events.eventTitlePlaceholder}
                        />
                      )}
                    />
                    <form.AppField
                      name={`slug.${locale}`}
                      children={(field) => (
                        <field.TextField
                          label={t.common.slugLabel}
                          required
                          maxLength={100}
                          description={t.events.slugHint}
                        />
                      )}
                    />
                    <form.AppField
                      name={`description.${locale}`}
                      children={(field) => (
                        <field.TextareaField
                          label={t.events.summary}
                          rows={3}
                          showCount
                          maxLength={500}
                        />
                      )}
                    />
                    <div className='grid gap-4 md:grid-cols-2'>
                      <form.AppField
                        name={`venue.${locale}`}
                        children={(field) => (
                          <field.TextField
                            label={t.events.venue}
                            maxLength={200}
                            placeholder={t.events.venuePlaceholder}
                          />
                        )}
                      />
                      <form.AppField
                        name={`city.${locale}`}
                        listeners={{
                          // A proper name: the same in every language.
                          onChange: ({ value }) => {
                            for (const other of LOCALES) {
                              if (form.getFieldValue(`city.${other}`) !== value) {
                                form.setFieldValue(`city.${other}`, value);
                              }
                            }
                          }
                        }}
                        children={(field) => (
                          <field.ComboboxField label={t.events.city} options={cityOptions} />
                        )}
                      />
                      <form.AppField
                        name={`organizer.${locale}`}
                        children={(field) => (
                          <field.TextField label={t.events.organizer} maxLength={200} />
                        )}
                      />
                      <form.AppField
                        name={`fee.${locale}`}
                        children={(field) => (
                          <field.TextField
                            label={t.events.fee}
                            maxLength={200}
                            placeholder={t.events.feePlaceholder}
                          />
                        )}
                      />
                    </div>
                    <form.AppField
                      name={`content.${locale}`}
                      children={(field) => <field.RichTextField label={t.events.intro} />}
                    />
                  </FieldGroup>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t.events.agenda}</CardTitle>
            </CardHeader>
            <CardContent>
              <AgendaEditor form={form} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t.events.speakers}</CardTitle>
              <p className='text-muted-foreground text-sm'>{t.events.speakersHint}</p>
            </CardHeader>
            <CardContent>
              <SpeakersEditor form={form} />
            </CardContent>
          </Card>
        </div>
      </div>
    </form>
  );
}
