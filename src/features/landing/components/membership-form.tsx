'use client';

import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import Dropzone from 'react-dropzone';
import { Icons } from '@/components/icons';
import { memberMutations } from '@/features/members/api/queries';
import { useI18n } from '@/i18n/provider';
import { ApiError } from '@/lib/api-client';
import { useAppForm } from '@/lib/form';
import { formatPhoneInput } from '@/lib/phone';
import { cn } from '@/lib/utils';
import { PROVINCES } from '../constants/provinces';
import { createMembershipSchema, type MembershipValues } from '../schemas/membership';
import { MembershipError, MembershipSuccess } from './membership-status';
import { buttonStyles, focusRing } from './primitives';

const controlClass =
  'w-full min-w-0 rounded-[6px] border border-vsta-bg-300 bg-vsta-bg-100 px-3 text-sm text-vsta-fg-900 outline-none placeholder:text-vsta-fg-600 focus:border-vsta-primary-500 focus:ring-2 focus:ring-vsta-primary-500/20 aria-invalid:border-vsta-danger-600';
const labelClass = 'text-[13px]/[1.5] font-medium text-vsta-fg-950';

const APPLICANT_TYPES = ['organization', 'individual'] as const;
const FIELD_IDS = ['breeding', 'production', 'trading', 'trade', 'other'] as const;

/** The longest values the backend accepts. */
const MAX_LENGTHS = {
  name: 200,
  taxCode: 20,
  representative: 150,
  position: 150,
  email: 254,
  phone: 30
};

const defaultValues: MembershipValues = {
  applicantType: 'organization',
  name: '',
  taxCode: '',
  representative: '',
  position: '',
  email: '',
  phone: '',
  province: '',
  field: '',
  introduction: '',
  attachments: [],
  agree: false
};

export function MembershipForm() {
  const {
    t: {
      joinPage: { form: t }
    }
  } = useI18n();
  const application = useMutation(memberMutations.apply());
  const [hasRejectedFile, setHasRejectedFile] = useState(false);
  const form = useAppForm({
    defaultValues,
    validators: { onSubmit: createMembershipSchema(t) },
    onSubmit: async ({ value }) => {
      const { agree, taxCode, representative, ...details } = value;
      try {
        await application.mutateAsync({
          ...details,
          ...(details.applicantType === 'organization' && { taxCode, representative }),
          agreeToCharter: agree
        });
        form.reset();
      } catch {
        // Shown in the form, which keeps its values so the applicant can try again.
      }
    }
  });

  function textField(
    name: 'name' | 'taxCode' | 'representative' | 'position' | 'email' | 'phone',
    label: string,
    placeholder: string,
    options: { required?: boolean; type?: string; autoComplete?: string } = {}
  ) {
    return (
      <form.Field
        key={name}
        name={name}
        children={(field) => {
          const error = field.state.meta.isTouched
            ? field.state.meta.errors[0]?.message
            : undefined;

          return (
            <FieldFrame id={name} label={label} required={options.required} error={error}>
              <input
                id={name}
                name={name}
                type={options.type ?? 'text'}
                autoComplete={options.autoComplete}
                maxLength={MAX_LENGTHS[name]}
                placeholder={placeholder}
                aria-required={options.required}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? `${name}-error` : undefined}
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(e) =>
                  field.handleChange(
                    options.type === 'tel' ? formatPhoneInput(e.target) : e.target.value
                  )
                }
                className={cn(controlClass, 'h-10')}
              />
            </FieldFrame>
          );
        }}
      />
    );
  }

  function selectField(
    name: 'province' | 'field',
    label: string,
    placeholder: string,
    options: { value: string; label: string }[]
  ) {
    return (
      <form.Field
        name={name}
        children={(field) => (
          <FieldFrame id={name} label={label}>
            <div className='relative'>
              <select
                id={name}
                name={name}
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(e) => field.handleChange(e.target.value)}
                className={cn(
                  controlClass,
                  'h-10 cursor-pointer appearance-none pr-10',
                  !field.state.value && 'text-vsta-fg-600'
                )}
              >
                <option value=''>{placeholder}</option>
                {options.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <Icons.chevronDown
                aria-hidden
                className='pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-vsta-fg-600'
              />
            </div>
          </FieldFrame>
        )}
      />
    );
  }

  if (application.isSuccess) {
    return (
      <MembershipSuccess
        title={t.successTitle}
        message={t.successMessage}
        actionLabel={t.sendAnother}
        onAction={application.reset}
      />
    );
  }

  const limited = application.error instanceof ApiError && application.error.status === 429;

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (!form.state.isSubmitting) form.handleSubmit();
      }}
      className='flex flex-col gap-4 rounded-[8px] border border-vsta-bg-300 bg-vsta-bg-50 p-4 sm:p-6'
    >
      <h2 className='text-lg/[1.4] font-bold text-vsta-fg-950'>{t.title}</h2>

      <form.Field
        name='applicantType'
        children={(field) => (
          <fieldset className='flex flex-col gap-2'>
            <legend className={cn(labelClass, 'mb-2')}>{t.applicantType} *</legend>
            <div className='flex flex-wrap gap-2'>
              {APPLICANT_TYPES.map((type) => (
                <label
                  key={type}
                  className='cursor-pointer rounded-full bg-vsta-bg-100 px-4 py-1.5 text-[13px]/[1.5] font-medium text-vsta-fg-900 transition-colors hover:bg-vsta-bg-200 has-checked:bg-vsta-primary-500 has-checked:text-vsta-bg-50 has-focus-visible:ring-2 has-focus-visible:ring-vsta-primary-400 has-focus-visible:ring-offset-2'
                >
                  <input
                    type='radio'
                    name={field.name}
                    value={type}
                    checked={field.state.value === type}
                    onChange={() => field.handleChange(type)}
                    className='sr-only'
                  />
                  {t[type]}
                </label>
              ))}
            </div>
          </fieldset>
        )}
      />

      <div className='grid gap-4 sm:grid-cols-2'>
        <form.Subscribe
          selector={(state) => state.values.applicantType === 'organization'}
          children={(isOrganization) => (
            <>
              {isOrganization ? (
                <>
                  {textField('name', t.companyName, t.companyNamePlaceholder, {
                    required: true,
                    autoComplete: 'organization'
                  })}
                  {textField('taxCode', t.taxCode, t.taxCodePlaceholder, {
                    required: true
                  })}
                  {textField('representative', t.representative, t.fullNamePlaceholder, {
                    required: true,
                    autoComplete: 'name'
                  })}
                </>
              ) : (
                textField('name', t.fullName, t.fullNamePlaceholder, {
                  required: true,
                  autoComplete: 'name'
                })
              )}
              {textField('position', t.position, t.positionPlaceholder, {
                autoComplete: 'organization-title'
              })}
            </>
          )}
        />
        {textField('email', t.email, t.emailPlaceholder, {
          required: true,
          type: 'email',
          autoComplete: 'email'
        })}
        {textField('phone', t.phone, t.phonePlaceholder, {
          required: true,
          type: 'tel',
          autoComplete: 'tel'
        })}
        {selectField(
          'province',
          t.province,
          t.provincePlaceholder,
          PROVINCES.map((province) => ({ value: province, label: province }))
        )}
        {selectField(
          'field',
          t.field,
          t.fieldPlaceholder,
          FIELD_IDS.map((id) => ({ value: id, label: t.fields[id] }))
        )}
      </div>

      <form.Subscribe
        selector={(state) => state.values.applicantType === 'organization'}
        children={(isOrganization) => (
          <>
            <form.Field
              name='introduction'
              children={(field) => (
                <FieldFrame
                  id={field.name}
                  label={isOrganization ? t.companyIntro : t.personalIntro}
                >
                  <textarea
                    maxLength={5000}
                    id={field.name}
                    name={field.name}
                    placeholder={
                      isOrganization ? t.companyIntroPlaceholder : t.personalIntroPlaceholder
                    }
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(e) => field.handleChange(e.target.value)}
                    className={cn(controlClass, 'min-h-[72px] resize-y py-2.5')}
                  />
                </FieldFrame>
              )}
            />

            <form.Field
              name='attachments'
              children={(field) => {
                const error = field.state.meta.isTouched
                  ? field.state.meta.errors[0]?.message
                  : undefined;
                const files = field.state.value;

                return (
                  <FieldFrame id={field.name} label={t.attachments} required error={error}>
                    <Dropzone
                      accept={{ 'application/pdf': ['.pdf'] }}
                      onDrop={(accepted, rejected) => {
                        setHasRejectedFile(rejected.length > 0);
                        if (accepted.length) field.handleChange([...files, ...accepted]);
                      }}
                    >
                      {({ getRootProps, getInputProps, isDragActive }) => (
                        <div
                          {...getRootProps()}
                          className={cn(
                            'flex cursor-pointer items-center gap-3 rounded-[6px] border bg-vsta-bg-100 px-3 py-3 text-[13px]/[1.5] text-vsta-fg-700 transition-colors hover:border-vsta-primary-500',
                            error ? 'border-vsta-danger-600' : 'border-vsta-bg-300',
                            isDragActive && 'border-vsta-primary-500 bg-vsta-secondary-100',
                            focusRing
                          )}
                        >
                          <input {...getInputProps({ id: field.name })} />
                          <Icons.upload aria-hidden className='size-4 shrink-0' />
                          <span>
                            {isOrganization ? t.companyAttachmentsHint : t.personalAttachmentsHint}
                          </span>
                        </div>
                      )}
                    </Dropzone>
                    {hasRejectedFile && (
                      <p
                        role='alert'
                        className='animate-vsta-shake flex items-center gap-2 text-[13px]/[1.5] font-medium text-vsta-danger-600 motion-reduce:animate-none'
                      >
                        <Icons.warning aria-hidden className='size-4 shrink-0' />
                        {t.pdfOnly}
                      </p>
                    )}
                    {files.length > 0 && (
                      <ul className='flex flex-col gap-1'>
                        {files.map((file, index) => (
                          <li
                            key={`${file.name}-${index}`}
                            className='flex items-center justify-between gap-3 text-[13px]/[1.5] text-vsta-fg-900'
                          >
                            <span className='min-w-0 truncate'>{file.name}</span>
                            <button
                              type='button'
                              aria-label={`${t.removeFile}: ${file.name}`}
                              onClick={() =>
                                field.handleChange(files.filter((_, i) => i !== index))
                              }
                              className={cn(
                                'shrink-0 cursor-pointer rounded-[4px] p-1 text-vsta-fg-600 hover:text-vsta-danger-600',
                                focusRing
                              )}
                            >
                              <Icons.close aria-hidden className='size-4' />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </FieldFrame>
                );
              }}
            />
          </>
        )}
      />

      {application.isError && (
        <MembershipError
          // A new attempt plays the animation again.
          key={application.submittedAt}
          title={t.errorTitle}
          message={limited ? t.tooManyRequests : t.error}
        />
      )}

      <div className='flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between'>
        <form.Field
          name='agree'
          children={(field) => {
            const error = field.state.meta.isTouched
              ? field.state.meta.errors[0]?.message
              : undefined;

            return (
              <div className='flex flex-col gap-1.5 sm:pt-2.5'>
                <label className='flex cursor-pointer items-center gap-2 text-[13px]/[1.5] text-vsta-fg-900'>
                  <input
                    type='checkbox'
                    name={field.name}
                    checked={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(e) => field.handleChange(e.target.checked)}
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? `${field.name}-error` : undefined}
                    className='size-4 shrink-0 accent-vsta-primary-500'
                  />
                  {t.agree}
                </label>
                {error && <ErrorText id={field.name}>{error}</ErrorText>}
              </div>
            );
          }}
        />
        <form.Subscribe
          selector={(state) => state.isSubmitting}
          children={(isSubmitting) => (
            <button
              type='submit'
              disabled={isSubmitting}
              className={cn(buttonStyles(), 'disabled:cursor-not-allowed disabled:opacity-60')}
            >
              {isSubmitting ? t.submitting : t.submit}
              {isSubmitting ? (
                <Icons.spinner aria-hidden className='size-4 animate-spin' />
              ) : (
                <Icons.arrowRight aria-hidden className='size-4' />
              )}
            </button>
          )}
        />
      </div>

      <p className='text-xs/[1.6] text-vsta-fg-600'>{t.note}</p>
    </form>
  );
}

function FieldFrame({
  id,
  label,
  required,
  error,
  children
}: {
  id: string;
  label: string;
  required?: boolean;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className='flex min-w-0 flex-col gap-1.5'>
      <label htmlFor={id} className={labelClass}>
        {label}
        {required && ' *'}
      </label>
      {children}
      {error && <ErrorText id={id}>{error}</ErrorText>}
    </div>
  );
}

function ErrorText({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <p id={`${id}-error`} role='alert' className='text-[13px]/[1.5] text-vsta-danger-600'>
      {children}
    </p>
  );
}
