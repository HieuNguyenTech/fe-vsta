'use client';

import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import { LOCALES } from '@/i18n/config';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { interpolate } from '@/i18n/format';
import { withForm } from '@/lib/form';
import { MAX_ITEMS } from '../schemas/event';
import { eventFormDefaults } from './event-form-values';
import { ListItemActions } from './list-item-actions';

/** The programme of an event: one row per time slot. */
export const AgendaEditor = withForm({
  defaultValues: eventFormDefaults(),
  render: function AgendaEditorRows({ form }) {
    const { t } = useDashboardI18n();

    return (
      <form.Field name='agenda' mode='array'>
        {(agenda) => (
          <div className='space-y-3'>
            {agenda.state.value.length === 0 && (
              <p className='text-muted-foreground text-sm'>{t.events.agendaEmpty}</p>
            )}
            <ol className='space-y-3'>
              {agenda.state.value.map((_, index) => {
                const name = interpolate(t.events.agendaItem, { index: index + 1 });
                return (
                  // The inputs are controlled, so a row can be identified by its position.
                  <li key={index} className='rounded-lg border p-3'>
                    <div className='mb-2 flex items-center justify-between gap-2'>
                      <span className='text-sm font-medium'>{name}</span>
                      <ListItemActions
                        name={name}
                        index={index}
                        count={agenda.state.value.length}
                        onMove={(to) => agenda.moveValue(index, to)}
                        onRemove={() => agenda.removeValue(index)}
                      />
                    </div>
                    <FieldGroup className='grid gap-3 md:grid-cols-[130px_1fr_1fr]'>
                      <form.AppField
                        name={`agenda[${index}].time`}
                        children={(field) => (
                          <field.TextField label={t.events.agendaTime} type='time' required />
                        )}
                      />
                      {LOCALES.map((locale) => (
                        <form.AppField
                          key={locale}
                          name={`agenda[${index}].title.${locale}`}
                          children={(field) => (
                            <field.TextField
                              label={interpolate(t.events.agendaTitle, {
                                language: t.form.languages[locale]
                              })}
                              required
                              maxLength={200}
                            />
                          )}
                        />
                      ))}
                    </FieldGroup>
                  </li>
                );
              })}
            </ol>
            <Button
              type='button'
              variant='outline'
              disabled={agenda.state.value.length >= MAX_ITEMS}
              onClick={() => agenda.pushValue({ time: '', title: { vi: '', en: '' } })}
            >
              <Icons.add className='mr-2 h-4 w-4' /> {t.events.addAgenda}
            </Button>
          </div>
        )}
      </form.Field>
    );
  }
});
