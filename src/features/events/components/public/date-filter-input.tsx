'use client';

import { useState } from 'react';
import { DateInput } from '@/components/ui/date-input';
import { useI18n } from '@/i18n/provider';

/** One end of the period in the filter form, which reads it from a hidden `YYYY-MM-DD` field. */
export function DateFilterInput({
  name,
  defaultValue
}: {
  name: 'from' | 'to';
  defaultValue: string;
}) {
  const [value, setValue] = useState(defaultValue);
  const { locale, t } = useI18n();
  const text = t.eventPage.filter;

  return (
    <>
      <input type='hidden' name={name} value={value} />
      <DateInput
        value={value}
        onValueChange={setValue}
        i18n={{ locale, labels: text.datePicker }}
        aria-label={text[name]}
        title={text[name]}
        groupClassName='h-9 min-w-0 flex-1 bg-vsta-bg-50 sm:w-[150px] sm:flex-none'
      />
    </>
  );
}
