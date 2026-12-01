'use client';

import { FormEvent, useEffect, useState } from 'react';
import { Icons } from '@/components/icons';
import { useI18n } from '@/i18n/provider';
import { PUBLIC_BACKEND_URL } from '@/lib/backend-url';
import { formatPhoneInput } from '@/lib/phone';

const inputClass =
  'h-10 w-full rounded-[6px] border border-vsta-bg-300 bg-vsta-bg-100 px-3 text-sm text-vsta-fg-900 outline-none placeholder:text-vsta-fg-600 focus:border-vsta-primary-500 focus:ring-2 focus:ring-vsta-primary-500/20';

/** The backend receives `value`, which stays the same in every language. */
const SUBJECTS = [
  { id: 'partnership', value: 'Hợp tác' },
  { id: 'membership', value: 'Hội viên' },
  { id: 'lookup', value: 'Tra cứu thông tin' },
  { id: 'other', value: 'Khác' }
] as const;

export function ContactForm() {
  const {
    t: {
      contactPage: { form: t }
    }
  } = useI18n();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState<'success' | 'error' | null>(null);

  useEffect(() => {
    if (!result) return;

    const timeout = window.setTimeout(() => setResult(null), 5000);
    return () => window.clearTimeout(timeout);
  }, [result]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    setIsSubmitting(true);
    setResult(null);

    const form = new FormData(formElement);
    const payload = Object.fromEntries(form.entries());

    try {
      const response = await fetch(`${PUBLIC_BACKEND_URL}/contacts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!response.ok) throw new Error('Contact request failed');
      formElement.reset();
      setResult('success');
    } catch {
      setResult('error');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className='mt-5 grid gap-4 sm:grid-cols-2'>
      <Field label={`${t.name} *`} name='name' placeholder={t.namePlaceholder} required />
      <Field
        label={`${t.email} *`}
        name='email'
        type='email'
        placeholder={t.emailPlaceholder}
        required
      />
      <Field label={t.phone} name='phone' type='tel' placeholder={t.phonePlaceholder} />
      <Field label={t.company} name='company' placeholder={t.companyPlaceholder} />
      <label className='grid gap-1.5 sm:col-span-2'>
        <span className='text-xs text-vsta-fg-900'>{t.subject} *</span>
        <select name='subject' required className={inputClass} defaultValue=''>
          <option value='' disabled>
            {t.subjectPlaceholder}
          </option>
          {SUBJECTS.map((subject) => (
            <option key={subject.id} value={subject.value}>
              {t.subjects[subject.id]}
            </option>
          ))}
        </select>
      </label>
      <label className='grid gap-1.5 sm:col-span-2'>
        <span className='text-xs text-vsta-fg-900'>{t.message} *</span>
        <textarea
          name='message'
          required
          placeholder={t.messagePlaceholder}
          className='min-h-32 w-full resize-y rounded-[6px] border border-vsta-bg-300 bg-vsta-bg-100 px-3 py-2.5 text-sm text-vsta-fg-900 outline-none placeholder:text-vsta-fg-600 focus:border-vsta-primary-500 focus:ring-2 focus:ring-vsta-primary-500/20'
        />
      </label>
      {result === 'success' && (
        <p
          role='status'
          className='animate-in fade-in slide-in-from-bottom-2 flex items-center gap-2 rounded-[6px] border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700 duration-500 sm:col-span-2'
        >
          <Icons.check className='size-4 shrink-0' />
          {t.success}
        </p>
      )}
      {result === 'error' && (
        <p
          role='alert'
          className='animate-in fade-in slide-in-from-bottom-2 rounded-[6px] border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 duration-500 sm:col-span-2'
        >
          {t.error}
        </p>
      )}
      <button
        type='submit'
        disabled={isSubmitting}
        className='w-fit rounded-[6px] bg-vsta-primary-700 px-5 py-2.5 text-sm font-semibold text-vsta-bg-50 hover:bg-vsta-primary-800 disabled:cursor-not-allowed disabled:opacity-60'
      >
        {isSubmitting ? t.submitting : t.submit}
      </button>
    </form>
  );
}

function Field({
  label,
  name,
  placeholder,
  type = 'text',
  required
}: {
  label: string;
  name: string;
  placeholder: string;
  type?: string;
  required?: boolean;
}) {
  return (
    <label className='grid gap-1.5'>
      <span className='text-xs text-vsta-fg-900'>{label}</span>
      <input
        name={name}
        type={type}
        placeholder={placeholder}
        required={required}
        onChange={type === 'tel' ? (e) => formatPhoneInput(e.target) : undefined}
        className={inputClass}
      />
    </label>
  );
}
