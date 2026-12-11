'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { FieldGroup } from '@/components/ui/field';
import { LoadingButton } from '@/components/ui/loading-button';
import { branchQueries } from '@/features/branches/api/queries';
import { PROVINCES } from '@/features/landing/constants/provinces';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { interpolate } from '@/i18n/format';
import { ApiError } from '@/lib/api-client';
import { useAppForm } from '@/lib/form';
import { memberMutations, memberQueries } from '../api/queries';
import type { Member } from '../api/types';
import { getMemberSchema, type MemberFormValues } from '../schemas/member';

const FORM_ID = 'member-form';

const defaultValues: MemberFormValues = {
  name: '',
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
    taxCode: member.taxCode ?? '',
    email: member.email,
    phone: member.phone,
    province: member.province ?? '',
    field: member.field ?? '',
    introduction: member.introduction ?? '',
    // Edited in the details of the member, next to the branches.
    joinedYear: undefined
  };
}

/** Adds a member, or edits the details of `member`. */
export function MemberFormDialog({ member, onClose }: { member?: Member; onClose: () => void }) {
  const { t } = useDashboardI18n();
  const queryClient = useQueryClient();
  const schema = getMemberSchema(t.validation);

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
    // The only conflict is an email that already belongs to a member.
    onError: (error: Error) =>
      toast.error(
        error instanceof ApiError && error.status === 409 ? t.members.duplicate : error.message
      ),
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: memberQueries.all() }),
        queryClient.invalidateQueries({ queryKey: branchQueries.all() })
      ])
  };
  const update = useMutation({
    ...memberMutations.update(),
    ...handlers,
    onSuccess: () => {
      toast.success(t.members.saved);
      onClose();
    }
  });
  const create = useMutation({
    ...memberMutations.create(),
    onSuccess: (saved) => {
      toast.success(t.members.created);
      announce(saved);
      onClose();
    },
    ...handlers
  });

  const form = useAppForm({
    defaultValues: member ? toFormValues(member) : defaultValues,
    validators: { onSubmit: schema },
    onSubmit: ({ value }) => {
      // Parsing applies the trimming that the validator only checks.
      const values = schema.parse(value);
      if (member) {
        const { email, field, joinedYear: _, ...details } = values;
        update.mutate({
          id: member.id,
          changes: {
            ...details,
            // Sent only when changed: an account keeps its email.
            email: email.toLowerCase() === member.email ? undefined : email,
            field: field || null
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

  return (
    // Closing on an outside click would throw away what was written.
    <Dialog open onOpenChange={(open) => !open && onClose()} disablePointerDismissal>
      <DialogContent className='flex max-h-[90vh] flex-col sm:max-w-2xl'>
        <DialogHeader>
          <DialogTitle>{member ? t.members.editTitle : t.members.add}</DialogTitle>
          <DialogDescription>{member ? member.name : t.members.addDescription}</DialogDescription>
        </DialogHeader>

        <div className='-mx-4 min-h-0 flex-1 overflow-auto px-4'>
          <form
            id={FORM_ID}
            className='py-1'
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              form.handleSubmit();
            }}
          >
            <FieldGroup>
              <div className='grid items-start gap-4 sm:grid-cols-2'>
                <form.AppField
                  name='name'
                  children={(field) => (
                    <field.TextField label={t.common.name} required maxLength={200} />
                  )}
                />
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
                      disabled={member?.account === 'created'}
                      description={
                        member?.account === 'created' ? t.members.emailLocked : undefined
                      }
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
                      options={PROVINCES.map((province) => ({ value: province, label: province }))}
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
                {!member && (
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
          </form>
        </div>

        <DialogFooter>
          <Button variant='outline' onClick={onClose}>
            {t.common.cancel}
          </Button>
          <LoadingButton
            type='submit'
            form={FORM_ID}
            loading={create.isPending || update.isPending}
          >
            {member ? t.common.saveChanges : t.members.add}
          </LoadingButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
