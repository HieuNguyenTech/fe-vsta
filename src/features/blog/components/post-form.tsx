'use client';

import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { interpolate } from '@/i18n/format';
import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { approvalMutations } from '@/features/approvals/api/queries';
import { toast } from 'sonner';
import * as z from 'zod';
import { countLocaleErrors, LocaleTabsList } from '@/components/forms/locale-tabs-list';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { FieldDescription, FieldGroup } from '@/components/ui/field';
import { LoadingButton } from '@/components/ui/loading-button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { LOCALES, type Locale } from '@/i18n/config';
import { useAppForm } from '@/lib/form';
import { myContentMutations } from '@/features/my-content/api';
import { omitOfficeFields } from '@/features/my-content/kinds';
import { blogCategoryQueries, blogPostMutations, blogPostQueries } from '../api/queries';
import type { BlogPost } from '../api/types';
import { getBlogPostSchema, type BlogPostFormValues } from '../schemas/blog';
import { slugify } from '../utils/slugify';
import { RelatedPostsPicker } from './related-posts-picker';
import { SeoScoreCard } from './seo-score-card';

const LIST_URL = '/dashboard/blog';
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const COVER = { url: 'coverImageUrl', file: 'coverFile', label: 'cover' } as const;
const FEATURED = { url: 'featuredImageUrl', file: 'featuredFile', label: 'featured' } as const;
const SEO = { url: 'seoImageUrl', file: 'seoFile', label: 'seo' } as const;
const IMAGES = [COVER, FEATURED, SEO];

/** Chosen files are uploaded on submit; only their URLs are saved. */
type ImageFiles = Partial<Record<(typeof IMAGES)[number]['file'], File[]>>;
type FormValues = BlogPostFormValues & ImageFiles;

// Optional: the form values have no key for an image until a file is chosen.
const files = z.custom<File[] | undefined>().optional();

const emptyText = () => ({ vi: '', en: '' });
const emptyList = () => ({ vi: [] as string[], en: [] as string[] });

function toFormValues(post?: BlogPost): FormValues {
  return {
    categoryId: post?.categoryId ?? '',
    status: post?.status ?? 'draft',
    title: post?.title ?? emptyText(),
    slug: post?.slug ?? emptyText(),
    description: post?.description ?? emptyText(),
    content: post?.content ?? emptyText(),
    tags: post?.tags ?? emptyList(),
    coverImageUrl: post?.coverImageUrl ?? '',
    featuredImageUrl: post?.featuredImageUrl ?? '',
    seoImageUrl: post?.seoImageUrl ?? '',
    seoTitle: post?.seoTitle ?? emptyText(),
    seoDescription: post?.seoDescription ?? emptyText(),
    seoKeywords: post?.seoKeywords ?? emptyList(),
    relatedPostIds: post?.relatedPostIds ?? []
  };
}

/** `portal`: a member writes the post; the office keeps the category, status and related posts. */
export function PostForm({ post, portal = false }: { post?: BlogPost; portal?: boolean }) {
  const listUrl = portal ? '/portal/blog' : LIST_URL;
  const router = useRouter();
  const queryClient = useQueryClient();
  const [lang, setLang] = useState<Locale>(LOCALES[0]);
  const categories = useQuery(blogCategoryQueries.list());
  const formRef = useRef<HTMLFormElement>(null);
  const { locale: uiLocale, t } = useDashboardI18n();
  const fullSchema = getBlogPostSchema(t.validation);
  // The backend files a member's post itself.
  const blogPostSchema = portal ? fullSchema.extend({ categoryId: z.string() }) : fullSchema;
  const formSchema = blogPostSchema.extend({
    coverFile: files,
    featuredFile: files,
    seoFile: files
  });

  // Set by the button pressed: "save and send" also asks the office to review the new post.
  const sendAfterSave = useRef(false);
  const send = useMutation({
    ...approvalMutations.submit(),
    // The lists show the new status of the content too.
    onSettled: () => queryClient.invalidateQueries()
  });
  const handlers = {
    onSuccess: () => {
      // Sending reports for itself, once the request is made.
      if (sendAfterSave.current) return;
      toast.success(post ? t.blog.updated : t.blog.created);
      router.push(listUrl);
    },
    onError: (error: Error) => toast.error(error.message),
    onSettled: () => queryClient.invalidateQueries({ queryKey: blogPostQueries.all() })
  };
  const ownMutation = useMutation({ ...myContentMutations.save('blog'), ...handlers });
  const createMutation = useMutation({ ...blogPostMutations.create(), ...handlers });
  const updateMutation = useMutation({ ...blogPostMutations.update(), ...handlers });
  const uploadMutation = useMutation({
    ...blogPostMutations.uploadImage(),
    onError: (error) => toast.error(error.message)
  });

  const form = useAppForm({
    defaultValues: toFormValues(post),
    validators: { onSubmit: formSchema },
    // An error in the hidden language would go unnoticed: show the language that has one.
    onSubmitInvalid: ({ formApi }) => {
      const invalid = LOCALES.filter(
        (locale) => countLocaleErrors(formApi.state.fieldMeta, locale) > 0
      );
      if (invalid.length > 0) {
        setLang((current) => (invalid.includes(current) ? current : invalid[0]));
      }
      toast.error(
        invalid.length > 0
          ? interpolate(t.blog.fillTabs, {
              tabs: invalid.map((locale) => t.form.languages[locale]).join(t.blog.and)
            })
          : t.blog.checkFields
      );
      // Once the right language is on screen, bring its first error into view.
      requestAnimationFrame(() => {
        const fields = formRef.current?.querySelectorAll<HTMLElement>('[data-invalid=true]');
        const field = Array.from(fields ?? []).find((item) => item.offsetParent !== null);
        field?.scrollIntoView({ block: 'center' });
        field
          ?.querySelector<HTMLElement>('input:not([type=hidden]), textarea, button')
          ?.focus({ preventScroll: true });
      });
    },
    onSubmit: async ({ value, formApi }) => {
      // A category with the same address would hide the article.
      const taken = LOCALES.find((locale) =>
        categories.data?.some((category) => category.slug[locale] === value.slug[locale])
      );
      if (taken) {
        setLang(taken);
        toast.error(interpolate(t.blog.slugTaken, { language: t.form.languages[taken] }));
        return;
      }
      const urls: Partial<Pick<BlogPostFormValues, (typeof IMAGES)[number]['url']>> = {};
      for (const image of IMAGES) {
        const file = (value as FormValues)[image.file]?.[0];
        if (!file) continue;
        let url: string;
        try {
          url = await uploadMutation.mutateAsync(file);
        } catch {
          return; // Already reported by the mutation.
        }
        urls[image.url] = url;
        // Kept, so saving again after an error does not upload the file twice.
        formApi.setFieldValue(image.url, url);
        formApi.setFieldValue(image.file, undefined);
      }
      // Parsing applies the trimming that the validator only checks, and drops the files.
      const values = blogPostSchema.parse({ ...value, ...urls });
      try {
        // Awaited, so the save button stays busy until the request ends.
        if (portal) {
          const payload = omitOfficeFields('blog', values);
          const id = await ownMutation.mutateAsync({ payload, id: post?.id });
          if (sendAfterSave.current) {
            try {
              await send.mutateAsync({ type: 'blog', targetId: id });
              toast.success(t.approvals.sent);
            } catch (error) {
              // Saved as a draft: it can still be sent from the list.
              toast.error(error instanceof Error ? error.message : String(error));
            }
            router.push(listUrl);
          }
        } else if (post) await updateMutation.mutateAsync({ id: post.id, values });
        else await createMutation.mutateAsync(values);
      } catch {
        // Already reported by the mutation.
      }
    }
  });

  const imageFields = (image: (typeof IMAGES)[number]) => (
    <form.Subscribe selector={(state) => state.values[image.url]}>
      {(currentUrl) => (
        <form.AppField
          name={image.file}
          children={(field) => (
            <field.FileUploadField
              label={t.blog.images[image.label]}
              description={t.blog.imageHint}
              maxSize={MAX_IMAGE_SIZE}
              currentUrl={currentUrl}
              onRemoveCurrent={() => form.setFieldValue(image.url, '')}
            />
          )}
        />
      )}
    </form.Subscribe>
  );

  return (
    // The key handler only stops implicit submission; it adds no interaction.
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <form
      ref={formRef}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        form.handleSubmit();
      }}
      // Enter in a text input must not save a half written post.
      onKeyDown={(e) => {
        if (e.key === 'Enter' && e.target instanceof HTMLInputElement) e.preventDefault();
      }}
    >
      <div className='bg-background sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 py-2'>
        <Tabs value={lang} onValueChange={(value) => setLang(value as Locale)}>
          <form.Subscribe selector={(state) => state.fieldMeta}>
            {(fieldMeta) => <LocaleTabsList fieldMeta={fieldMeta} />}
          </form.Subscribe>
        </Tabs>
        <div className='flex gap-2'>
          <Button type='button' variant='outline' onClick={() => router.push(listUrl)}>
            {t.common.cancel}
          </Button>
          <form.Subscribe selector={(state) => state.isSubmitting}>
            {(isSubmitting) => (
              <>
                <LoadingButton
                  type='submit'
                  loading={isSubmitting}
                  variant={portal && !post ? 'outline' : 'default'}
                  onClick={() => (sendAfterSave.current = false)}
                >
                  {post ? t.common.saveChanges : t.blog.createSubmit}
                </LoadingButton>
                {/* Members only, for a new post: one being edited may already be under review. */}
                {portal && !post && (
                  <LoadingButton
                    type='submit'
                    loading={isSubmitting}
                    onClick={() => (sendAfterSave.current = true)}
                  >
                    {t.approvals.saveAndSend}
                  </LoadingButton>
                )}
              </>
            )}
          </form.Subscribe>
        </div>
      </div>

      <div className='mt-4 grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]'>
        <div className='space-y-4'>
          <Card>
            <CardHeader>
              <CardTitle>{t.blog.general}</CardTitle>
            </CardHeader>
            <CardContent>
              <FieldGroup>
                {imageFields(COVER)}
                {!portal && (
                  <form.AppField
                    name='categoryId'
                    children={(field) => (
                      <field.ComboboxField
                        label={t.blog.category}
                        required
                        placeholder={
                          categories.isPending ? t.common.loading : t.blog.selectCategory
                        }
                        searchPlaceholder={t.blog.searchCategory}
                        emptyMessage={categories.error?.message ?? t.blog.noCategory}
                        options={(categories.data ?? []).map((category) => ({
                          value: category.id,
                          label: category.name[uiLocale]
                        }))}
                      />
                    )}
                  />
                )}
                {!portal && (
                  <form.AppField
                    name='status'
                    children={(field) => (
                      <field.ComboboxField
                        label={t.common.status}
                        description={t.blog.statusHint}
                        searchPlaceholder={t.blog.searchStatus}
                        options={Object.entries(t.blog.status).map(([value, label]) => ({
                          value,
                          label
                        }))}
                      />
                    )}
                  />
                )}
              </FieldGroup>
            </CardContent>
          </Card>

          <form.Subscribe selector={(state) => state.values as FormValues}>
            {(values) => (
              <SeoScoreCard
                input={{
                  title: values.title[lang],
                  slug: values.slug[lang],
                  description: values.description[lang],
                  content: values.content[lang],
                  seoTitle: values.seoTitle[lang],
                  seoDescription: values.seoDescription[lang],
                  seoKeywords: values.seoKeywords[lang],
                  hasImage: !!(
                    values.seoImageUrl ||
                    values.featuredImageUrl ||
                    values.seoFile?.length ||
                    values.featuredFile?.length
                  )
                }}
              />
            )}
          </form.Subscribe>

          {!portal && (
            <Card>
              <CardHeader>
                <CardTitle>{t.blog.related}</CardTitle>
              </CardHeader>
              <CardContent>
                <form.Field name='relatedPostIds'>
                  {(field) => (
                    <RelatedPostsPicker
                      value={field.state.value}
                      onChange={field.handleChange}
                      postId={post?.id}
                      initialPosts={post?.relatedPosts}
                    />
                  )}
                </form.Field>
              </CardContent>
            </Card>
          )}
        </div>

        <div className='space-y-4'>
          <Card>
            <CardHeader>
              <CardTitle>
                {interpolate(t.blog.contentIn, { language: t.form.languages[lang] })}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <FieldGroup>
                {imageFields(FEATURED)}
                {LOCALES.map((locale) => (
                  // Kept mounted, so the hidden language is still validated.
                  <div key={locale} className={locale === lang ? undefined : 'hidden'}>
                    <FieldGroup>
                      <form.AppField
                        name={`title.${locale}`}
                        listeners={{
                          // Fills an empty slug only, so a published URL never changes by itself.
                          onBlur: ({ value }) => {
                            if (!form.getFieldValue(`slug.${locale}`)) {
                              form.setFieldValue(`slug.${locale}`, slugify(value));
                            }
                          }
                        }}
                        children={(field) => (
                          <field.TextField
                            label={t.blog.postTitle}
                            required
                            showCount
                            maxLength={200}
                            placeholder={t.blog.postTitlePlaceholder}
                          />
                        )}
                      />
                      <form.AppField
                        name={`description.${locale}`}
                        children={(field) => (
                          <field.TextareaField
                            label={t.common.description}
                            rows={4}
                            showCount
                            maxLength={500}
                            placeholder={t.blog.descriptionPlaceholder}
                          />
                        )}
                      />
                      <form.AppField
                        name={`tags.${locale}`}
                        mode='array'
                        children={(field) => (
                          <field.TagsField
                            label={t.blog.tags}
                            addLabel={t.form.add}
                            placeholder={t.blog.tagsPlaceholder}
                          />
                        )}
                      />
                      <Tabs defaultValue='editor'>
                        <TabsList>
                          <TabsTrigger value='editor'>{t.blog.editorTab}</TabsTrigger>
                          <TabsTrigger value='html'>{t.blog.htmlTab}</TabsTrigger>
                        </TabsList>
                        {/* Recreated on return, so the editor picks up the edited HTML. */}
                        <TabsContent value='editor'>
                          <form.AppField
                            name={`content.${locale}`}
                            children={(field) => <field.RichTextField label={t.common.content} />}
                          />
                        </TabsContent>
                        <TabsContent value='html' className='space-y-2'>
                          <form.Field name={`content.${locale}`}>
                            {(field) => (
                              <Textarea
                                aria-label={t.blog.htmlLabel}
                                className='max-h-[60vh] min-h-72 font-mono text-xs'
                                value={field.state.value}
                                onChange={(e) => field.handleChange(e.target.value)}
                                onBlur={field.handleBlur}
                              />
                            )}
                          </form.Field>
                          <FieldDescription>{t.blog.htmlHint}</FieldDescription>
                        </TabsContent>
                      </Tabs>
                    </FieldGroup>
                  </div>
                ))}
              </FieldGroup>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>
                {interpolate(t.blog.seoIn, { language: t.form.languages[lang] })}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <FieldGroup>
                {imageFields(SEO)}
                {LOCALES.map((locale) => (
                  <div key={locale} className={locale === lang ? undefined : 'hidden'}>
                    <FieldGroup>
                      <form.AppField
                        name={`slug.${locale}`}
                        children={(field) => (
                          <field.TextField
                            label={t.blog.slug}
                            required
                            showCount
                            maxLength={100}
                            placeholder={
                              locale === 'vi' ? 'day-la-tieu-de-bai-viet' : 'this-is-a-post-title'
                            }
                            description={t.blog.slugHint}
                          />
                        )}
                      />
                      <form.AppField
                        name={`seoTitle.${locale}`}
                        children={(field) => (
                          <field.TextField label={t.blog.seoTitle} showCount maxLength={200} />
                        )}
                      />
                      <form.AppField
                        name={`seoDescription.${locale}`}
                        children={(field) => (
                          <field.TextareaField
                            label={t.blog.seoDescription}
                            rows={3}
                            showCount
                            maxLength={500}
                          />
                        )}
                      />
                      <form.AppField
                        name={`seoKeywords.${locale}`}
                        mode='array'
                        children={(field) => (
                          <field.TagsField
                            label={t.blog.seoKeywords}
                            addLabel={t.form.add}
                            placeholder={t.blog.keywordsPlaceholder}
                          />
                        )}
                      />
                    </FieldGroup>
                  </div>
                ))}
              </FieldGroup>
            </CardContent>
          </Card>
        </div>
      </div>
    </form>
  );
}
