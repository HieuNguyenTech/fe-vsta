'use client';

import { useRouter } from 'next/navigation';
import { useMutation } from '@tanstack/react-query';
import { Icons } from '@/components/icons';
import {
  MembershipError,
  MembershipSuccess
} from '@/features/landing/components/membership-status';
import { buttonStyles } from '@/features/landing/components/primitives';
import type { Dictionary } from '@/i18n/config';
import { interpolate } from '@/i18n/format';
import { useI18n } from '@/i18n/provider';
import { ApiError } from '@/lib/api-client';
import { useAppForm } from '@/lib/form';
import { cn } from '@/lib/utils';
import { eventMutations } from '../../api/queries';
import { MAX_ATTENDEES } from '../../api/types';
import { createRegistrationSchema, type RegistrationValues } from '../../schemas/registration';

const controlClass =
  'h-10 w-full min-w-0 rounded-[6px] border border-vsta-bg-300 bg-vsta-bg-100 px-3 text-sm text-vsta-fg-900 outline-none placeholder:text-vsta-fg-600 focus:border-vsta-primary-500 focus:ring-2 focus:ring-vsta-primary-500/20 aria-invalid:border-vsta-danger-600';
const labelClass = 'text-[13px]/[1.5] font-medium text-vsta-fg-950';

const TEXT_FIELDS = [
  { name: 'name', type: 'text', autoComplete: 'name', maxLength: 150 },
  { name: 'organization', type: 'text', autoComplete: 'organization', maxLength: 200 },
  { name: 'email', type: 'email', autoComplete: 'email', maxLength: 254 }
] as const;

const defaultValues: RegistrationValues = {
  name: '',
  organization: '',
  email: '',
  attendees: 1
};

/** The reason the backend gave, in the visitor's language. */
function errorMessage(error: Error, t: Dictionary['eventPage']['form']) {
  if (!(error instanceof ApiError)) return t.failed;
  if (error.status === 429) return t.limited;
  if (error.status === 404) return t.closed;
  if (error.status !== 409) return t.failed;
  if (error.message.includes('already registered')) return t.duplicate;
  return error.message.includes('seats') ? t.notEnoughSeats : t.closed;
}

/** The registration card of an event: the form, or why there is none. */
export function RegistrationPanel({
  eventId,
  status,
  note,
  remainingSeats
}: {
  eventId: string;
  status: 'open' | 'full' | 'closed';
  /** What the organiser wrote, followed by the deadline. */
  note: string;
  remainingSeats: number | null;
}) {
  const {
    t: { eventPage: t }
  } = useI18n();
  const router = useRouter();
  const registration = useMutation({
    ...eventMutations.register(),
    // The seats left, and whether the form is still open, come from the server.
    onSettled: () => router.refresh()
  });
  const form = useAppForm({
    defaultValues,
    validators: { onSubmit: createRegistrationSchema(t.form) },
    onSubmit: async ({ value }) => {
      try {
        await registration.mutateAsync({
          eventId,
          values: createRegistrationSchema(t.form).parse(value)
        });
        form.reset();
      } catch {
        // Shown in the form, which keeps its values so the visitor can try again.
      }
    }
  });

  if (registration.isSuccess) {
    return (
      <MembershipSuccess
        title={t.form.successTitle}
        message={interpolate(t.form.successMessage, { email: registration.data.email })}
        actionLabel={t.form.sendAnother}
        onAction={registration.reset}
      />
    );
  }

  if (status !== 'open') {
    return (
      <div className='flex flex-col gap-2 rounded-[8px] border border-vsta-bg-300 bg-vsta-bg-100 p-5'>
        <h2 className='text-base/[1.4] font-bold text-vsta-fg-950'>
          {status === 'full' ? t.full : t.closed}
        </h2>
        <p className='text-[13px]/[1.5] text-vsta-fg-700'>
          {status === 'full' ? t.fullMessage : t.closedMessage}
        </p>
      </div>
    );
  }

  const choices = Math.min(MAX_ATTENDEES, remainingSeats ?? MAX_ATTENDEES);

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (!form.state.isSubmitting) form.handleSubmit();
      }}
      className='flex flex-col gap-3 rounded-[8px] border border-vsta-bg-300 bg-vsta-bg-50 p-5 shadow-sm'
    >
      <h2 className='text-base/[1.4] font-bold text-vsta-fg-950'>{t.register}</h2>
      {note && <p className='text-[13px]/[1.5] break-words text-vsta-fg-700'>{note}</p>}

      {TEXT_FIELDS.map(({ name, type, autoComplete, maxLength }) => (
        <form.Field
          key={name}
          name={name}
          children={(field) => {
            const error = field.state.meta.isTouched
              ? field.state.meta.errors[0]?.message
              : undefined;
            const id = `registration-${name}`;

            return (
              <div className='flex flex-col gap-1.5'>
                <label htmlFor={id} className={labelClass}>
                  {t.form[name]} *
                </label>
                <input
                  id={id}
                  name={name}
                  type={type}
                  autoComplete={autoComplete}
                  maxLength={maxLength}
                  placeholder={t.form[`${name}Placeholder`]}
                  aria-required
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? `${id}-error` : undefined}
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(e) => field.handleChange(e.target.value)}
                  className={controlClass}
                />
                {error && (
                  <p id={`${id}-error`} className='text-[13px]/[1.5] text-vsta-danger-600'>
                    {error}
                  </p>
                )}
              </div>
            );
          }}
        />
      ))}

      <form.Field
        name='attendees'
        children={(field) => (
          <div className='flex flex-col gap-1.5'>
            <label htmlFor='registration-attendees' className={labelClass}>
              {t.form.attendees}
            </label>
            <div className='relative'>
              <select
                id='registration-attendees'
                name={field.name}
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(e) => field.handleChange(Number(e.target.value))}
                className={cn(controlClass, 'cursor-pointer appearance-none pr-10')}
              >
                {Array.from({ length: choices }, (_, index) => index + 1).map((count) => (
                  <option key={count} value={count}>
                    {interpolate(t.form.people, { count })}
                  </option>
                ))}
              </select>
              <Icons.chevronDown
                aria-hidden
                className='pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-vsta-fg-600'
              />
            </div>
          </div>
        )}
      />

      {registration.error && (
        <MembershipError
          title={t.form.errorTitle}
          message={errorMessage(registration.error, t.form)}
        />
      )}

      <form.Subscribe
        selector={(state) => state.isSubmitting}
        children={(isSubmitting) => (
          <button
            type='submit'
            disabled={isSubmitting}
            className={buttonStyles({ className: 'mt-1 w-full disabled:opacity-60' })}
          >
            {isSubmitting ? t.form.submitting : t.form.submit}
            <Icons.arrowRight aria-hidden className='size-4' />
          </button>
        )}
      />
    </form>
  );
}
