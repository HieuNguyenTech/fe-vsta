'use client';

import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Icons } from '@/components/icons';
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
import { useAuth } from '@/features/auth/components/auth-provider';
import { PERMISSIONS } from '@/features/auth/permissions';
import { memberQueries } from '@/features/members/api/queries';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { ApiError } from '@/lib/api-client';
import { useAppForm } from '@/lib/form';
import { branchMutations, branchQueries } from '../api/queries';
import { BRANCH_STATUSES, MAX_BRANCH_DEPUTIES, type Branch } from '../api/types';
import { getBranchSchema } from '../schemas/branch';
import { branchFormDefaults, toBranchPayload } from './branch-form-values';
import { OfficersEditor } from './officers-editor';

export function BranchFormDialog({
  branch,
  open,
  onOpenChange
}: {
  branch?: Branch;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const isEdit = !!branch;
  const queryClient = useQueryClient();
  const { t } = useDashboardI18n();
  const schema = getBranchSchema(t.validation);

  const handlers = {
    onSuccess: () => {
      toast.success(isEdit ? t.branches.updated : t.branches.created);
      onOpenChange(false);
    },
    // The only conflict of a save is a name that is taken.
    onError: (error: Error) =>
      toast.error(
        error instanceof ApiError && error.status === 409 ? t.branches.duplicate : error.message
      ),
    // A new name shows on the members too.
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: branchQueries.all() }),
        queryClient.invalidateQueries({ queryKey: memberQueries.all() })
      ])
  };
  const createMutation = useMutation({ ...branchMutations.create(), ...handlers });
  const updateMutation = useMutation({ ...branchMutations.update(), ...handlers });

  const form = useAppForm({
    defaultValues: branchFormDefaults(branch),
    validators: { onSubmit: schema },
    onSubmit: ({ value }) => {
      // Parsing applies the trimming that the validator only checks.
      const values = toBranchPayload(schema.parse(value));
      if (branch) updateMutation.mutate({ id: branch.id, values });
      else createMutation.mutate(values);
    }
  });

  const isPending = createMutation.isPending || updateMutation.isPending;
  const formId = `branch-form-${branch?.id ?? 'new'}`;

  return (
    // Closing on an outside click would throw away what was written.
    <Dialog open={open} onOpenChange={onOpenChange} disablePointerDismissal>
      <DialogContent className='flex max-h-[90vh] flex-col sm:max-w-3xl'>
        <DialogHeader>
          <DialogTitle>{isEdit ? t.branches.editTitle : t.branches.add}</DialogTitle>
          <DialogDescription>{t.branches.dialogDescription}</DialogDescription>
        </DialogHeader>

        <div className='-mx-4 min-h-0 flex-1 overflow-auto px-4'>
          <form
            id={formId}
            className='py-1'
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              form.handleSubmit();
            }}
          >
            <FieldGroup>
              <div className='grid items-start gap-4 sm:grid-cols-[minmax(0,1fr)_14rem]'>
                <form.AppField
                  name='name'
                  children={(field) => (
                    <field.TextField label={t.branches.name} required maxLength={150} />
                  )}
                />
                <form.AppField
                  name='status'
                  children={(field) => (
                    <field.SelectField
                      label={t.branches.status}
                      required
                      options={BRANCH_STATUSES.map((status) => ({
                        value: status,
                        label: t.branches.statuses[status]
                      }))}
                    />
                  )}
                />
              </div>
              <div className='grid items-start gap-4 sm:grid-cols-2'>
                <form.AppField
                  name='phone'
                  children={(field) => (
                    <field.TextField label={t.members.phone} type='tel' maxLength={30} />
                  )}
                />
                <form.AppField
                  name='email'
                  children={(field) => (
                    <field.TextField label={t.members.email} type='email' maxLength={254} />
                  )}
                />
              </div>
              <form.AppField
                name='scope'
                children={(field) => (
                  <field.TextareaField
                    label={t.branches.scope}
                    placeholder={t.branches.scopePlaceholder}
                    maxLength={2000}
                  />
                )}
              />
              <OfficersEditor form={form} name='leader' title={t.branches.leader} max={1} />
              <OfficersEditor
                form={form}
                name='deputies'
                title={t.branches.deputies}
                max={MAX_BRANCH_DEPUTIES}
              />
              <form.AppField
                name='description'
                children={(field) => (
                  <field.TextareaField label={t.common.description} maxLength={2000} />
                )}
              />
            </FieldGroup>
          </form>
        </div>

        <DialogFooter>
          <Button type='button' variant='outline' onClick={() => onOpenChange(false)}>
            {t.common.cancel}
          </Button>
          <LoadingButton loading={isPending} type='submit' form={formId}>
            {isEdit ? t.common.saveChanges : t.branches.add}
          </LoadingButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function BranchFormDialogTrigger() {
  const [open, setOpen] = useState(false);
  const { can } = useAuth();
  const { t } = useDashboardI18n();
  if (!can(PERMISSIONS.memberManage)) return null;

  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Icons.add aria-hidden className='mr-2 h-4 w-4' /> {t.branches.add}
      </Button>
      {/* Mounted on demand, so every new form starts empty. */}
      {open && <BranchFormDialog open={open} onOpenChange={setOpen} />}
    </>
  );
}
