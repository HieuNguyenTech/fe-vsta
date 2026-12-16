'use client';

import { useId, useState } from 'react';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList
} from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { interpolate } from '@/i18n/format';

export interface MultiSearchOption {
  value: string;
  label: string;
}

interface MultiSearchPickerProps {
  options: MultiSearchOption[];
  value: string[];
  onChange: (value: string[]) => void;
  placeholder: string;
  searchPlaceholder?: string;
  emptyMessage?: string;
  loading?: boolean;
}

/** Search-and-pick several items; the picked ones are listed below and can be removed. */
export function MultiSearchPicker({
  options,
  value,
  onChange,
  placeholder,
  searchPlaceholder,
  emptyMessage,
  loading
}: MultiSearchPickerProps) {
  const { t } = useDashboardI18n();
  const [open, setOpen] = useState(false);
  const listId = useId();
  const labels = new Map(options.map((option) => [option.value, option.label]));
  const available = options.filter((option) => !value.includes(option.value));

  return (
    <div className='space-y-3'>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          render={
            <Button
              type='button'
              variant='outline'
              role='combobox'
              aria-expanded={open}
              aria-controls={listId}
              className='text-muted-foreground w-full justify-between font-normal'
            />
          }
        >
          {placeholder}
          <Icons.search className='size-4 opacity-50' />
        </PopoverTrigger>
        <PopoverContent className='w-(--anchor-width) p-0'>
          <Command>
            <CommandInput placeholder={searchPlaceholder ?? t.form.search} />
            <CommandList id={listId}>
              <CommandEmpty>
                {loading ? t.common.loading : (emptyMessage ?? t.form.noResults)}
              </CommandEmpty>
              <CommandGroup>
                {available.map((option) => (
                  <CommandItem
                    key={option.value}
                    value={option.value}
                    keywords={[option.label]}
                    onSelect={() => onChange([...value, option.value])}
                  >
                    <span className='line-clamp-2'>{option.label}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      {value.length > 0 && (
        <ol className='space-y-2'>
          {value.map((id) => {
            const label = labels.get(id) ?? id;
            return (
              <li key={id} className='flex items-center gap-2 rounded-md border p-2 text-sm'>
                <span className='line-clamp-2 flex-1'>{label}</span>
                <Button
                  type='button'
                  variant='ghost'
                  size='icon'
                  aria-label={interpolate(t.form.removeItem, { name: label })}
                  onClick={() => onChange(value.filter((item) => item !== id))}
                >
                  <Icons.close className='size-4' />
                </Button>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
