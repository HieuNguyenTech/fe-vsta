import Link from 'next/link';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { formatDate } from '@/i18n/format';
import { getDashboardDictionary } from '@/i18n/dashboard/server';
import { getLocale } from '@/i18n/server';
import type { RecentApplication } from '../api/types';
import { EmptyChart } from './empty-chart';

/** The first letters of the first and last words. */
function initials(name: string) {
  const words = name.trim().split(/\s+/);
  return [words[0], words.length > 1 ? words.at(-1) : '']
    .map((word) => word?.charAt(0) ?? '')
    .join('')
    .toUpperCase();
}

export async function RecentApplications({ items }: { items: RecentApplication[] }) {
  const [{ overview: t, members }, locale] = await Promise.all([
    getDashboardDictionary(),
    getLocale()
  ]);

  return (
    <Card className='h-full'>
      <CardHeader>
        <CardTitle>{t.recentTitle}</CardTitle>
        <CardDescription>{t.recentDescription}</CardDescription>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <EmptyChart message={t.empty} />
        ) : (
          <ul className='space-y-6'>
            {items.map((item) => (
              <li key={item.id}>
                <Link
                  href='/dashboard/members'
                  aria-label={`${item.name}, ${members.statuses[item.status]}`}
                  className='flex items-center gap-4'
                >
                  <Avatar className='h-9 w-9'>
                    <AvatarFallback>{initials(item.name)}</AvatarFallback>
                  </Avatar>
                  <div className='min-w-0 space-y-1'>
                    <p className='truncate text-sm leading-none font-medium'>{item.name}</p>
                    <p className='text-muted-foreground truncate text-sm'>{item.email}</p>
                  </div>
                  <div className='ml-auto flex shrink-0 flex-col items-end gap-1'>
                    <Badge variant='outline'>{members.statuses[item.status]}</Badge>
                    <span className='text-muted-foreground text-xs'>
                      {formatDate(item.createdAt, locale)}
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
