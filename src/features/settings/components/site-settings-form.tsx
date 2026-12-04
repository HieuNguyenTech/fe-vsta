'use client';

import { useMutation } from '@tanstack/react-query';
import { RepeatedRows } from '@/components/forms/repeated-rows';
import { FieldGroup } from '@/components/ui/field';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { useAppForm } from '@/lib/form';
import { settingsMutations } from '../api/queries';
import type { ContactSettings, SiteSettings, SocialLink } from '../api/types';
import { createWebsiteSchema, type WebsiteValues } from '../schemas/settings';
import { MAX_SOCIAL_LINKS, SOCIAL_ICONS, SOCIAL_LABELS } from '../social-links';
import { savedSocialLinks } from '../site-info';
import { useSaveHandlers } from './use-save-handlers';

const NEW_LINK: SocialLink = { icon: 'facebook', url: '' };
const ICON_OPTIONS = SOCIAL_ICONS.map((value) => ({ value, label: SOCIAL_LABELS[value] }));

export function SiteSettingsForm({
  site,
  contact
}: {
  site: SiteSettings;
  contact: ContactSettings;
}) {
  const { t } = useDashboardI18n();
  const labels = t.settings.site;
  const save = useMutation({ ...settingsMutations.website(), ...useSaveHandlers() });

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
    socialLinks: savedSocialLinks(site)
  };
  const form = useAppForm({
    defaultValues,
    validators: { onSubmit: createWebsiteSchema(t.settings.errors) },
    onSubmit: async ({ value }) => {
      const { logo, logoUrl: savedUrl, socialLinks, ...contactValues } = value;
      try {
        const logoUrl = await save.mutateAsync({
          contact: contactValues,
          site: { logoUrl: savedUrl, socialLinks },
          logo: logo[0]
        });
        form.setFieldValue('logoUrl', logoUrl ?? '');
        form.setFieldValue('logo', []);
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
