'use client';

import { useState } from 'react';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput
} from '@/components/ui/input-group';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { useFieldContext, useFieldInvalid } from '@/lib/form-context';

type MailPasswordFieldProps = {
  /** The server already holds a password. It is never sent back to be shown. */
  hasPassword: boolean;
  /** The server, port or username changed: the saved password cannot be reused. */
  mustReenter: boolean;
  editing: boolean;
  onEditingChange: (editing: boolean) => void;
};

/**
 * A saved password is shown as a status, not as a masked input that looks like it
 * holds a value. The input appears only when there is something to type.
 */
export function MailPasswordField({
  hasPassword,
  mustReenter,
  editing,
  onEditingChange
}: MailPasswordFieldProps) {
  const { t } = useDashboardI18n();
  const labels = t.settings.mail;
  const field = useFieldContext<string>();
  const isInvalid = useFieldInvalid();
  const [visible, setVisible] = useState(false);
  // A typed password is sent on save, so it must not be hidden behind the status.
  const showInput = !hasPassword || mustReenter || editing || field.state.value !== '';

  if (!showInput) {
    return (
      <Field>
        <FieldLabel htmlFor={field.name}>{labels.password}</FieldLabel>
        <div className='bg-muted/50 flex flex-col gap-3 rounded-lg border p-3 sm:flex-row sm:items-center sm:justify-between'>
          <div className='flex items-start gap-2'>
            <Icons.circleCheck aria-hidden className='text-primary mt-0.5 size-4 shrink-0' />
            <div className='flex flex-col gap-0.5'>
              <p className='text-sm font-medium'>{labels.passwordSaved}</p>
              <FieldDescription>{labels.passwordSavedHint}</FieldDescription>
            </div>
          </div>
          <Button
            id={field.name}
            type='button'
            variant='outline'
            size='sm'
            onClick={() => {
              setVisible(false);
              onEditingChange(true);
            }}
          >
            {labels.passwordChange}
          </Button>
        </div>
      </Field>
    );
  }

  const description = mustReenter ? labels.passwordReenter : labels.passwordKeepHint;
  const toggleLabel = visible ? labels.passwordHide : labels.passwordShow;

  return (
    <Field data-invalid={isInvalid}>
      <FieldLabel htmlFor={field.name}>
        {hasPassword ? labels.passwordNew : labels.password}
      </FieldLabel>
      <InputGroup className='h-11'>
        <InputGroupInput
          id={field.name}
          name={field.name}
          type={visible ? 'text' : 'password'}
          // Not the password of the signed-in user: the browser must not fill it in.
          autoComplete='new-password'
          spellCheck={false}
          value={field.state.value}
          onBlur={field.handleBlur}
          onChange={(e) => field.handleChange(e.target.value)}
          aria-invalid={isInvalid}
          aria-describedby={isInvalid ? `${field.name}-error` : undefined}
        />
        <InputGroupAddon align='inline-end'>
          <InputGroupButton
            size='icon-sm'
            aria-label={toggleLabel}
            title={toggleLabel}
            onClick={() => setVisible((value) => !value)}
          >
            {visible ? <Icons.eyeOff aria-hidden /> : <Icons.eye aria-hidden />}
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
      {hasPassword && <FieldDescription>{description}</FieldDescription>}
      {hasPassword && !mustReenter && (
        <Button
          type='button'
          variant='link'
          size='sm'
          className='h-auto w-fit! px-0'
          onClick={() => {
            field.handleChange('');
            onEditingChange(false);
          }}
        >
          {labels.passwordKeep}
        </Button>
      )}
      {isInvalid && <FieldError id={`${field.name}-error`} errors={field.state.meta.errors} />}
    </Field>
  );
}
