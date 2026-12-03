'use client';

import { FileUploader } from '@/components/file-uploader';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field';
import { useFieldContext, useFieldInvalid, type BaseFieldProps } from '@/lib/form-context';

export function FileUploadField({
  label,
  description,
  required,
  maxSize = 5 * 1024 * 1024,
  maxFiles = 1,
  currentUrl,
  onRemoveCurrent,
  compact = false
}: BaseFieldProps & {
  maxSize?: number;
  maxFiles?: number;
  /** The saved image, see `FileUploader`. */
  currentUrl?: string;
  onRemoveCurrent?: () => void;
  /** A small image box under its label, as wide as the box; for an avatar. */
  compact?: boolean;
}) {
  const field = useFieldContext<File[] | undefined>();
  const isInvalid = useFieldInvalid();

  const labelNode = (
    <FieldLabel htmlFor={field.name}>
      {label}
      {required && ' *'}
    </FieldLabel>
  );
  const uploader = (
    <FileUploader
      value={field.state.value}
      onValueChange={(files) =>
        field.handleChange(typeof files === 'function' ? files(field.state.value ?? []) : files)
      }
      maxSize={maxSize}
      maxFiles={maxFiles}
      currentUrl={currentUrl}
      onRemoveCurrent={onRemoveCurrent}
      previewAlt={label}
      compact={compact}
    />
  );
  const hint = description && <FieldDescription>{description}</FieldDescription>;
  const error = isInvalid && (
    <FieldError id={`${field.name}-error`} errors={field.state.meta.errors} />
  );

  if (compact) {
    return (
      <Field data-invalid={isInvalid} className='w-28'>
        {labelNode}
        {uploader}
        {hint}
        {error}
      </Field>
    );
  }

  return (
    <Field data-invalid={isInvalid}>
      {labelNode}
      {uploader}
      {hint}
      {error}
    </Field>
  );
}
