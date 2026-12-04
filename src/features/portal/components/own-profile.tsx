'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { Icons } from '@/components/icons';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { FieldGroup } from '@/components/ui/field';
import { Spinner } from '@/components/ui/spinner';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { localePath } from '@/i18n/routes';
import { useAppForm } from '@/lib/form';
import { portalMutations, portalQueries } from '../api/queries';
import type { OwnProfile as Profile } from '../api/types';
import { createProfileSchema, type ProfileValues } from '../schemas/profile';
import { fileToDataUrl } from '@/lib/file-to-base64';
import { cn } from '@/lib/utils';

export function OwnProfile() {
  // The form starts from these values: a refetch must not replace what is being typed.
  const { data, error } = useQuery({
    ...portalQueries.profile(),
    refetchOnWindowFocus: false
  });

  if (error && !data) return <p role='alert'>{error.message}</p>;
  if (!data) return <Spinner className='mx-auto' />;

  return (
    <div className='grid items-start gap-6 xl:grid-cols-[360px_minmax(0,1fr)]'>
      <Account member={data} />
      <ProfileForm member={data} />
    </div>
  );
}

type Representative = NonNullable<Profile['profile']['representatives']>[number];

/** The backend takes this many. */
const MAX_REPRESENTATIVES = 5;

function RepresentativeAvatar({
  index,
  name,
  image,
  onChange,
  onRemove
}: {
  index: number;
  name: string;
  image?: string;
  onChange: (image: string) => void;
  onRemove: () => void;
}) {
  const { t } = useDashboardI18n();
  const labels = t.portal.fields;
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isPreviewing, setIsPreviewing] = useState(false);

  async function selectFile(file?: File) {
    if (!file || !file.type.startsWith('image/') || file.size > 5 * 1024 * 1024) return;
    onChange(await fileToDataUrl(file));
  }

  return (
    <div
      className='flex w-28 shrink-0 flex-col items-center gap-1.5'
      onDragOver={(event) => {
        event.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={(event) => {
        event.preventDefault();
        setIsDragging(false);
        void selectFile(event.dataTransfer.files?.[0]);
      }}
    >
      <input
        ref={inputRef}
        id={`representative-image-${index}`}
        type='file'
        accept='image/jpeg,image/png,image/webp'
        className='sr-only'
        onChange={(event) => void selectFile(event.target.files?.[0])}
      />
      <div className='relative size-28'>
        {image && (
          <div className='absolute top-1 right-1 z-10 flex gap-1'>
            <Button
              type='button'
              size='icon'
              variant='secondary'
              className='size-6'
              aria-label={labels.imageView}
              onClick={() => setIsPreviewing(true)}
            >
              <Icons.eye aria-hidden className='size-3.5' />
            </Button>
            <Button
              type='button'
              size='icon'
              variant='destructive'
              className='size-6'
              aria-label={labels.imageRemove}
              onClick={() => {
                if (inputRef.current) inputRef.current.value = '';
                onRemove();
              }}
            >
              <Icons.trash aria-hidden className='size-3.5' />
            </Button>
          </div>
        )}
        <button
          type='button'
          aria-label={image ? labels.imageReplace : labels.imageUpload}
          onClick={() => inputRef.current?.click()}
          className={cn(
            'group relative flex size-28 items-center justify-center overflow-hidden rounded-xl border-2 border-dashed transition-colors',
            isDragging
              ? 'border-primary bg-primary/5'
              : 'border-muted-foreground/30 hover:border-primary/60'
          )}
        >
          {image ? (
            <>
              <Avatar className='size-full rounded-none after:rounded-none'>
                <AvatarImage src={image} alt={name} className='rounded-none object-cover' />
                <AvatarFallback className='rounded-none'>
                  {name.trim().charAt(0).toUpperCase() || <Icons.user aria-hidden />}
                </AvatarFallback>
              </Avatar>
              <span className='absolute inset-x-0 bottom-0 bg-black/60 py-1 text-[11px] text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100'>
                {labels.imageReplace}
              </span>
            </>
          ) : (
            <span className='flex flex-col items-center gap-1 px-2 text-center'>
              <Icons.imagePlus aria-hidden className='text-muted-foreground size-7' />
              <span className='text-primary text-xs font-semibold'>{labels.imageUpload}</span>
            </span>
          )}
        </button>
      </div>
      <span className='text-muted-foreground text-center text-[11px] leading-tight'>
        {labels.imageHint}
      </span>
      <Dialog open={isPreviewing} onOpenChange={setIsPreviewing}>
        <DialogContent className='sm:max-w-lg'>
          <DialogHeader>
            <DialogTitle>{name || labels.imageView}</DialogTitle>
          </DialogHeader>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={image} alt={name} className='max-h-[70vh] w-full rounded-md object-contain' />
        </DialogContent>
      </Dialog>
    </div>
  );
}

function RepresentativesEditor({
  value,
  onChange
}: {
  value: Representative[];
  onChange: (value: Representative[]) => void;
}) {
  const { t } = useDashboardI18n();
  const labels = t.portal.fields;
  const update = (index: number, patch: Partial<Representative>) =>
    onChange(value.map((item, i) => (i === index ? { ...item, ...patch } : item)));

  return (
    <section className='flex flex-col gap-4'>
      <div className='flex items-start justify-between gap-3 border-b pb-2'>
        <div>
          <h3 className='text-sm font-semibold'>
            {labels.representatives}{' '}
            <span className='text-muted-foreground font-normal'>
              ({value.length}/{MAX_REPRESENTATIVES})
            </span>
          </h3>
          <p className='text-muted-foreground text-xs'>{labels.representativesHint}</p>
        </div>
        <Button
          type='button'
          variant='outline'
          size='sm'
          disabled={value.length >= MAX_REPRESENTATIVES}
          onClick={() => onChange([...value, { name: '', title: { vi: '', en: '' }, image: '' }])}
        >
          <Icons.add data-icon='inline-start' />
          {labels.addRepresentative}
        </Button>
      </div>

      {value.length === 0 && (
        <p className='text-muted-foreground rounded-lg border border-dashed p-6 text-center text-sm'>
          {labels.representativesHint}
        </p>
      )}

      <ul className='flex flex-col gap-3'>
        {value.map((person, index) => (
          <li
            key={index}
            className='bg-muted/30 flex flex-col gap-4 rounded-xl border p-4 sm:flex-row'
          >
            <RepresentativeAvatar
              index={index}
              name={person.name}
              image={person.image}
              onChange={(image) => update(index, { image })}
              onRemove={() => update(index, { image: '' })}
            />
            <div className='flex min-w-0 flex-1 flex-col gap-3'>
              <div className='flex items-end gap-2'>
                <label className='flex flex-1 flex-col gap-1.5 text-sm font-medium'>
                  {labels.representative}
                  <Input
                    value={person.name}
                    maxLength={150}
                    placeholder={labels.representativePlaceholder}
                    onChange={(event) => update(index, { name: event.target.value })}
                  />
                </label>
                <Button
                  type='button'
                  variant='ghost'
                  size='icon'
                  aria-label={t.common.delete}
                  className='text-muted-foreground hover:text-destructive'
                  onClick={() => onChange(value.filter((_, i) => i !== index))}
                >
                  <Icons.trash aria-hidden />
                </Button>
              </div>
              <div className='grid gap-3 md:grid-cols-2'>
                {(['vi', 'en'] as const).map((lang) => (
                  <label key={lang} className='flex flex-col gap-1.5 text-sm font-medium'>
                    {labels.representativeTitle} ({lang.toUpperCase()})
                    <Input
                      value={person.title[lang]}
                      maxLength={150}
                      placeholder={labels.representativeTitlePlaceholder}
                      onChange={(event) =>
                        update(index, { title: { ...person.title, [lang]: event.target.value } })
                      }
                    />
                  </label>
                ))}
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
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
    [t.members.branch, member.branches?.join(', ')],
    [t.members.joinedYear, member.joinedYear]
  ];

  return (
    <Card className='xl:sticky xl:top-0'>
      <CardHeader>
        <div className='flex items-center gap-3'>
          <Avatar size='lg'>
            <AvatarFallback>{member.name.trim().charAt(0).toUpperCase()}</AvatarFallback>
          </Avatar>
          <div className='min-w-0'>
            <CardTitle className='truncate'>{member.name}</CardTitle>
            <CardDescription>{t.portal.accountTitle}</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className='flex flex-col gap-4'>
        <p className='bg-muted/50 text-muted-foreground rounded-lg px-3 py-2 text-xs'>
          {t.portal.accountHint}
        </p>
        <dl className='divide-y text-sm'>
          {details
            .slice(1)
            .filter(([, value]) => value)
            .map(([label, value]) => (
              <div key={label} className='flex flex-col gap-0.5 py-2 first:pt-0 last:pb-0'>
                <dt className='text-muted-foreground text-xs'>{label}</dt>
                <dd className='font-medium break-words'>{value}</dd>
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
  const { profile } = member;
  // What the application said is offered at first, but is only shown once saved.
  const initialRepresentatives =
    profile.representatives ??
    (member.representative
      ? [{ name: member.representative, title: { vi: member.position ?? '', en: '' }, image: '' }]
      : []);
  const [representatives, setRepresentatives] = useState(initialRepresentatives);
  const [profileImage] = useState(profile.profileImage ?? '');
  const [logo, setLogo] = useState(profile.logo ?? '');
  const queryClient = useQueryClient();
  const save = useMutation({
    ...portalMutations.saveProfile(),
    onSuccess: () => toast.success(t.portal.saved),
    onError: (error) => toast.error(error.message),
    onSettled: () => queryClient.invalidateQueries({ queryKey: portalQueries.all() })
  });

  const defaultValues: ProfileValues = {
    activity: { vi: profile.activity?.vi ?? '', en: profile.activity?.en ?? '' },
    about: {
      vi: profile.about?.vi || member.introduction || '',
      en: profile.about?.en ?? ''
    },
    address: { vi: profile.address?.vi ?? '', en: profile.address?.en ?? '' },
    website: profile.website ?? '',
    publicEmail: profile.publicEmail ?? '',
    publicPhone: profile.publicPhone ?? '',
    representatives: initialRepresentatives,
    profileImage: profile.profileImage ?? '',
    logo: profile.logo ?? ''
  };
  const form = useAppForm({
    defaultValues,
    validators: { onSubmit: createProfileSchema(t.portal.errors) },
    // Failures are reported by `onError`.
    onSubmit: ({ value }) =>
      save
        .mutateAsync({
          ...value,
          representatives,
          profileImage,
          logo: member.applicantType === 'organization' ? logo : ''
        })
        .catch(() => undefined)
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
          <FieldGroup className='gap-8'>
            {member.applicantType === 'organization' && (
              <div className='flex flex-col gap-4'>
                <div className='border-b pb-2'>
                  <h3 className='text-sm font-semibold'>{labels.logo}</h3>
                  <p className='text-muted-foreground text-xs'>{labels.logoHint}</p>
                </div>
                <RepresentativeAvatar
                  index={-1}
                  name={member.name}
                  image={logo}
                  onChange={setLogo}
                  onRemove={() => setLogo('')}
                />
              </div>
            )}
            <div className='flex flex-col gap-4'>
              <h3 className='border-b pb-2 text-sm font-semibold'>{t.portal.profileTitle}</h3>
              <div className='grid gap-4 md:grid-cols-2'>
                {(['vi', 'en'] as const).map((lang) => (
                  <form.AppField
                    key={lang}
                    name={`activity.${lang}`}
                    children={(field) => (
                      <field.TextField
                        label={`${labels.activity} (${lang.toUpperCase()})`}
                        placeholder={t.portal.activityPlaceholder}
                        maxLength={200}
                      />
                    )}
                  />
                ))}
              </div>
              <div className='grid gap-4 md:grid-cols-2'>
                {(['vi', 'en'] as const).map((lang) => (
                  <form.AppField
                    key={lang}
                    name={`about.${lang}`}
                    children={(field) => (
                      <field.TextareaField
                        label={`${labels.about} (${lang.toUpperCase()})`}
                        maxLength={5000}
                        rows={5}
                      />
                    )}
                  />
                ))}
              </div>
              <div className='grid gap-4 md:grid-cols-2'>
                {(['vi', 'en'] as const).map((lang) => (
                  <form.AppField
                    key={lang}
                    name={`address.${lang}`}
                    children={(field) => (
                      <field.TextField
                        label={`${labels.address} (${lang.toUpperCase()})`}
                        maxLength={300}
                      />
                    )}
                  />
                ))}
              </div>
            </div>
            <div className='flex flex-col gap-4'>
              <h3 className='border-b pb-2 text-sm font-semibold'>{labels.contactTitle}</h3>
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
              </div>
              <form.AppField
                name='website'
                children={(field) => (
                  <field.TextField label={labels.website} type='url' placeholder='https://' />
                )}
              />
            </div>
            <RepresentativesEditor value={representatives} onChange={setRepresentatives} />
            <form.AppForm>
              <form.SubmitButton className='w-fit'>{t.common.saveChanges}</form.SubmitButton>
            </form.AppForm>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  );
}
