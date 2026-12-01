'use client';

import dynamic from 'next/dynamic';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field';
import { Skeleton } from '@/components/ui/skeleton';
import { useFieldContext, useFieldInvalid, type BaseFieldProps } from '@/lib/form-context';

// The editor needs the DOM, and its bundle is only worth loading where it is shown.
const RichTextEditor = dynamic(() => import('./rich-text-editor'), {
  ssr: false,
  loading: () => <Skeleton className='h-80 w-full' />
});

/** Edits HTML. Sanitize the value wherever it is rendered. */
export function RichTextField({ label, description, required }: BaseFieldProps) {
  const field = useFieldContext<string>();
  const isInvalid = useFieldInvalid();

  return (
    <Field data-invalid={isInvalid}>
      <FieldLabel>
        {label}
        {required && ' *'}
      </FieldLabel>
      <RichTextEditor
        value={field.state.value}
        onChange={field.handleChange}
        onBlur={field.handleBlur}
      />
      {description && <FieldDescription>{description}</FieldDescription>}
      {isInvalid && <FieldError id={`${field.name}-error`} errors={field.state.meta.errors} />}
    </Field>
  );
}
