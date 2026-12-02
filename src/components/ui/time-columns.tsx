'use client';

import * as React from 'react';
import { Button } from '@/components/ui/button';
import { useDashboardI18n } from '@/i18n/dashboard/provider';

/** Used when the minute is picked before the hour, or a day before any time. */
export const DEFAULT_TIME = '08:00';

const range = (length: number) =>
  Array.from({ length }, (_, index) => String(index).padStart(2, '0'));
const HOURS = range(24);
const MINUTES = range(60);

/** Hours and minutes to pick from. */
export function TimeColumns({
  value,
  onValueChange
}: {
  /** `HH:mm`, or empty. */
  value: string;
  onValueChange: (value: string) => void;
}) {
  const { t } = useDashboardI18n();
  const labels = t.form.datePicker;
  const hour = value.slice(0, 2);
  const minute = value.slice(3, 5);

  return (
    <div className='flex justify-center'>
      <TimeColumn
        label={labels.hour}
        options={HOURS}
        selected={hour}
        onSelect={(next) => onValueChange(`${next}:${minute || '00'}`)}
      />
      <TimeColumn
        label={labels.minute}
        options={MINUTES}
        selected={minute}
        onSelect={(next) => onValueChange(`${hour || DEFAULT_TIME.slice(0, 2)}:${next}`)}
      />
    </div>
  );
}

/** A scrollable list of hours or minutes, opened at the selected one. */
function TimeColumn({
  label,
  options,
  selected,
  onSelect
}: {
  label: string;
  options: string[];
  selected: string;
  onSelect: (option: string) => void;
}) {
  const listRef = React.useRef<HTMLDivElement>(null);

  // On opening only: scrolling after a click would move the list under the pointer.
  React.useEffect(() => {
    const list = listRef.current;
    const item = list?.querySelector<HTMLElement>('[aria-pressed=true]');
    if (list && item) list.scrollTop = item.offsetTop - list.clientHeight / 2;
  }, []);

  return (
    <div className='flex w-16 flex-col'>
      <span className='text-muted-foreground py-2 text-center text-xs font-medium'>{label}</span>
      <div
        ref={listRef}
        role='group'
        aria-label={label}
        className='no-scrollbar relative flex h-56 flex-col gap-1 overflow-y-auto px-2 pb-2'
      >
        {options.map((option) => (
          <Button
            key={option}
            type='button'
            size='sm'
            variant={option === selected ? 'default' : 'ghost'}
            aria-pressed={option === selected}
            className='shrink-0 tabular-nums'
            onClick={() => onSelect(option)}
          >
            {option}
          </Button>
        ))}
      </div>
    </div>
  );
}
