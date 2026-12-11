'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Icons } from '@/components/icons';
import { AlertModal } from '@/components/modal/alert-modal';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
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
import { toSearchText } from '@/features/branches/components/branches-table';
import { LOCALE_TAGS } from '@/i18n/config';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { interpolate } from '@/i18n/format';
import { formatBytes } from '@/lib/utils';
import { memberMutations, memberQueries } from '../api/queries';
import type { Member, MemberStatus } from '../api/types';
import { MemberFormDialog } from './member-form-dialog';
import { MemberRejectDialog } from './member-reject-dialog';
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
  // An application waiting for a decision can be corrected too, such as a mistyped email.
  const canEdit = canManage && member.status !== 'rejected';
  const queryClient = useQueryClient();
  const [note, setNote] = useState(member.note ?? '');
  const [chosen, setChosen] = useState(member.branches ?? []);
  const [branchSearch, setBranchSearch] = useState('');
  const [formMode, setFormMode] = useState<'edit' | 'view' | null>(null);
  const [joinedYear, setJoinedYear] = useState(member.joinedYear?.toString() ?? '');
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const branches = useQuery({
    ...branchQueries.list(),
    enabled: canManage && isMember
  });
  // The saved ones stay choices while the list loads.
  const branchNames = new Set([
    ...(member.branches ?? []),
    ...(branches.data?.map((item) => item.name) ?? [])
  ]);
  const wantedBranch = toSearchText(branchSearch.trim());
  const shownBranches = [...branchNames].filter((name) =>
    toSearchText(name).includes(wantedBranch)
  );
  const branchesChanged =
    chosen.length !== (member.branches ?? []).length ||
    chosen.some((name) => !member.branches?.includes(name));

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
    else if (saved.invitationStatus === 'default_password')
      toast.success(t.members.defaultPassword);
    else if (saved.invitationStatus === 'failed') toast.error(t.members.invitationFailed);
    else toast.warning(t.members.mailNotConfigured);
  }

  const update = useMutation({
    ...memberMutations.update(),
    onSuccess: (saved, { changes }) => {
      if (changes.status === 'approved') {
        toast.success(t.members.approved);
        announce(saved);
      } else if (changes.status === 'rejected') {
        toast.success(t.members.rejected);
        if (saved.rejectionMailStatus === 'sent')
          toast.success(interpolate(t.members.rejectionSent, { email: saved.email }));
        else if (saved.rejectionMailStatus === 'failed') toast.error(t.members.rejectionFailed);
        else toast.warning(t.members.rejectionNotConfigured);
      } else {
        toast.success(t.members.saved);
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
    else if (confirmation === 'resend') resend.mutate(member.id);
    else if (confirmation) remove.mutate(member.id);
  }

  // Withdrawing an approval refuses the application, which closes the account.
  const refusal = confirmation === 'reject' || confirmation === 'revoke' ? confirmation : null;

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
        <div className='flex items-center justify-between gap-2'>
          <MemberStatusBadge status={member.status} />
          <div className='flex gap-2'>
            <Button variant='outline' size='sm' onClick={() => setFormMode('view')}>
              {t.members.view}
            </Button>
            {canEdit && (
              <Button variant='outline' size='sm' onClick={() => setFormMode('edit')}>
                <Icons.edit aria-hidden className='size-4' />
                {t.members.edit}
              </Button>
            )}
          </div>
        </div>
        {member.rejectionReason && (
          <section className='border-destructive/30 bg-destructive/5 flex flex-col gap-1 rounded-md border p-3 text-sm'>
            <h3 className='font-medium'>{t.members.rejectionReason}</h3>
            <p className='break-words whitespace-pre-line'>{member.rejectionReason}</p>
            {member.rejectionMailStatus && (
              <p className='text-muted-foreground text-xs'>
                {member.rejectionMailStatus === 'sent'
                  ? interpolate(t.members.rejectionSent, {
                      email: member.email
                    })
                  : member.rejectionMailStatus === 'failed'
                    ? t.members.rejectionFailed
                    : t.members.rejectionNotConfigured}
              </p>
            )}
          </section>
        )}
        {/* Mounted on demand, so the form starts from the latest data. */}
        {formMode && (
          <MemberFormDialog
            member={member}
            mode={formMode}
            canEdit={canEdit}
            onClose={() => setFormMode(null)}
          />
        )}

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
                : member.invitationStatus === 'default_password'
                  ? t.members.defaultPassword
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
          <section className='flex flex-col gap-3'>
            <div className='flex flex-col gap-2 text-sm'>
              <div className='flex items-center justify-between gap-2'>
                <h3 className='font-medium'>{t.members.branch}</h3>
                <span className='text-muted-foreground text-xs'>
                  {interpolate(t.members.branchSelected, {
                    count: String(chosen.length)
                  })}
                </span>
              </div>
              <div className='overflow-hidden rounded-md border'>
                <div className='relative border-b'>
                  <Icons.search
                    aria-hidden
                    className='text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2'
                  />
                  <Input
                    type='search'
                    aria-label={t.members.searchBranch}
                    placeholder={t.members.searchBranch}
                    className='rounded-none border-0 pl-9 shadow-none'
                    value={branchSearch}
                    onChange={(e) => setBranchSearch(e.target.value)}
                  />
                </div>
                <div
                  role='group'
                  aria-label={t.members.branch}
                  className='flex max-h-56 flex-col overflow-y-auto p-1'
                >
                  {shownBranches.length === 0 && (
                    <span className='text-muted-foreground px-2 py-3 text-center'>
                      {wantedBranch ? t.table.noResults : t.common.none}
                    </span>
                  )}
                  {shownBranches.map((name) => (
                    <label
                      key={name}
                      className='hover:bg-muted flex cursor-pointer items-center gap-2 rounded-sm px-2 py-2'
                    >
                      <Checkbox
                        checked={chosen.includes(name)}
                        onCheckedChange={(next) =>
                          setChosen((names) =>
                            next === true ? [...names, name] : names.filter((item) => item !== name)
                          )
                        }
                      />
                      {name}
                    </label>
                  ))}
                </div>
              </div>
              {branches.error && (
                <span role='alert' className='text-destructive'>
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
                busy || (!branchesChanged && joinedYear === (member.joinedYear?.toString() ?? ''))
              }
              onClick={() =>
                update.mutate({
                  id: member.id,
                  changes: {
                    // Only when changed, so that saving the year never changes the branches.
                    branches: branchesChanged ? chosen : undefined,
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

      {refusal && (
        <MemberRejectDialog
          action={refusal}
          email={member.email}
          loading={busy}
          onClose={() => setConfirmation(null)}
          onConfirm={(rejectionReason) =>
            update.mutate({
              id: member.id,
              changes: { status: 'rejected', rejectionReason }
            })
          }
        />
      )}

      <AlertModal
        isOpen={confirmation !== null && !refusal}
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
