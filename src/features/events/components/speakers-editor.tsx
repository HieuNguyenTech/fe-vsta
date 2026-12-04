'use client';

import { Icons } from '@/components/icons';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import { LOCALES } from '@/i18n/config';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { interpolate } from '@/i18n/format';
import { withForm } from '@/lib/form';
import { MAX_ITEMS } from '../schemas/event';
import { eventFormDefaults } from './event-form-values';
import { ListItemActions } from './list-item-actions';

const MAX_AVATAR_SIZE = 5 * 1024 * 1024;

/** Speakers are written in by hand. */
export const SpeakersEditor = withForm({
  defaultValues: eventFormDefaults(),
  render: function SpeakersEditorRows({ form }) {
    const { t } = useDashboardI18n();

    return (
      <form.Field name='speakers' mode='array'>
        {(speakers) => (
          <div className='space-y-3'>
            {speakers.state.value.length === 0 && (
              <p className='text-muted-foreground rounded-lg border border-dashed p-6 text-center text-sm'>
                {t.events.speakersEmpty}
              </p>
            )}
            <ol className='space-y-3'>
              {speakers.state.value.map((speaker, index) => {
                const name =
                  speaker.name || interpolate(t.events.speakerItem, { index: index + 1 });
                return (
                  // The inputs are controlled, so a row can be identified by its position.
                  <li key={index} className='overflow-hidden rounded-lg border'>
                    <div className='bg-muted/40 flex items-center gap-2 border-b py-1.5 pr-1.5 pl-3'>
                      <Badge variant='secondary' aria-hidden>
                        {index + 1}
                      </Badge>
                      <span className='min-w-0 flex-1 truncate text-sm font-medium'>{name}</span>
                      <ListItemActions
                        name={name}
                        index={index}
                        count={speakers.state.value.length}
                        onMove={(to) => speakers.moveValue(index, to)}
                        onRemove={() => speakers.removeValue(index)}
                      />
                    </div>
                    <div className='flex flex-col gap-4 p-4 sm:flex-row sm:items-start'>
                      <div className='w-28 shrink-0 self-center sm:self-start'>
                        <form.Subscribe
                          selector={(state) => state.values.speakers[index]?.avatarUrl ?? ''}
                        >
                          {(currentUrl) => (
                            <form.AppField
                              name={`speakers[${index}].avatarFile`}
                              children={(field) => (
                                <field.FileUploadField
                                  label={t.events.speakerAvatar}
                                  maxSize={MAX_AVATAR_SIZE}
                                  compact
                                  currentUrl={currentUrl || undefined}
                                  onRemoveCurrent={() =>
                                    form.setFieldValue(`speakers[${index}].avatarUrl`, '')
                                  }
                                />
                              )}
                            />
                          )}
                        </form.Subscribe>
                      </div>
                      <FieldGroup className='min-w-0 flex-1 gap-4'>
                        <form.AppField
                          name={`speakers[${index}].name`}
                          children={(field) => (
                            <field.TextField
                              label={t.events.speakerName}
                              required
                              maxLength={200}
                            />
                          )}
                        />
                        <div className='grid gap-4 md:grid-cols-2'>
                          {LOCALES.map((locale) => (
                            <form.AppField
                              key={locale}
                              name={`speakers[${index}].organization.${locale}`}
                              children={(field) => (
                                <field.TextField
                                  label={interpolate(t.events.speakerOrganization, {
                                    language: t.form.languages[locale]
                                  })}
                                  maxLength={200}
                                />
                              )}
                            />
                          ))}
                        </div>
                      </FieldGroup>
                    </div>
                  </li>
                );
              })}
            </ol>
            <Button
              type='button'
              variant='outline'
              className='w-full border-dashed'
              disabled={speakers.state.value.length >= MAX_ITEMS}
              onClick={() =>
                speakers.pushValue({
                  name: '',
                  organization: { vi: '', en: '' },
                  avatarUrl: '',
                  avatarFile: []
                })
              }
            >
              <Icons.add className='mr-2 h-4 w-4' /> {t.events.addSpeaker}
            </Button>
          </div>
        )}
      </form.Field>
    );
  }
});
