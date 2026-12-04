'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Icons } from '@/components/icons';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { interpolate } from '@/i18n/format';
import { cn } from '@/lib/utils';
import { approvalQueries } from '../api/queries';
import type { Approval } from '../api/types';
import { usePendingApprovals } from '../use-pending-approvals';

/** The lists that a decision or a new request changes. */
const AFFECTED = [
  'approvals',
  'varieties',
  'branches',
  'blog',
  'events',
  'research',
  'my-content',
  'member-portal'
];
const MAX_DELAY = 30_000;

/** Follows the changes of requests while the page is open, for the office and for members. */
function useApprovalStream(enabled: boolean, inPortal: boolean) {
  const queryClient = useQueryClient();
  const { t } = useDashboardI18n();

  useEffect(() => {
    if (!enabled) return;
    let source: EventSource | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let delay = 1000;
    let stopped = false;
    const refresh = () =>
      AFFECTED.forEach((key) => void queryClient.invalidateQueries({ queryKey: [key] }));

    const connect = () => {
      if (stopped) return;
      source = new EventSource('/api/approvals/stream');
      source.onmessage = (message) => {
        const { name, data } = JSON.parse(message.data) as {
          name: string;
          data?: Approval;
        };
        // `ready` too: changes may have been missed while disconnected.
        refresh();
        if (name === 'ready') delay = 1000;
        if (!data) return;
        const values = { title: data.title, member: data.memberName };
        if (!inPortal && name === 'approval:created') {
          toast.info(interpolate(t.approvals.toastCreated, values));
        }
        if (inPortal && name === 'approval:updated') {
          if (data.status === 'approved')
            toast.success(interpolate(t.approvals.toastApproved, values));
          if (data.status === 'rejected') {
            toast.error(interpolate(t.approvals.toastRejected, values), {
              description: data.reason
            });
          }
        }
      };
      source.onerror = () => {
        source?.close();
        timer = setTimeout(() => {
          // An ordinary request renews an expired token before the next attempt.
          void queryClient.invalidateQueries({ queryKey: approvalQueries.all() }).finally(connect);
        }, delay);
        delay = Math.min(delay * 2, MAX_DELAY);
      };
    };

    connect();
    return () => {
      stopped = true;
      clearTimeout(timer);
      source?.close();
    };
  }, [enabled, inPortal, queryClient, t]);
}

/** In the header: keeps the lists live and, for the office, shows how many requests wait. */
export function ApprovalCenter() {
  const { t } = useDashboardI18n();
  const inPortal = usePathname().startsWith('/portal');
  const { approver, total } = usePendingApprovals(!inPortal);
  useApprovalStream(inPortal || approver, inPortal);

  if (inPortal || !approver) return null;

  return (
    <Link
      href='/dashboard/approvals'
      aria-label={interpolate(t.approvals.waiting, { count: total })}
      className={cn(buttonVariants({ variant: 'ghost', size: 'icon' }), 'relative')}
    >
      <Icons.notification className='h-4 w-4' />
      {total > 0 && (
        <Badge
          variant='destructive'
          className='absolute -top-1 -right-1 h-4 min-w-4 px-1 text-[10px]'
        >
          {total > 99 ? '99+' : total}
        </Badge>
      )}
    </Link>
  );
}
