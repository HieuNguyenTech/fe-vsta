'use client';

import { useState } from 'react';
import { Icons } from '@/components/icons';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { useFieldContext, useFieldInvalid, type BaseFieldProps } from '@/lib/form-context';

export function SelectField({
  label,
  description,
  required,
  placeholder = 'Select',
  options,
  onAdd,
  addLabel
}: BaseFieldProps & {
  placeholder?: string;
  options: { value: string; label: string; disabled?: boolean }[];
  /** Shows a "+ add" action under the options, e.g. to open a quick-create dialog. */
  onAdd?: () => void;
  addLabel?: string;
}) {
  const field = useFieldContext<string>();
  const isInvalid = useFieldInvalid();
  const [open, setOpen] = useState(false);

  return (
    <Field data-invalid={isInvalid}>
      <FieldLabel htmlFor={field.name}>
        {label}
        {required && ' *'}
      </FieldLabel>
      <Select
        items={options}
        name={field.name}
        value={field.state.value}
        open={open}
        onOpenChange={setOpen}
        onValueChange={(value) => field.handleChange(value ?? '')}
      >
        <SelectTrigger
          id={field.name}
          className='w-full px-3 text-base data-[size=default]:h-11 md:text-sm'
          aria-invalid={isInvalid}
          aria-describedby={isInvalid ? `${field.name}-error` : undefined}
        >
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent alignItemWithTrigger={false} align='start'>
          <SelectGroup>
            {options.map((opt) => (
              <SelectItem key={opt.value} value={opt.value} disabled={opt.disabled}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectGroup>
          {onAdd && (
            <div className='mt-1 border-t pt-1'>
              <button
                type='button'
                className='text-primary hover:bg-accent flex w-full items-center gap-2 rounded-sm px-2 py-2 text-sm font-medium'
                onClick={() => {
                  setOpen(false);
                  onAdd();
                }}
              >
                <Icons.add className='size-4' />
                {addLabel}
              </button>
            </div>
          )}
        </SelectContent>
      </Select>
      {description && <FieldDescription>{description}</FieldDescription>}
      {isInvalid && <FieldError id={`${field.name}-error`} errors={field.state.meta.errors} />}
    </Field>
  );
}
