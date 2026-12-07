'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Icons } from '@/components/icons';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { approvalPreviewHref } from '@/features/preview/links';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle
} from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { LOCALES, LOCALE_TAGS, type Locale } from '@/i18n/config';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { approvalQueries } from '../api/queries';
import type { Approval } from '../api/types';
import { ApprovalStatusBadge } from './approval-status-badge';
import { RecordView } from './record-view';
import { VarietyFormDialog } from '@/features/varieties/components/variety-form-dialog';
import type { ReviewedVariety } from '@/features/varieties/api/types';

/** One request opened: what was sent, its history, and the decision while it waits. */
export function ReviewSheet({
  approval,
  own = false,
  approving,
  onApprove,
  onReject,
  onWithdraw,
  onClose
}: {
  approval: Approval;
  /** Opened by the member who sent it: nothing to decide, but it can be taken back. */
  own?: boolean;
  approving?: boolean;
  onApprove?: () => void;
  onReject?: () => void;
  onWithdraw?: () => void;
  onClose: () => void;
}) {
  const { locale, t } = useDashboardI18n();
  const [lang, setLang] = useState<Locale>(locale);
  const [editing, setEditing] = useState(false);
  const { data, error } = useQuery(approvalQueries.review(approval.id, own));
  // The state may have changed since the row was opened.
  const current = data?.approval ?? approval;
  const previewUrl = approvalPreviewHref(current.type, current.targetId, lang);
  const date = (value: string) => new Date(value).toLocaleString(LOCALE_TAGS[locale]);

  return (
    <Sheet open onOpenChange={(open) => !open && onClose()}>
      <SheetContent className='flex w-full flex-col gap-0 data-[side=right]:sm:max-w-2xl'>
        <SheetHeader className='gap-3 border-b p-5 pr-14'>
          <div className='flex flex-wrap items-center gap-2'>
            <Badge variant='outline'>{t.approvals.types[current.type]}</Badge>
            <ApprovalStatusBadge status={current.status} />
          </div>
          <SheetTitle className='text-xl font-semibold wrap-anywhere'>{current.title}</SheetTitle>
          <SheetDescription className='flex flex-wrap gap-x-4 gap-y-1'>
            <span className='flex items-center gap-1.5'>
              <Icons.user aria-hidden className='size-4' />
              {current.memberName}
            </span>
            <span className='flex items-center gap-1.5'>
              <Icons.calendar aria-hidden className='size-4' />
              {date(current.submittedAt)}
            </span>
          </SheetDescription>
          {previewUrl && data?.record && (
            <a
              href={previewUrl}
              target='_blank'
              rel='noreferrer'
              className={buttonVariants({
                variant: 'outline',
                size: 'sm',
                className: 'w-fit'
              })}
            >
              <Icons.externalLink aria-hidden className='size-4' />
              {t.approvals.preview}
            </a>
          )}
        </SheetHeader>
        <div className='flex-1 space-y-6 overflow-y-auto p-5'>
          {current.note && (
            <section className='bg-muted/50 space-y-1 rounded-xl border p-4'>
              <h3 className='text-muted-foreground text-xs'>{t.approvals.message}</h3>
              <p className='whitespace-pre-line wrap-anywhere'>{current.note}</p>
            </section>
          )}
          {current.reason && (
            <section className='border-destructive/30 bg-destructive/5 text-destructive space-y-1 rounded-xl border p-4'>
              <h3 className='text-xs'>{t.approvals.reason}</h3>
              <p className='whitespace-pre-line wrap-anywhere'>{current.reason}</p>
            </section>
          )}
          {error ? (
            <p role='alert'>{error.message}</p>
          ) : !data ? (
            <Skeleton className='h-64 w-full' />
          ) : (
            <>
              <section className='space-y-3'>
                <div className='flex flex-wrap items-center justify-between gap-2'>
                  <h3 className='font-semibold'>{t.approvals.record}</h3>
                  {current.type !== 'product' && current.type !== 'branch_join' && (
                    <Tabs value={lang} onValueChange={(value) => setLang(value as Locale)}>
                      <TabsList>
                        {LOCALES.map((value) => (
                          <TabsTrigger key={value} value={value}>
                            {t.form.languages[value]}
                          </TabsTrigger>
                        ))}
                      </TabsList>
                    </Tabs>
                  )}
                </div>
                {current.status !== 'pending' && (
                  <p className='text-muted-foreground text-xs'>{t.approvals.currentContent}</p>
                )}
                {data.record ? (
                  <RecordView type={current.type} record={data.record} lang={lang} own={own} />
                ) : (
                  <p className='text-muted-foreground text-sm'>{t.approvals.recordDeleted}</p>
                )}
              </section>
              <section className='space-y-3'>
                <h3 className='font-semibold'>{t.approvals.history}</h3>
                <ol className='ml-1.5 space-y-5 border-l pl-5'>
                  {data.history.map((item) => (
                    <li key={item.id} className='relative space-y-1.5 text-sm'>
                      <span
                        aria-hidden
                        className='bg-primary ring-popover absolute top-1.5 -left-[1.5625rem] size-2.5 rounded-full ring-4'
                      />
                      <div className='flex flex-wrap items-center justify-between gap-2'>
                        <span className='font-medium'>
                          {t.approvals.submittedAt}: {date(item.submittedAt)}
                        </span>
                        <ApprovalStatusBadge status={item.status} />
                      </div>
                      {item.note && (
                        <p className='text-muted-foreground wrap-anywhere'>{item.note}</p>
                      )}
                      {item.withdrawNote && (
                        <p className='text-muted-foreground wrap-anywhere'>
                          {t.approvals.withdrawReason}: {item.withdrawNote}
                        </p>
                      )}
                      {item.reviewedAt && (
                        <p className='text-muted-foreground text-xs'>
                          {t.approvals.reviewedAt}: {date(item.reviewedAt)}
                          {item.reviewerName && ` · ${item.reviewerName}`}
                        </p>
                      )}
                      {item.reason && (
                        <p className='text-destructive wrap-anywhere'>
                          {t.approvals.reason}: {item.reason}
                        </p>
                      )}
                    </li>
                  ))}
                </ol>
              </section>
            </>
          )}
        </div>
        {own && current.status === 'pending' && (
          <SheetFooter className='border-t p-5'>
            <Button variant='outline' onClick={onWithdraw}>
              <Icons.close aria-hidden className='size-4' />
              {t.approvals.withdraw}
            </Button>
          </SheetFooter>
        )}
        {!own && current.status === 'pending' && (
          <SheetFooter className='grid grid-cols-2 gap-3 border-t p-5'>
            {/* The office corrects a waiting product before deciding; its request stays. */}
            {current.type === 'product' && data?.record && (
              <Button variant='outline' className='col-span-2' onClick={() => setEditing(true)}>
                <Icons.edit aria-hidden className='size-4' />
                {t.common.update}
              </Button>
            )}
            <Button
              variant='outline'
              className='text-destructive'
              disabled={!data}
              onClick={onReject}
            >
              <Icons.close aria-hidden className='size-4' />
              {t.approvals.reject}
            </Button>
            <Button disabled={!data?.record || approving} onClick={onApprove}>
              <Icons.check aria-hidden className='size-4' />
              {t.approvals.approve}
            </Button>
          </SheetFooter>
        )}
      </SheetContent>
      {editing && data?.record && (
        <VarietyFormDialog
          variety={data.record as ReviewedVariety}
          manage
          onClose={() => setEditing(false)}
        />
      )}
    </Sheet>
  );
}
