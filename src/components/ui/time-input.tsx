'use client';

import * as React from 'react';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput
} from '@/components/ui/input-group';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { TimeColumns } from '@/components/ui/time-columns';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { TIME_VALUE_PATTERN, maskTimeText, textToTime } from '@/lib/date-input';

type TimeInputProps = Omit<
  React.ComponentProps<'input'>,
  'value' | 'onChange' | 'type' | 'defaultValue'
> & {
  /** `HH:mm`; while typing, the unfinished text. */
  value: string;
  onValueChange: (value: string) => void;
};

/** 24-hour time input: type the digits, or pick the hour and the minute. */
export function TimeInput({
  value,
  onValueChange,
  disabled,
  placeholder,
  ...props
}: TimeInputProps) {
  const [open, setOpen] = React.useState(false);
  const { t } = useDashboardI18n();
  const labels = t.form.datePicker;

  return (
    // As tall as a plain `Input`; the group alone is shorter.
    <InputGroup className='h-11'>
      <InputGroupInput
        {...props}
        type='text'
        inputMode='numeric'
        autoComplete='off'
        disabled={disabled}
        placeholder={placeholder ?? labels.time}
        value={value}
        onChange={(event) => {
          const { value: text, selectionStart } = event.target;
          // Reformatting in the middle of the text would move the caret to the end.
          const atEnd = selectionStart === text.length;
          onValueChange(textToTime(atEnd ? maskTimeText(text) : text));
        }}
      />
      <InputGroupAddon align='inline-end'>
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger
            disabled={disabled}
            render={<InputGroupButton size='icon-xs' aria-label={labels.openTime} />}
          >
            <Icons.clock />
          </PopoverTrigger>
          <PopoverContent className='w-auto gap-0 p-0' align='end'>
            <TimeColumns
              value={TIME_VALUE_PATTERN.test(value) ? value : ''}
              onValueChange={onValueChange}
            />
            <div className='flex justify-between gap-2 border-t p-2'>
              <Button
                type='button'
                variant='ghost'
                size='sm'
                disabled={value === ''}
                onClick={() => {
                  onValueChange('');
                  setOpen(false);
                }}
              >
                {labels.clear}
              </Button>
              <Button type='button' size='sm' onClick={() => setOpen(false)}>
                {labels.done}
              </Button>
            </div>
          </PopoverContent>
        </Popover>
      </InputGroupAddon>
    </InputGroup>
  );
}
