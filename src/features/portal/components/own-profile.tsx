'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { toast } from 'sonner';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { FieldGroup } from '@/components/ui/field';
import { Spinner } from '@/components/ui/spinner';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { localePath } from '@/i18n/routes';
import { useAppForm } from '@/lib/form';
import { portalMutations, portalQueries } from '../api/queries';
import type { OwnProfile as Profile } from '../api/types';
import { createProfileSchema, type ProfileValues } from '../schemas/profile';

const COUNTS = ['circulatingCount', 'protectedCount', 'agentProvinceCount'] as const;

export function OwnProfile() {
  // The form starts from these values: a refetch must not replace what is being typed.
  const { data, error } = useQuery({ ...portalQueries.profile(), refetchOnWindowFocus: false });

  if (error && !data) return <p role='alert'>{error.message}</p>;
  if (!data) return <Spinner className='mx-auto' />;

  return (
    <div className='flex flex-col gap-6'>
      <Account member={data} />
      <ProfileForm member={data} />
    </div>
  );
}

/** What the Association holds: read only. */
function Account({ member }: { member: Profile }) {
  const { locale, t } = useDashboardI18n();
  const details: [string, string | number | undefined][] = [
    [t.common.name, member.name],
    [t.members.taxCode, member.taxCode],
    [t.members.representative, member.representative],
    [t.members.position, member.position],
    [t.members.email, member.email],
    [t.members.phone, member.phone],
    [t.members.province, member.province],
    [t.members.field, member.field && t.members.fields[member.field]],
    [t.members.branch, member.branch],
    [t.members.joinedYear, member.joinedYear]
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t.portal.accountTitle}</CardTitle>
        <CardDescription>{t.portal.accountHint}</CardDescription>
      </CardHeader>
      <CardContent className='flex flex-col gap-4'>
        <dl className='grid gap-x-4 gap-y-2 text-sm sm:grid-cols-[180px_minmax(0,1fr)]'>
          {details
            .filter(([, value]) => value)
            .map(([label, value]) => (
              <div key={label} className='contents'>
                <dt className='text-muted-foreground'>{label}</dt>
                <dd className='break-words'>{value}</dd>
              </div>
            ))}
        </dl>
        {member.applicantType === 'organization' && (
          <Link
            href={`${localePath(locale, 'members.directory')}/${member.id}`}
            target='_blank'
            className='text-primary w-fit text-sm font-medium hover:underline'
          >
            {t.portal.viewPage}
          </Link>
        )}
      </CardContent>
    </Card>
  );
}

function ProfileForm({ member }: { member: Profile }) {
  const { t } = useDashboardI18n();
  const labels = t.portal.fields;
  const queryClient = useQueryClient();
  const save = useMutation({
    ...portalMutations.saveProfile(),
    onSuccess: () => toast.success(t.portal.saved),
    onError: (error) => toast.error(error.message),
    onSettled: () => queryClient.invalidateQueries({ queryKey: portalQueries.all() })
  });

  const { profile } = member;
  // What the application said is offered at first, but is only shown once saved.
  const defaultValues: ProfileValues = {
    activity: profile.activity ?? '',
    about: profile.about ?? member.introduction ?? '',
    address: profile.address ?? '',
    website: profile.website ?? '',
    publicEmail: profile.publicEmail ?? '',
    publicPhone: profile.publicPhone ?? '',
    representative: profile.representative ?? member.representative ?? '',
    representativeTitle: profile.representativeTitle ?? member.position ?? '',
    circulatingCount: profile.circulatingCount,
    protectedCount: profile.protectedCount,
    agentProvinceCount: profile.agentProvinceCount
  };
  const form = useAppForm({
    defaultValues,
    validators: { onSubmit: createProfileSchema(t.portal.errors) },
    // Failures are reported by `onError`.
    onSubmit: ({ value }) => save.mutateAsync(value).catch(() => undefined)
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t.portal.profileTitle}</CardTitle>
        <CardDescription>{t.portal.profileHint}</CardDescription>
      </CardHeader>
      <CardContent>
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            form.handleSubmit();
          }}
        >
          <FieldGroup>
            <form.AppField
              name='activity'
              children={(field) => (
                <field.TextField
                  label={labels.activity}
                  placeholder={t.portal.activityPlaceholder}
                  maxLength={200}
                />
              )}
            />
            <form.AppField
              name='about'
              children={(field) => (
                <field.TextareaField label={labels.about} maxLength={5000} rows={5} />
              )}
            />
            <div className='grid gap-4 sm:grid-cols-3'>
              {COUNTS.map((name) => (
                <form.AppField
                  key={name}
                  name={name}
                  children={(field) => (
                    <field.TextField label={labels[name]} type='number' min={0} />
                  )}
                />
              ))}
            </div>
            <form.AppField
              name='address'
              children={(field) => <field.TextField label={labels.address} maxLength={300} />}
            />
            <div className='grid gap-4 sm:grid-cols-2'>
              <form.AppField
                name='publicPhone'
                children={(field) => (
                  <field.TextField label={labels.publicPhone} type='tel' maxLength={30} />
                )}
              />
              <form.AppField
                name='publicEmail'
                children={(field) => (
                  <field.TextField label={labels.publicEmail} type='email' maxLength={254} />
                )}
              />
              <form.AppField
                name='representative'
                children={(field) => (
                  <field.TextField label={labels.representative} maxLength={150} />
                )}
              />
              <form.AppField
                name='representativeTitle'
                children={(field) => (
                  <field.TextField label={labels.representativeTitle} maxLength={150} />
                )}
              />
            </div>
            <form.AppField
              name='website'
              children={(field) => (
                <field.TextField label={labels.website} type='url' placeholder='https://' />
              )}
            />
            <form.AppForm>
              <form.SubmitButton className='w-fit'>{t.common.saveChanges}</form.SubmitButton>
            </form.AppForm>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  );
}
