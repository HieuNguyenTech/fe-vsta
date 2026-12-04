'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { pickText } from '@/components/content-locale-tabs';
import { Icons } from '@/components/icons';
import { Badge } from '@/components/ui/badge';
import { TableCell, TableHead } from '@/components/ui/table';
import { blogCategoryQueries } from '@/features/blog/api/queries';
import { formatStart } from '@/features/events/utils/format';
import { LOCALE_TAGS, type Locale } from '@/i18n/config';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import type { ContentRecord } from '../api';
import type { ContentKind } from '../kinds';

type PostOrEvent = Extract<ContentKind, 'blog' | 'event'>;

/** What the table of posts or events tells beside the state of each record. */
export function ContentHeads({ kind }: { kind: PostOrEvent }) {
  const { t } = useDashboardI18n();
  const heads =
    kind === 'blog'
      ? [t.blog.category, t.approvals.recordFields.description, t.events.createdAt]
      : [
          t.events.startAt,
          t.events.endAt,
          t.events.venue,
          t.events.city,
          t.events.registration,
          t.events.summary
        ];

  return heads.map((head) => <TableHead key={head}>{head}</TableHead>);
}

/** The picture and the title, which leads to the record. */
export function ContentTitleCell({
  record,
  href,
  contentLocale
}: {
  record: ContentRecord;
  href: string;
  contentLocale: Locale;
}) {
  const image = record.featuredImageUrl || record.coverImageUrl;

  return (
    <TableCell>
      <div className='flex w-80 items-center gap-3 whitespace-normal'>
        {image ? (
          <Image
            src={image}
            alt=''
            width={96}
            height={54}
            unoptimized
            className='bg-muted aspect-video w-24 shrink-0 rounded-md object-cover'
          />
        ) : (
          <span className='bg-muted flex aspect-video w-24 shrink-0 items-center justify-center rounded-md'>
            <Icons.media aria-hidden className='text-muted-foreground size-5' />
          </span>
        )}
        <Link href={href} className='line-clamp-2 font-medium hover:underline'>
          {pickText(record.title, contentLocale)}
        </Link>
      </div>
    </TableCell>
  );
}

export function ContentCells({
  kind,
  record,
  contentLocale
}: {
  kind: PostOrEvent;
  record: ContentRecord;
  contentLocale: Locale;
}) {
  const { locale, t } = useDashboardI18n();
  const categories = useQuery({ ...blogCategoryQueries.list(), enabled: kind === 'blog' });
  const none = t.common.none;
  const description = pickText(record.description, contentLocale);
  const summary = (
    <TableCell>
      <p className='line-clamp-2 w-64 whitespace-normal' title={description}>
        {description || none}
      </p>
    </TableCell>
  );

  if (kind === 'blog') {
    const category = categories.data?.find((item) => item.id === record.categoryId);
    return (
      <>
        <TableCell>{pickText(category?.name, contentLocale) || none}</TableCell>
        {summary}
        <TableCell>
          {record.createdAt
            ? new Date(record.createdAt).toLocaleDateString(LOCALE_TAGS[locale])
            : none}
        </TableCell>
      </>
    );
  }

  return (
    <>
      <TableCell className='whitespace-nowrap'>
        {record.startAt ? formatStart(record.startAt, locale) : none}
      </TableCell>
      <TableCell className='whitespace-nowrap'>
        {record.endAt ? formatStart(record.endAt, locale) : none}
      </TableCell>
      <TableCell className='max-w-56 min-w-40 whitespace-normal'>
        {pickText(record.venue, contentLocale) || none}
      </TableCell>
      <TableCell className='whitespace-nowrap'>
        {pickText(record.city, contentLocale) || none}
      </TableCell>
      <TableCell>
        <Badge variant={record.registrationOpen ? 'outline' : 'secondary'}>
          {record.registrationOpen ? t.events.registrationOpen : t.events.registrationClosed}
        </Badge>
      </TableCell>
      {summary}
    </>
  );
}
