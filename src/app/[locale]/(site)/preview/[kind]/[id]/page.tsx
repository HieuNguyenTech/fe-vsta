import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Icons } from '@/components/icons';
import { requireUser } from '@/features/auth/server/current-user';
import { PostPage } from '@/features/blog/components/public/post-page';
import { getPublicCategories } from '@/features/blog/server';
import { EventDetailPage } from '@/features/events/components/public/event-detail';
import { withEventsPage } from '@/features/events/menu';
import { containerClass } from '@/features/landing/components/primitives';
import { findSection } from '@/features/landing/constants/navigation';
import { ResearchDetailPage } from '@/features/research/components/public/research-detail';
import { getPreviewRecord, isPreviewKind } from '@/features/preview/server';
import { getSectionRoute } from '@/i18n/routes';
import { getDictionary, getLocale } from '@/i18n/server';

type Props = PageProps<'/[locale]/preview/[kind]/[id]'>;

export const metadata: Metadata = { robots: { index: false, follow: false } };

/** A post, an event or a research project as visitors will see it, before it is public. */
export default async function PreviewPage({ params }: Props) {
  await requireUser();
  const { kind, id } = await params;
  if (!isPreviewKind(kind)) notFound();

  return (
    <>
      <PreviewBanner />
      {await renderRecord(kind, id)}
    </>
  );
}

async function renderRecord(kind: 'blog' | 'event' | 'research', id: string) {
  if (kind === 'event') {
    const event = await getPreviewRecord('event', id);
    if (!event) notFound();
    return <EventDetailPage event={event} />;
  }

  if (kind === 'research') {
    const project = await getPreviewRecord('research', id);
    if (!project) notFound();
    return <ResearchDetailPage project={project} />;
  }

  const [post, locale, t, categories] = await Promise.all([
    getPreviewRecord('blog', id),
    getLocale(),
    getDictionary(),
    getPublicCategories()
  ]);
  if (!post) notFound();
  const section = findSection(t.common.menu, locale, getSectionRoute('news').slug[locale], {
    news: withEventsPage(categories)
  });
  if (!section) notFound();
  return <PostPage post={post} section={section} />;
}

async function PreviewBanner() {
  const t = await getDictionary();

  return (
    <div role='status' className='sticky top-0 z-40 bg-amber-100 text-amber-950'>
      <p className={`${containerClass} flex items-center gap-2 py-2 text-sm font-medium`}>
        <Icons.eye aria-hidden className='size-4 shrink-0' />
        {t.common.preview.banner}
      </p>
    </div>
  );
}
