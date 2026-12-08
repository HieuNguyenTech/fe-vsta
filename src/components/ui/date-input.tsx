'use client';

import * as React from 'react';
import { enUS, vi } from 'react-day-picker/locale';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput
} from '@/components/ui/input-group';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { DEFAULT_TIME, TimeColumns } from '@/components/ui/time-columns';
import type { Locale } from '@/i18n/config';
import type { DashboardDictionary } from '@/i18n/dashboard/config';
import { useOptionalDashboardI18n } from '@/i18n/dashboard/provider';
import { cn } from '@/lib/utils';
import {
  MAX_YEAR,
  MIN_YEAR,
  maskDateText,
  textToValue,
  toValue,
  valueToDate,
  valueToText,
  valueToTime,
  type DateOrder
} from '@/lib/date-input';

const CALENDAR_LOCALES = { vi, en: enUS };
const pad = (value: number) => String(value).padStart(2, '0');
const ORDERS: Record<Locale, DateOrder> = { vi: 'dmy', en: 'mdy' };

type DateInputProps = Omit<
  React.ComponentProps<'input'>,
  'value' | 'onChange' | 'type' | 'defaultValue'
> & {
  /** `YYYY-MM-DD` or `YYYY-MM-DDTHH:mm`; while typing, the unfinished text. */
  value: string;
  onValueChange: (value: string) => void;
  withTime?: boolean;
  /** Required outside the dashboard, which otherwise provides them. */
  i18n?: { locale: Locale; labels: DashboardDictionary['form']['datePicker'] };
  /** For the frame around the input and its button. */
  groupClassName?: string;
  /** The earliest date and time that can be picked; earlier days and times are disabled. */
  minDate?: Date;
};

/**
 * Date (and time) input that looks the same in every browser: type the digits, or
 * pick from the calendar.
 */
export function DateInput({
  value,
  onValueChange,
  withTime = false,
  disabled,
  placeholder,
  i18n,
  groupClassName,
  minDate,
  ...props
}: DateInputProps) {
  const [open, setOpen] = React.useState(false);
  const dashboard = useOptionalDashboardI18n();
  const text =
    i18n ?? (dashboard && { locale: dashboard.locale, labels: dashboard.t.form.datePicker });
  if (!text) throw new Error('DateInput needs `i18n` outside DashboardI18nProvider');
  const { locale, labels } = text;
  const order = ORDERS[locale];
  const selected = valueToDate(value);
  const time = valueToTime(value);
  const datePlaceholder = withTime ? `${labels.date} ${labels.time}` : labels.date;

  /** The earliest `HH:mm` of `date`: only the day of `minDate` has one. */
  const minTimeOf = (date: Date | undefined) =>
    minDate && date && toValue(date) === toValue(minDate)
      ? `${pad(minDate.getHours())}:${pad(minDate.getMinutes())}`
      : undefined;
  const timeMin = minTimeOf(selected);

  const pickDate = (date: Date) => {
    const earliest = minTimeOf(date);
    const chosen = time || DEFAULT_TIME;
    // On the first day, a time that has passed moves up to the earliest one.
    const nextTime = earliest && chosen < earliest ? earliest : chosen;
    onValueChange(toValue(date, withTime ? nextTime : undefined));
    // With a time still to choose, the popover stays open.
    if (!withTime) setOpen(false);
  };

  return (
    // As tall as a plain `Input`; the group alone is shorter.
    <InputGroup className={cn('h-11', groupClassName)}>
      <InputGroupInput
        {...props}
        type='text'
        inputMode='numeric'
        autoComplete='off'
        disabled={disabled}
        placeholder={placeholder ?? datePlaceholder}
        value={valueToText(value, order)}
        onChange={(event) => {
          const { value: text, selectionStart } = event.target;
          // Reformatting in the middle of the text would move the caret to the end.
          const atEnd = selectionStart === text.length;
          onValueChange(textToValue(atEnd ? maskDateText(text, withTime) : text, order, withTime));
        }}
      />
      <InputGroupAddon align='inline-end'>
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger
            disabled={disabled}
            render={<InputGroupButton size='icon-xs' aria-label={labels.open} />}
          >
            <Icons.calendar />
          </PopoverTrigger>
          <PopoverContent className='w-auto gap-0 p-0' align='end'>
            <div className='flex flex-col sm:flex-row'>
              <Calendar
                mode='single'
                locale={CALENDAR_LOCALES[locale]}
                captionLayout='dropdown'
                startMonth={minDate ?? new Date(MIN_YEAR, 0)}
                endMonth={new Date(MAX_YEAR, 11)}
                defaultMonth={selected ?? minDate}
                disabled={
                  minDate && {
                    before: new Date(minDate.getFullYear(), minDate.getMonth(), minDate.getDate())
                  }
                }
                selected={selected}
                onSelect={pickDate}
                // Clicking the selected day again keeps it.
                required
                autoFocus
              />
              {withTime && (
                <div className='border-t sm:border-t-0 sm:border-l'>
                  <TimeColumns
                    value={time}
                    min={timeMin}
                    onValueChange={(next) => onValueChange(toValue(selected ?? new Date(), next))}
                  />
                </div>
              )}
            </div>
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
              {withTime ? (
                <Button type='button' size='sm' onClick={() => setOpen(false)}>
                  {labels.done}
                </Button>
              ) : (
                <Button
                  type='button'
                  variant='ghost'
                  size='sm'
                  onClick={() => pickDate(new Date())}
                >
                  {labels.today}
                </Button>
              )}
            </div>
          </PopoverContent>
        </Popover>
      </InputGroupAddon>
    </InputGroup>
  );
}
