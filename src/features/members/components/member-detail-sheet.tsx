'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Icons } from '@/components/icons';
import { AlertModal } from '@/components/modal/alert-modal';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle
} from '@/components/ui/sheet';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/features/auth/components/auth-provider';
import { PERMISSIONS } from '@/features/auth/permissions';
import { branchQueries } from '@/features/branches/api/queries';
import { LOCALE_TAGS } from '@/i18n/config';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { interpolate } from '@/i18n/format';
import { formatBytes } from '@/lib/utils';
import { memberMutations, memberQueries } from '../api/queries';
import type { Member, MemberStatus } from '../api/types';
import { MemberStatusBadge } from './member-status-badge';

const onError = (error: Error) => toast.error(error.message);

/** Actions that send mail, close an account or remove data are confirmed first. */
type Confirmation = 'approve' | 'reject' | 'revoke' | 'resend' | 'delete' | 'deleteMember';

export function MemberDetailSheet({
  memberId,
  onClose
}: {
  memberId: string | null;
  onClose: () => void;
}) {
  const { t } = useDashboardI18n();
  const { data: member, error } = useQuery({
    ...memberQueries.detail(memberId ?? ''),
    enabled: memberId !== null
  });

  return (
    <Sheet open={memberId !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className='flex w-full flex-col sm:max-w-xl'>
        <SheetHeader>
          <SheetTitle>{member?.name ?? t.members.detail}</SheetTitle>
          <SheetDescription>
            {member ? t.members.types[member.applicantType] : t.common.loading}
          </SheetDescription>
        </SheetHeader>
        {error && (
          <p role='alert' className='text-destructive px-4 text-sm'>
            {error.message}
          </p>
        )}
        {member ? (
          // The key resets the note when another member is opened.
          <MemberDetail key={member.id} member={member} onGone={onClose} />
        ) : (
          !error && <Spinner className='mx-auto' />
        )}
      </SheetContent>
    </Sheet>
  );
}

function MemberDetail({
  member,
  onGone
}: {
  member: Member;
  /** After a decision or a deletion, which take the record off the list it was opened from. */
  onGone: () => void;
}) {
  const { locale, t } = useDashboardI18n();
  const isMember = member.status === 'approved';
  const { can } = useAuth();
  const canManage = can(PERMISSIONS.memberManage);
  const queryClient = useQueryClient();
  const [note, setNote] = useState(member.note ?? '');
  const [branch, setBranch] = useState(member.branch ?? '');
  const [joinedYear, setJoinedYear] = useState(member.joinedYear?.toString() ?? '');
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const branches = useQuery({
    ...branchQueries.list(),
    enabled: canManage && isMember
  });
  // The saved one stays a choice while the list loads.
  const branchNames = new Set(branches.data?.map((item) => item.name));
  if (member.branch) branchNames.add(member.branch);
  const branchItems = [
    { value: null, label: t.common.none },
    ...[...branchNames].map((name) => ({ value: name, label: name }))
  ];

  const settle = () => {
    setConfirmation(null);
    // A decision or a deletion changes how many members a branch has.
    return Promise.all([
      queryClient.invalidateQueries({ queryKey: memberQueries.all() }),
      queryClient.invalidateQueries({ queryKey: branchQueries.all() })
    ]);
  };

  /** Says what happened to the account, which the office may need to act on. */
  function announce(saved: Member) {
    if (saved.account === 'existing') toast.warning(t.members.accountExists);
    else if (saved.invitationStatus === 'sent')
      toast.success(interpolate(t.members.invitationSent, { email: saved.email }));
    else if (saved.invitationStatus === 'failed') toast.error(t.members.invitationFailed);
    else toast.warning(t.members.mailNotConfigured);
  }

  const update = useMutation({
    ...memberMutations.update(),
    onSuccess: (saved, { changes }) => {
      if (changes.status === 'approved') {
        toast.success(t.members.approved);
        announce(saved);
      } else {
        toast.success(changes.status === 'rejected' ? t.members.rejected : t.members.saved);
      }
      if (changes.status) onGone();
    },
    onError,
    onSettled: settle
  });
  const resend = useMutation({
    ...memberMutations.resendInvitation(),
    onSuccess: announce,
    onError,
    onSettled: settle
  });
  const remove = useMutation({
    ...memberMutations.delete(),
    onSuccess: () => {
      toast.success(t.members.deleted);
      onGone();
    },
    onError,
    onSettled: settle
  });
  const busy = update.isPending || resend.isPending || remove.isPending;
  const setStatus = (status: MemberStatus) => update.mutate({ id: member.id, changes: { status } });

  function confirm() {
    if (confirmation === 'approve') setStatus('approved');
    // Withdrawing an approval refuses the application, which closes the account.
    else if (confirmation === 'reject' || confirmation === 'revoke') setStatus('rejected');
    else if (confirmation === 'resend') resend.mutate(member.id);
    else if (confirmation) remove.mutate(member.id);
  }

  const date = (value: string) => new Date(value).toLocaleString(LOCALE_TAGS[locale]);
  const details: [string, string | undefined][] = [
    [t.members.taxCode, member.taxCode],
    [t.members.representative, member.representative],
    [t.members.position, member.position],
    [t.members.email, member.email],
    [t.members.phone, member.phone],
    [t.members.province, member.province],
    [t.members.field, member.field && t.members.fields[member.field]],
    [t.members.introduction, member.introduction],
    [t.members.createdAt, date(member.createdAt)],
    [t.members.approvedAt, member.approvedAt && date(member.approvedAt)]
  ];

  return (
    <>
      <div className='flex flex-1 flex-col gap-6 overflow-y-auto px-4'>
        <MemberStatusBadge status={member.status} />

        <dl className='grid gap-x-4 gap-y-3 text-sm sm:grid-cols-[160px_minmax(0,1fr)]'>
          {details
            .filter(([, value]) => value)
            .map(([label, value]) => (
              <div key={label} className='contents'>
                <dt className='text-muted-foreground'>{label}</dt>
                <dd className='break-words whitespace-pre-line'>{value}</dd>
              </div>
            ))}
        </dl>

        <section className='flex flex-col gap-2'>
          <h3 className='text-sm font-medium'>{t.members.attachments}</h3>
          <ul className='flex flex-col gap-2'>
            {member.attachments.map((attachment) => (
              <li key={attachment.id}>
                {/* Served through this app, which adds the session of the signed-in user. */}
                <a
                  href={`/api/backend${attachment.url}?inline=1`}
                  target='_blank'
                  rel='noopener noreferrer'
                  className='hover:bg-muted flex items-center gap-2 rounded-md border px-3 py-2 text-sm'
                >
                  <Icons.post aria-hidden className='size-4 shrink-0' />
                  <span className='min-w-0 flex-1 truncate'>{attachment.originalName}</span>
                  <span className='text-muted-foreground text-xs'>
                    {formatBytes(attachment.size)}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </section>

        {member.account && (
          <section className='flex flex-col gap-2 rounded-md border p-3 text-sm'>
            <h3 className='font-medium'>{t.members.account}</h3>
            <p className='text-muted-foreground'>
              {member.account === 'existing'
                ? t.members.accountExists
                : member.invitationStatus === 'sent' && member.invitationSentAt
                  ? interpolate(t.members.invitationSentAt, {
                      date: date(member.invitationSentAt)
                    })
                  : member.invitationStatus === 'failed'
                    ? t.members.invitationFailed
                    : t.members.mailNotConfigured}
            </p>
            {canManage && member.account === 'created' && member.status === 'approved' && (
              <Button
                variant='outline'
                size='sm'
                className='w-fit'
                disabled={busy}
                onClick={() => setConfirmation('resend')}
              >
                <Icons.mail aria-hidden className='size-4' />
                {t.members.resend}
              </Button>
            )}
          </section>
        )}

        {canManage && isMember && (
          <section className='grid gap-3 sm:grid-cols-[minmax(0,1fr)_130px]'>
            <div className='flex flex-col gap-2 text-sm font-medium'>
              <span aria-hidden>{t.members.branch}</span>
              <Select
                items={branchItems}
                value={branch || null}
                onValueChange={(next) => setBranch(next ?? '')}
              >
                <SelectTrigger
                  aria-label={t.members.branch}
                  className='w-full px-3 font-normal data-[size=default]:h-11'
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {branchItems.map((item) => (
                      <SelectItem key={item.value ?? ''} value={item.value}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
              {branches.error && (
                <span role='alert' className='text-destructive font-normal'>
                  {branches.error.message}
                </span>
              )}
            </div>
            <label className='flex flex-col gap-2 text-sm font-medium'>
              {t.members.joinedYear}
              <Input
                type='number'
                min={1900}
                max={2100}
                value={joinedYear}
                onChange={(e) => setJoinedYear(e.target.value)}
              />
            </label>
            <Button
              variant='outline'
              size='sm'
              className='w-fit'
              disabled={
                busy ||
                (branch === (member.branch ?? '') &&
                  joinedYear === (member.joinedYear?.toString() ?? ''))
              }
              onClick={() =>
                update.mutate({
                  id: member.id,
                  changes: {
                    // Only when changed, so that saving the year never moves the member.
                    branch: branch === (member.branch ?? '') ? undefined : branch,
                    joinedYear: joinedYear ? Number(joinedYear) : null
                  }
                })
              }
            >
              {t.common.saveChanges}
            </Button>
          </section>
        )}

        <section className='flex flex-col gap-2'>
          <label htmlFor='member-note' className='text-sm font-medium'>
            {t.members.note}
          </label>
          <Textarea
            id='member-note'
            value={note}
            maxLength={2000}
            readOnly={!canManage}
            placeholder={t.members.notePlaceholder}
            onChange={(e) => setNote(e.target.value)}
          />
          {canManage && (
            <Button
              variant='outline'
              size='sm'
              className='w-fit'
              disabled={busy || note.trim() === (member.note ?? '')}
              onClick={() => update.mutate({ id: member.id, changes: { note } })}
            >
              {t.members.saveNote}
            </Button>
          )}
        </section>
      </div>

      {canManage && (
        <SheetFooter className='flex-row flex-wrap border-t'>
          {!isMember && (
            <Button disabled={busy} onClick={() => setConfirmation('approve')}>
              <Icons.check aria-hidden className='size-4' />
              {t.members.approve}
            </Button>
          )}
          {member.status !== 'rejected' && (
            <Button
              variant='outline'
              disabled={busy}
              onClick={() => setConfirmation(isMember ? 'revoke' : 'reject')}
            >
              {isMember ? t.members.revoke : t.members.reject}
            </Button>
          )}
          {/* An application waiting for a decision can only be approved or refused. */}
          {(isMember || member.status === 'rejected') && (
            <Button
              variant='destructive'
              className='ml-auto'
              disabled={busy}
              onClick={() => setConfirmation(isMember ? 'deleteMember' : 'delete')}
            >
              <Icons.trash aria-hidden className='size-4' />
              {t.common.delete}
            </Button>
          )}
        </SheetFooter>
      )}

      <AlertModal
        isOpen={confirmation !== null}
        onClose={() => setConfirmation(null)}
        onConfirm={confirm}
        loading={busy}
        tone={confirmation === 'approve' || confirmation === 'resend' ? 'primary' : 'destructive'}
        confirmLabel={confirmation ? t.members.confirm[confirmation].action : undefined}
        title={confirmation ? t.members.confirm[confirmation].title : undefined}
        description={
          confirmation
            ? interpolate(t.members.confirm[confirmation].description, {
                email: member.email
              })
            : undefined
        }
      />
    </>
  );
}
