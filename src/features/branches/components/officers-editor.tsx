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
import { memberQueries } from '@/features/members/api/queries';
import type { Member } from '@/features/members/api/types';
import { useDebounce } from '@/hooks/use-debounce';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { interpolate } from '@/i18n/format';
import { withForm } from '@/lib/form';
import { branchFormDefaults, type OfficerValues } from './branch-form-values';

/** How a member fills an office: an organisation is stood for by its representative. */
const officerOf = (member: Member): OfficerValues => ({
  memberId: member.id,
  name: (member.applicantType === 'organization' && member.representative) || member.name,
  phone: member.phone,
  email: member.email
});

/**
 * The holders of one office. Each is picked among the members or typed in; the details can be
 * adjusted either way.
 */
export const OfficersEditor = withForm({
  defaultValues: branchFormDefaults(),
  props: {
    name: 'deputies' as 'leader' | 'deputies',
    title: '',
    max: 1
  },
  render: function OfficerRows({ form, name, title, max }) {
    const { t } = useDashboardI18n();
    const titleId = useId();

    return (
      <form.Field name={name} mode='array'>
        {(officers) => {
          const isFull = officers.state.value.length >= max;

          return (
            <section aria-labelledby={titleId} className='flex flex-col gap-3'>
              <h3 id={titleId} className='text-sm font-medium'>
                {title}
              </h3>
              {officers.state.value.length === 0 && (
                <p className='text-muted-foreground text-sm'>{t.branches.officerEmpty}</p>
              )}
              <ol className='flex flex-col gap-3 empty:hidden'>
                {officers.state.value.map((officer, index) => {
                  const label = officer.name || `${title} ${index + 1}`;

                  return (
                    // The inputs are controlled, so a row can be identified by its position.
                    <li key={index} className='rounded-lg border p-3'>
                      <div className='mb-2 flex items-center justify-between gap-2'>
                        <Badge variant={officer.memberId ? 'secondary' : 'outline'}>
                          {officer.memberId ? t.branches.fromMembers : t.branches.typedIn}
                        </Badge>
                        <Button
                          type='button'
                          variant='ghost'
                          size='icon'
                          aria-label={interpolate(t.branches.removeOfficer, { name: label })}
                          onClick={() => officers.removeValue(index)}
                        >
                          <Icons.close aria-hidden className='size-4' />
                        </Button>
                      </div>
                      <FieldGroup className='grid items-start gap-3 sm:grid-cols-3'>
                        <form.AppField
                          name={`${name}[${index}].name`}
                          children={(field) => (
                            <field.TextField label={t.branches.fullName} required maxLength={150} />
                          )}
                        />
                        <form.AppField
                          name={`${name}[${index}].phone`}
                          children={(field) => (
                            <field.TextField label={t.members.phone} type='tel' maxLength={30} />
                          )}
                        />
                        <form.AppField
                          name={`${name}[${index}].email`}
                          children={(field) => (
                            <field.TextField label={t.members.email} type='email' maxLength={254} />
                          )}
                        />
                      </FieldGroup>
                    </li>
                  );
                })}
              </ol>
              {!isFull && (
                <div className='flex flex-wrap gap-2'>
                  {/* A member holds one office of a branch at most: those taken by either list. */}
                  <form.Subscribe
                    selector={(state) =>
                      [...state.values.leader, ...state.values.deputies].map(
                        (item) => item.memberId
                      )
                    }
                  >
                    {(taken) => (
                      <MemberPicker
                        taken={taken}
                        onPick={(member) => officers.pushValue(officerOf(member))}
                      />
                    )}
                  </form.Subscribe>
                  <Button
                    type='button'
                    variant='ghost'
                    size='sm'
                    onClick={() =>
                      officers.pushValue({ memberId: '', name: '', phone: '', email: '' })
                    }
                  >
                    <Icons.edit aria-hidden className='size-4' />
                    {t.branches.typeIn}
                  </Button>
                </div>
              )}
            </section>
          );
        }}
      </form.Field>
    );
  }
});

function MemberPicker({
  taken,
  onPick
}: {
  /** Members who already hold an office of this branch. */
  taken: string[];
  onPick: (member: Member) => void;
}) {
  const { t } = useDashboardI18n();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const listId = useId();
  const debounced = useDebounce(search.trim(), 300);
  const members = useQuery({
    ...memberQueries.list({
      page: 1,
      limit: 20,
      status: ['approved'],
      search: debounced.slice(0, 100) || undefined
    }),
    enabled: open
  });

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
            size='sm'
            role='combobox'
            aria-expanded={open}
            aria-controls={listId}
          />
        }
      >
        <Icons.search aria-hidden className='size-4' /> {t.branches.pickMember}
      </PopoverTrigger>
      <PopoverContent className='w-96 max-w-[calc(100vw-2rem)] p-0' align='start'>
        {/* The backend searches, so the list is not filtered again here. */}
        <Command shouldFilter={false}>
          <CommandInput
            placeholder={t.branches.searchMembers}
            value={search}
            onValueChange={setSearch}
          />
          <CommandList id={listId}>
            <CommandEmpty>
              {members.isPending ? t.common.loading : (members.error?.message ?? t.table.noResults)}
            </CommandEmpty>
            <CommandGroup>
              {(members.data?.data ?? []).map((member) => {
                const isTaken = taken.includes(member.id);
                const officer = officerOf(member);

                return (
                  <CommandItem
                    key={member.id}
                    value={member.id}
                    disabled={isTaken}
                    onSelect={() => {
                      onPick(member);
                      setOpen(false);
                      setSearch('');
                    }}
                  >
                    <span className='flex min-w-0 flex-1 flex-col'>
                      <span className='truncate'>{officer.name}</span>
                      <span className='text-muted-foreground truncate text-xs'>
                        {officer.name === member.name
                          ? t.members.types[member.applicantType]
                          : member.name}
                      </span>
                    </span>
                    {isTaken && <Badge variant='secondary'>{t.branches.appointed}</Badge>}
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
