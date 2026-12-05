import Link from 'next/link';
import { Icons } from '@/components/icons';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardAction,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { interpolate } from '@/i18n/format';
import { getDashboardDictionary } from '@/i18n/dashboard/server';
import { getDashboardReport } from '../api/server';

const GRID =
  '*:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card dark:*:data-[slot=card]:bg-card grid grid-cols-1 gap-4 *:data-[slot=card]:bg-gradient-to-t *:data-[slot=card]:shadow-xs md:grid-cols-2 lg:grid-cols-4';

function StatCard({
  label,
  value,
  note,
  href,
  linkLabel,
  change
}: {
  label: string;
  value: number;
  note?: string;
  href: string;
  linkLabel: string;
  /** In percent. */
  change?: number;
}) {
  const Trend = change !== undefined && change < 0 ? Icons.trendingDown : Icons.trendingUp;

  return (
    <Card className='@container/card'>
      <CardHeader>
        <CardDescription>{label}</CardDescription>
        <CardTitle className='text-2xl font-semibold tabular-nums @[250px]/card:text-3xl'>
          {value}
        </CardTitle>
        {change !== undefined && (
          <CardAction>
            <Badge variant='outline'>
              <Trend />
              {change > 0 ? '+' : ''}
              {change}%
            </Badge>
          </CardAction>
        )}
      </CardHeader>
      <CardFooter className='flex-col items-start gap-1.5 text-sm'>
        {note && <div className='text-muted-foreground'>{note}</div>}
        <Link href={href} className='font-medium underline-offset-4 hover:underline'>
          {linkLabel}
        </Link>
      </CardFooter>
    </Card>
  );
}

export async function StatCards() {
  const [{ overview: t, approvals: approvalsText }, report] = await Promise.all([
    getDashboardDictionary(),
    // The layout is outside the error boundary of this page, so a failure is shown in place.
    getDashboardReport().catch((error: unknown) => {
      console.error(error);
      return null;
    })
  ]);
  if (!report) {
    return (
      <p role='alert' className='text-destructive text-sm'>
        {interpolate(t.statsError, { message: '/reports/dashboard' })}
      </p>
    );
  }

  const { members, approvals, contacts } = report;
  const waiting = Object.entries(approvals?.byType ?? {})
    .filter(([, count]) => count > 0)
    .map(
      ([type, count]) =>
        `${approvalsText.types[type as keyof typeof approvalsText.types]}: ${count}`
    )
    .join(' · ');
  // The change in new members against last month, which means nothing when that had none.
  const change = members?.newLastMonth
    ? Math.round(((members.newThisMonth - members.newLastMonth) / members.newLastMonth) * 100)
    : undefined;

  return (
    <div className={GRID}>
      {members && (
        <>
          <StatCard
            label={t.totalMembers}
            value={members.total}
            change={change}
            note={`${interpolate(t.newThisMonth, { count: members.newThisMonth })}. ${interpolate(t.lastMonth, { count: members.newLastMonth })}`}
            href='/dashboard/member-list'
            linkLabel={t.viewDetails}
          />
          <StatCard
            label={t.pendingApplications}
            value={members.pending}
            href='/dashboard/members'
            linkLabel={t.viewDetails}
          />
        </>
      )}
      {approvals && (
        <StatCard
          label={t.pendingApprovals}
          value={approvals.total}
          note={waiting || t.nothingWaiting}
          href='/dashboard/approvals'
          linkLabel={t.viewDetails}
        />
      )}
      {contacts && (
        <StatCard
          label={t.newContacts}
          value={contacts.new}
          href='/dashboard/contacts'
          linkLabel={t.viewDetails}
        />
      )}
    </div>
  );
}

export function StatCardsSkeleton() {
  return (
    <div className={GRID}>
      {Array.from({ length: 4 }, (_, index) => (
        <Skeleton key={index} className='h-40 rounded-xl' />
      ))}
    </div>
  );
}
