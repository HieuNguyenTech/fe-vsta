'use client';

import { useMutation } from '@tanstack/react-query';
import { RepeatedRows } from '@/components/forms/repeated-rows';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { FieldGroup, FieldLabel } from '@/components/ui/field';
import { VideoFileDropzone } from '@/features/videos/components/video-file-dropzone';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { useAppForm } from '@/lib/form';
import { settingsMutations } from '../api/queries';
import type { ContactSettings, SiteSettings, SocialLink } from '../api/types';
import { createWebsiteSchema, type WebsiteValues } from '../schemas/settings';
import { MAX_SOCIAL_LINKS, SOCIAL_ICONS, SOCIAL_LABELS } from '../social-links';
import { savedSocialLinks } from '../site-info';
import { useSaveHandlers } from './use-save-handlers';

/** Largest file of the website: terms, privacy policy, application form. */
const MAX_SITE_FILE_SIZE = 20 * 1024 * 1024;
const PDF_TYPES = 'application/pdf';
const DOCUMENT_TYPES =
  'application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const SITE_FILES = [
  { kind: 'terms', accept: PDF_TYPES },
  { kind: 'privacy', accept: PDF_TYPES },
  { kind: 'applicationForm', accept: DOCUMENT_TYPES }
] as const;

const NEW_LINK: SocialLink = { icon: 'facebook', url: '' };
const ICON_OPTIONS = SOCIAL_ICONS.map((value) => ({
  value,
  label: SOCIAL_LABELS[value]
}));

export function SiteSettingsForm({
  site,
  contact
}: {
  site: SiteSettings;
  contact: ContactSettings;
}) {
  const { t } = useDashboardI18n();
  const labels = t.settings.site;
  const save = useMutation({
    ...settingsMutations.website(),
    ...useSaveHandlers()
  });

  const defaultValues: WebsiteValues = {
    address: { vi: contact.address?.vi ?? '', en: contact.address?.en ?? '' },
    phone: contact.phone ?? '',
    fax: contact.fax ?? '',
    email: contact.email ?? '',
    website: contact.website ?? '',
    mapUrl: contact.mapUrl ?? '',
    mapEmbed: contact.mapEmbed ?? '',
    logoUrl: site.logoUrl ?? '',
    logo: [],
    termsUrl: site.termsUrl ?? '',
    termsFile: undefined,
    privacyUrl: site.privacyUrl ?? '',
    privacyFile: undefined,
    applicationFormUrl: site.applicationFormUrl ?? '',
    applicationFormFile: undefined,
    socialLinks: savedSocialLinks(site)
  };
  const form = useAppForm({
    defaultValues,
    validators: { onSubmit: createWebsiteSchema(t.settings.errors) },
    onSubmit: async ({ value }) => {
      const {
        logo,
        logoUrl: savedLogo,
        termsUrl: savedTerms,
        termsFile,
        privacyUrl: savedPrivacy,
        privacyFile,
        applicationFormUrl: savedApplicationForm,
        applicationFormFile,
        socialLinks,
        ...contactValues
      } = value;
      try {
        const saved = await save.mutateAsync({
          contact: contactValues,
          site: {
            logoUrl: savedLogo,
            termsUrl: savedTerms,
            privacyUrl: savedPrivacy,
            applicationFormUrl: savedApplicationForm,
            socialLinks
          },
          logo: logo[0],
          terms: termsFile,
          privacy: privacyFile,
          applicationForm: applicationFormFile
        });
        form.setFieldValue('logoUrl', saved.logoUrl ?? '');
        form.setFieldValue('logo', []);
        form.setFieldValue('termsUrl', saved.termsUrl ?? '');
        form.setFieldValue('termsFile', undefined);
        form.setFieldValue('privacyUrl', saved.privacyUrl ?? '');
        form.setFieldValue('privacyFile', undefined);
        form.setFieldValue('applicationFormUrl', saved.applicationFormUrl ?? '');
        form.setFieldValue('applicationFormFile', undefined);
      } catch {
        // Reported by `onError`; the form keeps its values.
      }
    }
  });

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        form.handleSubmit();
      }}
    >
      <FieldGroup>
        <p className='text-muted-foreground text-sm'>{t.settings.emptyHint}</p>

        <form.Subscribe
          selector={(state) => state.values.logoUrl}
          children={(logoUrl) => (
            <form.AppField
              name='logo'
              children={(field) => (
                <field.FileUploadField
                  label={labels.logo}
                  description={labels.logoHint}
                  maxSize={2 * 1024 * 1024}
                  currentUrl={logoUrl || undefined}
                  onRemoveCurrent={() => form.setFieldValue('logoUrl', '')}
                />
              )}
            />
          )}
        />

        <div className='grid gap-4 sm:grid-cols-2'>
          {SITE_FILES.map(({ kind, accept }) => (
            <form.Subscribe
              key={kind}
              selector={(state) => state.values[`${kind}Url`]}
              children={(url) => (
                <div className='space-y-2'>
                  <FieldLabel>{labels[kind]}</FieldLabel>
                  {url && (
                    <p className='bg-muted/40 flex items-center gap-2 rounded-md border px-3 py-2 text-sm'>
                      <Icons.page aria-hidden className='size-4 shrink-0' />
                      <a
                        href={url}
                        target='_blank'
                        rel='noreferrer'
                        className='min-w-0 flex-1 truncate hover:underline'
                      >
                        {labels.currentFile}
                      </a>
                      <Button
                        type='button'
                        variant='ghost'
                        size='icon'
                        aria-label={labels.removeFile}
                        onClick={() => form.setFieldValue(`${kind}Url`, '')}
                      >
                        <Icons.close className='size-4' />
                      </Button>
                    </p>
                  )}
                  <form.Field
                    name={`${kind}File`}
                    children={(field) => (
                      <VideoFileDropzone
                        file={field.state.value}
                        onChange={field.handleChange}
                        maxSize={MAX_SITE_FILE_SIZE}
                        accept={accept}
                        prompt={accept === PDF_TYPES ? labels.pdfPrompt : labels.documentPrompt}
                        hint={
                          kind === 'applicationForm'
                            ? labels.applicationFormHint
                            : labels.legalFileHint
                        }
                        tooLarge={t.videos.fileTooLarge}
                        notVideo={accept === PDF_TYPES ? t.publications.notPdf : labels.notDocument}
                        removeLabel={labels.removeFile}
                      />
                    )}
                  />
                </div>
              )}
            />
          ))}
        </div>

        <form.AppField
          name='address.vi'
          children={(field) => <field.TextareaField label={`${t.settings.contact.address} (VI)`} />}
        />
        <form.AppField
          name='address.en'
          children={(field) => <field.TextareaField label={`${t.settings.contact.address} (EN)`} />}
        />
        <form.AppField
          name='mapUrl'
          children={(field) => (
            <field.TextField
              label={t.settings.contact.mapUrl}
              description={t.settings.contact.mapUrlHint}
              type='url'
              placeholder='https://maps.app.goo.gl/...'
              maxLength={2000}
            />
          )}
        />
        <form.AppField
          name='mapEmbed'
          children={(field) => (
            <field.TextareaField
              label={t.settings.contact.mapEmbed}
              description={t.settings.contact.mapEmbedHint}
              placeholder='<iframe src="https://www.google.com/maps/embed?pb=..."></iframe>'
              maxLength={4000}
            />
          )}
        />
        <div className='grid gap-4 sm:grid-cols-2'>
          <form.AppField
            name='phone'
            children={(field) => (
              <field.TextField label={t.settings.contact.phone} type='tel' maxLength={50} />
            )}
          />
          <form.AppField
            name='fax'
            children={(field) => (
              <field.TextField label={t.settings.contact.fax} type='tel' maxLength={50} />
            )}
          />
        </div>
        <form.AppField
          name='email'
          children={(field) => <field.TextField label={t.settings.contact.email} type='email' />}
        />
        <form.AppField
          name='website'
          children={(field) => (
            <field.TextField label={t.settings.contact.website} type='url' placeholder='https://' />
          )}
        />
        <RepeatedRows
          form={form}
          name='socialLinks'
          title={labels.socialLinks}
          hint={labels.socialLinksHint}
          addLabel={labels.addLink}
          removeLabel={labels.removeLink}
          empty={NEW_LINK}
          max={MAX_SOCIAL_LINKS}
          renderRow={(index) => (
            <div className='grid gap-3 sm:grid-cols-[180px_1fr]'>
              <form.AppField
                name={`socialLinks[${index}].icon`}
                children={(field) => (
                  <field.SelectField label={labels.icon} options={ICON_OPTIONS} />
                )}
              />
              <form.AppField
                name={`socialLinks[${index}].url`}
                children={(field) => <field.TextField label={labels.link} maxLength={2000} />}
              />
            </div>
          )}
        />

        <form.AppForm>
          <form.SubmitButton className='w-fit'>{t.common.saveChanges}</form.SubmitButton>
        </form.AppForm>
      </FieldGroup>
    </form>
  );
}
