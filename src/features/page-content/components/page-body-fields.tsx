'use client';

import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { withFieldGroup } from '@/lib/form';

/**
 * The text of a website page in one language. Use inside that language's tab, mapping each
 * field to its name in the form, such as `content.vi`.
 */
export const PageBodyFields = withFieldGroup({
  defaultValues: { description: '', coverCaption: '', content: '' },
  render: function Render({ group }) {
    const { t } = useDashboardI18n();

    return (
      <>
        <group.AppField
          name='description'
          children={(field) => (
            <field.TextareaField
              label={t.introduction.shortDescription}
              description={t.introduction.shortDescriptionHint}
              rows={3}
              maxLength={500}
              showCount
            />
          )}
        />
        <group.AppField
          name='coverCaption'
          children={(field) => (
            <field.TextField label={t.introduction.coverCaption} maxLength={200} />
          )}
        />
        <group.AppField
          name='content'
          children={(field) => <field.RichTextField label={t.common.content} />}
        />
      </>
    );
  }
});
