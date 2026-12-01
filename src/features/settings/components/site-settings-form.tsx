'use client';

import { useMutation } from '@tanstack/react-query';
import { FieldGroup } from '@/components/ui/field';
import { useAppForm } from '@/lib/form';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { settingsMutations } from '../api/queries';
import type { LocalizedValue, SiteSettings } from '../api/types';
import { createSiteSchema, type SiteValues } from '../schemas/settings';
import { useSaveHandlers } from './use-save-handlers';

const localized = (value?: LocalizedValue) => ({ vi: value?.vi ?? '', en: value?.en ?? '' });

const SHORT_TEXTS = ['nameLine1', 'nameLine2', 'slogan', 'copyright'] as const;
const LONG_TEXTS = ['about', 'description'] as const;
const LANGUAGES = ['vi', 'en'] as const;

export function SiteSettingsForm({ site }: { site: SiteSettings }) {
  const { t } = useDashboardI18n();
  const labels = t.settings.site;
  const save = useMutation({ ...settingsMutations.site(), ...useSaveHandlers() });

  const defaultValues: SiteValues = {
    nameLine1: localized(site.nameLine1),
    nameLine2: localized(site.nameLine2),
    tagline: site.tagline ?? '',
    slogan: localized(site.slogan),
    about: localized(site.about),
    copyright: localized(site.copyright),
    description: localized(site.description),
    logoUrl: site.logoUrl ?? '',
    logo: [],
    facebookUrl: site.facebookUrl ?? '',
    youtubeUrl: site.youtubeUrl ?? ''
  };
  const form = useAppForm({
    defaultValues,
    validators: { onSubmit: createSiteSchema(t.settings.errors) },
    onSubmit: async ({ value }) => {
      const { logo, ...values } = value;
      try {
        const logoUrl = await save.mutateAsync({ site: values, logo: logo[0] });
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

        {SHORT_TEXTS.map((name) => (
          <div key={name} className='grid gap-4 sm:grid-cols-2'>
            {LANGUAGES.map((language) => (
              <form.AppField
                key={language}
                name={`${name}.${language}`}
                children={(field) => (
                  <field.TextField
                    label={`${labels[name]} (${language.toUpperCase()})`}
                    maxLength={500}
                  />
                )}
              />
            ))}
          </div>
        ))}

        <form.AppField
          name='tagline'
          children={(field) => <field.TextField label={labels.tagline} maxLength={100} />}
        />

        {LONG_TEXTS.map((name) =>
          LANGUAGES.map((language) => (
            <form.AppField
              key={`${name}.${language}`}
              name={`${name}.${language}`}
              children={(field) => (
                <field.TextareaField
                  label={`${labels[name]} (${language.toUpperCase()})`}
                  maxLength={500}
                />
              )}
            />
          ))
        )}

        <form.AppField
          name='facebookUrl'
          children={(field) => (
            <field.TextField label='Facebook' type='url' placeholder='https://' />
          )}
        />
        <form.AppField
          name='youtubeUrl'
          children={(field) => (
            <field.TextField label='YouTube' type='url' placeholder='https://' />
          )}
        />

        <form.AppForm>
          <form.SubmitButton className='w-fit'>{t.common.saveChanges}</form.SubmitButton>
        </form.AppForm>
      </FieldGroup>
    </form>
  );
}
