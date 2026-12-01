import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { analyzeSeo, type SeoInput, type SeoStatus } from '../utils/seo';

const DOTS: Record<SeoStatus, string> = {
  good: 'bg-emerald-500',
  warning: 'bg-amber-500',
  error: 'bg-destructive'
};

export function SeoScoreCard({ input }: { input: SeoInput }) {
  const {
    t: { seo: t }
  } = useDashboardI18n();
  const { checks, score, hasKeyword } = analyzeSeo(input, t);

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t.title}</CardTitle>
      </CardHeader>
      <CardContent className='space-y-4'>
        <div
          className={cn(
            'rounded-lg p-4 text-center',
            score >= 80
              ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
              : score >= 50
                ? 'bg-amber-500/10 text-amber-700 dark:text-amber-400'
                : 'bg-destructive/10 text-destructive'
          )}
        >
          <p className='text-sm'>{t.score}</p>
          <p className='text-2xl font-bold tabular-nums'>{score}/100</p>
        </div>
        {!hasKeyword && (
          <p className='text-sm text-amber-700 dark:text-amber-400'>{t.addKeyword}</p>
        )}
        <p className='text-muted-foreground flex flex-wrap gap-x-3 text-xs'>
          {Object.entries(DOTS).map(([status, dot]) => (
            <span key={status} className='flex items-center gap-1'>
              <span className={cn('size-2 rounded-full', dot)} />
              {checks.filter((check) => check.status === status).length}{' '}
              {t.statuses[status as SeoStatus]}
            </span>
          ))}
        </p>
        <ul className='space-y-2 text-sm'>
          {checks.map(({ status, message }) => (
            <li key={message} className='flex gap-2'>
              <span className={cn('mt-1.5 size-2 shrink-0 rounded-full', DOTS[status])} />
              <span className='sr-only'>{t.statuses[status]}:</span>
              {message}
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
