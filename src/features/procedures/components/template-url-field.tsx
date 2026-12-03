'use client';

import { useRef } from 'react';
import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { uploadTemplate, MAX_TEMPLATE_SIZE } from '../api/service';

const ACCEPT =
  '.pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document';

/** An address typed in, or the address of a file uploaded from this button. */
export function TemplateUrlField({
  label,
  value,
  onChange,
  error,
  uploadLabel,
  placeholder,
  tooLarge
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  uploadLabel: string;
  placeholder: string;
  tooLarge: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const upload = useMutation({
    mutationFn: (file: File) => uploadTemplate(file),
    onSuccess: onChange,
    onError: (e: Error) => toast.error(e.message)
  });

  return (
    <Field data-invalid={!!error}>
      <FieldLabel>{label}</FieldLabel>
      <div className='flex gap-2'>
        <Input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          maxLength={2000}
          aria-invalid={!!error}
        />
        <Button
          type='button'
          variant='outline'
          disabled={upload.isPending}
          onClick={() => input.current?.click()}
        >
          <Icons.upload className='mr-2 size-4' /> {uploadLabel}
        </Button>
        <input
          ref={input}
          type='file'
          accept={ACCEPT}
          className='hidden'
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (!file) return;
            if (file.size > MAX_TEMPLATE_SIZE) toast.error(tooLarge);
            else upload.mutate(file);
          }}
        />
      </div>
      {error && <FieldError>{error}</FieldError>}
      {!error && value && (
        <FieldDescription>
          <a href={value} target='_blank' rel='noreferrer' className='hover:underline'>
            {value}
          </a>
        </FieldDescription>
      )}
    </Field>
  );
}
