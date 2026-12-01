'use client';

import { useId, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Icons } from '@/components/icons';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList
} from '@/components/ui/command';
import { FieldGroup } from '@/components/ui/field';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useDebounce } from '@/hooks/use-debounce';
import { LOCALES } from '@/i18n/config';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { interpolate } from '@/i18n/format';
import { withForm } from '@/lib/form';
import { eventQueries } from '../api/queries';
import type { SpeakerOption } from '../api/types';
import { MAX_ITEMS } from '../schemas/event';
import { eventFormDefaults } from './event-form-values';
import { ListItemActions } from './list-item-actions';

/** Speakers are picked among the approved members; what they show can then be adjusted. */
export const SpeakersEditor = withForm({
  defaultValues: eventFormDefaults(),
  render: function SpeakersEditorRows({ form }) {
    const { t } = useDashboardI18n();

    return (
      <form.Field name='speakers' mode='array'>
        {(speakers) => (
          <div className='space-y-3'>
            {speakers.state.value.length === 0 && (
              <p className='text-muted-foreground text-sm'>{t.events.speakersEmpty}</p>
            )}
            <ol className='space-y-3'>
              {speakers.state.value.map((speaker, index) => {
                const name =
                  speaker.name || interpolate(t.events.speakerItem, { index: index + 1 });
                return (
                  // The inputs are controlled, so a row can be identified by its position.
                  <li key={index} className='rounded-lg border p-3'>
                    <div className='mb-2 flex items-center justify-between gap-2'>
                      <span className='min-w-0 truncate text-sm font-medium'>{name}</span>
                      <ListItemActions
                        name={name}
                        index={index}
                        count={speakers.state.value.length}
                        onMove={(to) => speakers.moveValue(index, to)}
                        onRemove={() => speakers.removeValue(index)}
                      />
                    </div>
                    <FieldGroup className='grid gap-3 md:grid-cols-3'>
                      <form.AppField
                        name={`speakers[${index}].name`}
                        children={(field) => (
                          <field.TextField label={t.events.speakerName} required maxLength={200} />
                        )}
                      />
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
                    </FieldGroup>
                  </li>
                );
              })}
            </ol>
            <MemberPicker
              disabled={speakers.state.value.length >= MAX_ITEMS}
              selected={speakers.state.value.map((speaker) => speaker.memberId)}
              onPick={({ memberId, name, organization }) =>
                speakers.pushValue({ memberId, name, organization })
              }
            />
          </div>
        )}
      </form.Field>
    );
  }
});

function MemberPicker({
  selected,
  disabled,
  onPick
}: {
  /** Members already on the list, marked but still available: a business may send two people. */
  selected: string[];
  disabled: boolean;
  onPick: (option: SpeakerOption) => void;
}) {
  const { t } = useDashboardI18n();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const listId = useId();
  const debounced = useDebounce(search.trim(), 300);
  const options = useQuery({ ...eventQueries.speakerOptions(debounced), enabled: open });

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setSearch('');
      }}
    >
      <PopoverTrigger
        render={
          <Button
            type='button'
            variant='outline'
            role='combobox'
            aria-expanded={open}
            aria-controls={listId}
            disabled={disabled}
          />
        }
      >
        <Icons.add className='mr-2 h-4 w-4' /> {t.events.addSpeaker}
      </PopoverTrigger>
      <PopoverContent className='w-96 max-w-[calc(100vw-2rem)] p-0' align='start'>
        {/* The backend searches, so the list is not filtered again here. */}
        <Command shouldFilter={false}>
          <CommandInput
            placeholder={t.events.searchSpeakers}
            value={search}
            onValueChange={setSearch}
          />
          <CommandList id={listId}>
            <CommandEmpty>
              {options.isPending
                ? t.common.loading
                : (options.error?.message ?? t.events.noSpeakers)}
            </CommandEmpty>
            <CommandGroup>
              {(options.data ?? []).map((option) => (
                <CommandItem
                  key={option.memberId}
                  value={option.memberId}
                  onSelect={() => {
                    onPick(option);
                    setOpen(false);
                    setSearch('');
                  }}
                >
                  <span className='flex min-w-0 flex-1 flex-col'>
                    <span className='truncate'>{option.name}</span>
                    <span className='text-muted-foreground truncate text-xs'>
                      {option.organization.vi || t.members.types[option.applicantType]}
                    </span>
                  </span>
                  {selected.includes(option.memberId) && (
                    <Badge variant='secondary'>{t.events.speakerAdded}</Badge>
                  )}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
