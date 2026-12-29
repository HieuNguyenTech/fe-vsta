'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Icons } from '@/components/icons';
import { AlertModal } from '@/components/modal/alert-modal';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { FieldGroup } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { LoadingButton } from '@/components/ui/loading-button';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/features/auth/components/auth-provider';
import { PERMISSIONS } from '@/features/auth/permissions';
import { branchQueries } from '@/features/branches/api/queries';
import { toSearchText } from '@/features/branches/components/branches-table';
import { PROVINCES } from '@/features/landing/constants/provinces';
import { LOCALE_TAGS } from '@/i18n/config';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { interpolate } from '@/i18n/format';
import { ApiError } from '@/lib/api-client';
import { useAppForm } from '@/lib/form';
import { formatBytes } from '@/lib/utils';
import { memberMutations, memberQueries } from '../api/queries';
import type { Member, MemberStatus } from '../api/types';
import { getMemberSchema, type MemberFormValues } from '../schemas/member';
import { MemberRejectDialog } from './member-reject-dialog';
import { MemberStatusBadge } from './member-status-badge';

const FORM_ID = 'member-form';

/** Actions that send mail, close an account or remove data are confirmed first. */
type Confirmation = 'approve' | 'reject' | 'revoke' | 'resend' | 'delete' | 'deleteMember';

const defaultValues: MemberFormValues = {
  name: '',
  slug: '',
  taxCode: '',
  email: '',
  phone: '',
  province: '',
  field: '',
  introduction: '',
  joinedYear: undefined
};

function toFormValues(member: Member): MemberFormValues {
  return {
    name: member.name,
    slug: member.slug ?? '',
    taxCode: member.taxCode ?? '',
    email: member.email,
    phone: member.phone,
    province: member.province ?? '',
    field: member.field ?? '',
    introduction: member.introduction ?? '',
    joinedYear: member.joinedYear
  };
}

/**
 * The one dialog of members: adds one when `memberId` is left out, otherwise shows that member
 * read-only, with the actions on it, until editing is chosen.
 */
export function MemberDialog({ memberId, onClose }: { memberId?: string; onClose: () => void }) {
  const { t } = useDashboardI18n();
  const { data: member, error } = useQuery({
    ...memberQueries.detail(memberId ?? ''),
    enabled: memberId !== undefined
  });

  return (
    // Closing on an outside click would throw away what was written.
    <Dialog open onOpenChange={(open) => !open && onClose()} disablePointerDismissal>
      <DialogContent className='flex max-h-[90vh] flex-col sm:max-w-2xl'>
        {memberId === undefined || member ? (
          // The key resets the form when another member is opened.
          <MemberForm key={memberId} member={member} onClose={onClose} />
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>{t.members.detail}</DialogTitle>
              <DialogDescription>{t.common.loading}</DialogDescription>
            </DialogHeader>
            {error ? (
              <p role='alert' className='text-destructive text-sm'>
                {error.message}
              </p>
            ) : (
              <Spinner className='mx-auto' />
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

function MemberForm({ member, onClose }: { member?: Member; onClose: () => void }) {
  const { locale, t } = useDashboardI18n();
  const { can } = useAuth();
  const canManage = can(PERMISSIONS.memberManage);
  const [mode, setMode] = useState<'create' | 'edit' | 'view'>(member ? 'view' : 'create');
  const readOnly = mode === 'view';
  const isMember = member?.status === 'approved';
  // A refused application keeps what was sent: only the office's note can still change.
  const profileLocked = readOnly || member?.status === 'rejected';
  const queryClient = useQueryClient();
  const schema = getMemberSchema(t.validation);
  const [note, setNote] = useState(member?.note ?? '');
  const [chosen, setChosen] = useState(member?.branches ?? []);
  const [branchSearch, setBranchSearch] = useState('');
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const branches = useQuery({
    ...branchQueries.list(),
    enabled: !readOnly && isMember
  });
  // The saved ones stay choices while the list loads.
  const branchNames = new Set([
    ...(member?.branches ?? []),
    ...(branches.data?.map((item) => item.name) ?? [])
  ]);
  const wantedBranch = toSearchText(branchSearch.trim());
  const shownBranches = [...branchNames].filter((name) =>
    toSearchText(name).includes(wantedBranch)
  );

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

  const handlers = {
    // A conflict is an email or a phone number that already belongs to another member.
    onError: (error: Error) =>
      toast.error(
        error instanceof ApiError && error.status === 409
          ? /phone/i.test(error.message)
            ? t.members.duplicatePhone
            : t.members.duplicate
          : error.message
      ),
    onSettled: () => {
      setConfirmation(null);
      // A decision or a deletion changes how many members a branch has.
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: memberQueries.all() }),
        queryClient.invalidateQueries({ queryKey: branchQueries.all() })
      ]);
    }
  };
  const update = useMutation({
    ...memberMutations.update(),
    ...handlers,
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
      // A decision takes the record off the list it was opened from.
      onClose();
    }
  });
  const create = useMutation({
    ...memberMutations.create(),
    ...handlers,
    onSuccess: (saved) => {
      toast.success(t.members.created);
      announce(saved);
      onClose();
    }
  });
  const resend = useMutation({
    ...memberMutations.resendInvitation(),
    ...handlers,
    onSuccess: announce
  });
  const remove = useMutation({
    ...memberMutations.delete(),
    ...handlers,
    onSuccess: () => {
      toast.success(t.members.deleted);
      onClose();
    }
  });
  const busy = update.isPending || resend.isPending || remove.isPending;

  const form = useAppForm({
    defaultValues: member ? toFormValues(member) : defaultValues,
    validators: { onSubmit: schema },
    onSubmit: ({ value }) => {
      if (readOnly) return;
      // Parsing applies the trimming that the validator only checks.
      const values = schema.parse(value);
      if (member) {
        const { email, field, joinedYear, slug, ...profile } = values;
        const branchesChanged =
          chosen.length !== (member.branches ?? []).length ||
          chosen.some((name) => !member.branches?.includes(name));
        update.mutate({
          id: member.id,
          changes: {
            ...profile,
            slug: slug || undefined,
            // The backend is the source of truth for uniqueness and returns 409 on conflicts.
            email: email.toLowerCase() === member.email.toLowerCase() ? undefined : email,
            field: field || null,
            note,
            // Only when changed, so that saving the year never changes the branches.
            branches: isMember && branchesChanged ? chosen : undefined,
            joinedYear: isMember ? (joinedYear ?? null) : undefined
          }
        });
        return;
      }
      create.mutate({
        ...values,
        // The office only adds businesses here.
        applicantType: 'organization',
        // An empty field is left out.
        taxCode: values.taxCode || undefined,
        province: values.province || undefined,
        field: values.field || undefined,
        introduction: values.introduction || undefined
      });
    }
  });

  const setStatus = (status: MemberStatus) =>
    member && update.mutate({ id: member.id, changes: { status } });

  function confirm() {
    if (!member) return;
    if (confirmation === 'approve') setStatus('approved');
    else if (confirmation === 'resend') resend.mutate(member.id);
    else if (confirmation) remove.mutate(member.id);
  }

  // Withdrawing an approval refuses the application, which closes the account.
  const refusal = confirmation === 'reject' || confirmation === 'revoke' ? confirmation : null;

  const date = (value: string) => new Date(value).toLocaleString(LOCALE_TAGS[locale]);

  return (
    <>
      <DialogHeader>
        <DialogTitle>
          {mode === 'view'
            ? t.members.viewTitle
            : mode === 'edit'
              ? t.members.editTitle
              : t.members.add}
        </DialogTitle>
        <DialogDescription>
          {member
            ? `${member.name} · ${t.members.types[member.applicantType]}`
            : t.members.addDescription}
        </DialogDescription>
      </DialogHeader>

      <div className='-mx-4 flex min-h-0 flex-1 flex-col gap-6 overflow-auto px-4 py-1'>
        {member && (
          <div className='flex flex-wrap items-center gap-2'>
            <MemberStatusBadge status={member.status} />
            <span className='text-muted-foreground text-xs'>
              {t.members.createdAt}: {date(member.createdAt)}
              {member.approvedAt && ` · ${t.members.approvedAt}: ${date(member.approvedAt)}`}
            </span>
          </div>
        )}

        {member?.rejectionReason && (
          <section className='border-destructive/30 bg-destructive/5 flex flex-col gap-1 rounded-md border p-3 text-sm'>
            <h3 className='font-medium'>{t.members.rejectionReason}</h3>
            <p className='break-words whitespace-pre-line'>{member.rejectionReason}</p>
            {member.rejectionMailStatus && (
              <p className='text-muted-foreground text-xs'>
                {member.rejectionMailStatus === 'sent'
                  ? interpolate(t.members.rejectionSent, { email: member.email })
                  : member.rejectionMailStatus === 'failed'
                    ? t.members.rejectionFailed
                    : t.members.rejectionNotConfigured}
              </p>
            )}
          </section>
        )}

        <form
          id={FORM_ID}
          className='flex flex-col gap-6'
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            form.handleSubmit();
          }}
        >
          {/* A disabled fieldset disables every input, select and textarea inside it. */}
          <fieldset disabled={profileLocked} className='contents'>
            <FieldGroup>
              <div className='grid items-start gap-4 sm:grid-cols-2'>
                <form.AppField
                  name='name'
                  children={(field) => (
                    <field.TextField label={t.common.name} required maxLength={200} />
                  )}
                />
                {member && (
                  <form.AppField
                    name='slug'
                    children={(field) => (
                      <field.TextField
                        label='Slug'
                        placeholder='cong-ty-ten-viet-nam'
                        maxLength={200}
                        description='Đường dẫn SEO của hội viên.'
                      />
                    )}
                  />
                )}
                {member?.applicantType !== 'individual' && (
                  <form.AppField
                    name='taxCode'
                    children={(field) => (
                      <field.TextField label={t.members.taxCode} maxLength={20} />
                    )}
                  />
                )}
                <form.AppField
                  name='email'
                  children={(field) => (
                    <field.TextField
                      label={t.members.email}
                      type='email'
                      required
                      maxLength={254}
                    />
                  )}
                />
                <form.AppField
                  name='phone'
                  children={(field) => (
                    <field.TextField label={t.members.phone} type='tel' required maxLength={30} />
                  )}
                />
                <form.AppField
                  name='province'
                  children={(field) => (
                    <field.SelectField
                      label={t.members.province}
                      placeholder={t.common.none}
                      options={PROVINCES.map((province) => ({
                        value: province,
                        label: province
                      }))}
                    />
                  )}
                />
                <form.AppField
                  name='field'
                  children={(field) => (
                    <field.SelectField
                      label={t.members.field}
                      placeholder={t.common.none}
                      options={Object.entries(t.members.fields).map(([value, label]) => ({
                        value,
                        label
                      }))}
                    />
                  )}
                />
                {(!member || isMember) && (
                  <form.AppField
                    name='joinedYear'
                    children={(field) => (
                      <field.TextField
                        label={t.members.joinedYear}
                        type='number'
                        min={1900}
                        max={2100}
                      />
                    )}
                  />
                )}
              </div>
              <form.AppField
                name='introduction'
                children={(field) => (
                  <field.TextareaField label={t.members.introduction} maxLength={5000} />
                )}
              />
            </FieldGroup>
          </fieldset>

          {/* Sent with an application, and not changed by the office. */}
          {member?.representative && (
            <label className='flex flex-col gap-2 text-sm font-medium'>
              {t.members.representative}
              <Input disabled value={member.representative} />
            </label>
          )}
          {member?.position && (
            <label className='flex flex-col gap-2 text-sm font-medium'>
              {t.members.position}
              <Input disabled value={member.position} />
            </label>
          )}

          {isMember && (
            <div className='flex flex-col gap-2 text-sm'>
              <div className='flex items-center justify-between gap-2'>
                <h3 className='font-medium'>{t.members.branch}</h3>
                <span className='text-muted-foreground text-xs'>
                  {interpolate(t.members.branchSelected, { count: String(chosen.length) })}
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
                    disabled={readOnly}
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
                        // Not a native input: a disabled fieldset would not reach it.
                        disabled={readOnly}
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
          )}

          {member && (
            <label className='flex flex-col gap-2 text-sm font-medium'>
              {t.members.note}
              <Textarea
                value={note}
                maxLength={2000}
                disabled={readOnly}
                placeholder={t.members.notePlaceholder}
                onChange={(e) => setNote(e.target.value)}
              />
            </label>
          )}
        </form>

        {member && (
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
        )}

        {member?.account && (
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
            {canManage && member.account === 'created' && isMember && (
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
      </div>

      <DialogFooter className='flex-wrap'>
        {readOnly && canManage && member && (
          <div className='flex flex-wrap gap-2 sm:mr-auto'>
            {/* An application waiting for a decision can only be approved or refused. */}
            {(isMember || member.status === 'rejected') && (
              <Button
                variant='destructive'
                disabled={busy}
                onClick={() => setConfirmation(isMember ? 'deleteMember' : 'delete')}
              >
                <Icons.trash aria-hidden className='size-4' />
                {t.common.delete}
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
            {!isMember && (
              <Button disabled={busy} onClick={() => setConfirmation('approve')}>
                <Icons.check aria-hidden className='size-4' />
                {t.members.approve}
              </Button>
            )}
          </div>
        )}
        <Button variant='outline' onClick={onClose}>
          {readOnly ? t.members.close : t.common.cancel}
        </Button>
        {readOnly ? (
          canManage && (
            // Keyed apart from the submit button, so that switching does not submit the form.
            <Button key='edit' type='button' onClick={() => setMode('edit')}>
              <Icons.edit aria-hidden className='size-4' />
              {t.members.edit}
            </Button>
          )
        ) : (
          <LoadingButton
            key='submit'
            type='submit'
            form={FORM_ID}
            loading={create.isPending || update.isPending}
          >
            {member ? t.common.saveChanges : t.members.add}
          </LoadingButton>
        )}
      </DialogFooter>

      {member && refusal && (
        <MemberRejectDialog
          action={refusal}
          email={member.email}
          loading={busy}
          onClose={() => setConfirmation(null)}
          onConfirm={(rejectionReason) =>
            update.mutate({ id: member.id, changes: { status: 'rejected', rejectionReason } })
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
                email: member?.email ?? ''
              })
            : undefined
        }
      />
    </>
  );
}
