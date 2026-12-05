'use client';

import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { FieldGroup } from '@/components/ui/field';
import { LoadingButton } from '@/components/ui/loading-button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/features/auth/components/auth-provider';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { useAppForm } from '@/lib/form';
import { accountMutations } from '../api/queries';
import { getPasswordSchema, getProfileSchema } from '../schemas';

interface AccountDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AccountDialog({ open, onOpenChange }: AccountDialogProps) {
  const { t } = useDashboardI18n();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='max-h-[90dvh] overflow-y-auto sm:max-w-md'>
        <DialogHeader>
          <DialogTitle>{t.account.title}</DialogTitle>
          <DialogDescription>{t.account.description}</DialogDescription>
        </DialogHeader>
        <Tabs defaultValue='profile'>
          <TabsList className='w-full'>
            <TabsTrigger value='profile'>{t.account.profileTab}</TabsTrigger>
            <TabsTrigger value='password'>{t.account.passwordTab}</TabsTrigger>
          </TabsList>
          <TabsContent value='profile'>
            <ProfileForm onSaved={() => onOpenChange(false)} />
          </TabsContent>
          <TabsContent value='password'>
            <PasswordForm />
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}

function ProfileForm({ onSaved }: { onSaved: () => void }) {
  const { user } = useAuth();
  const { t } = useDashboardI18n();
  const router = useRouter();
  const mutation = useMutation({
    ...accountMutations.updateProfile(),
    onSuccess: () => {
      toast.success(t.account.profileSaved);
      // The signed-in user comes from the server layout.
      router.refresh();
      onSaved();
    },
    onError: (error: Error) => toast.error(error.message)
  });
  const form = useAppForm({
    defaultValues: { name: user.name, phone: user.phone ?? '' },
    validators: { onSubmit: getProfileSchema(t) },
    onSubmit: ({ value }) => mutation.mutate({ name: value.name.trim(), phone: value.phone.trim() })
  });

  return (
    <form
      className='space-y-4 pt-2'
      onSubmit={(e) => {
        e.preventDefault();
        form.handleSubmit();
      }}
    >
      <FieldGroup>
        <p className='text-muted-foreground text-sm break-all'>
          {t.account.email}: {user.email}
        </p>
        <form.AppField
          name='name'
          children={(field) => (
            <field.TextField label={t.common.name} autoComplete='name' required />
          )}
        />
        <form.AppField
          name='phone'
          children={(field) => (
            <field.TextField label={t.account.phone} type='tel' autoComplete='tel' />
          )}
        />
      </FieldGroup>
      <LoadingButton loading={mutation.isPending} type='submit' className='w-full'>
        {t.common.saveChanges}
      </LoadingButton>
    </form>
  );
}

function PasswordForm() {
  const { t } = useDashboardI18n();
  const mutation = useMutation({
    ...accountMutations.changePassword(),
    onSuccess: async () => {
      toast.success(t.account.passwordChanged);
      // The backend ended every session: clear the cookies and sign in again.
      await fetch('/api/auth/logout', { method: 'POST' }).catch(() => null);
      window.location.assign('/login');
    },
    onError: (error: Error) =>
      toast.error(
        error.message === 'Current password is incorrect'
          ? t.account.currentPasswordWrong
          : error.message
      )
  });
  const form = useAppForm({
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
    validators: { onSubmit: getPasswordSchema(t) },
    onSubmit: ({ value }) =>
      mutation.mutate({
        currentPassword: value.currentPassword,
        newPassword: value.newPassword
      })
  });

  return (
    <form
      className='space-y-4 pt-2'
      onSubmit={(e) => {
        e.preventDefault();
        form.handleSubmit();
      }}
    >
      <FieldGroup>
        <form.AppField
          name='currentPassword'
          children={(field) => (
            <field.TextField
              label={t.account.currentPassword}
              type='password'
              autoComplete='current-password'
              required
            />
          )}
        />
        <form.AppField
          name='newPassword'
          children={(field) => (
            <field.TextField
              label={t.account.newPassword}
              type='password'
              autoComplete='new-password'
              description={t.account.passwordHint}
              required
            />
          )}
        />
        <form.AppField
          name='confirmPassword'
          children={(field) => (
            <field.TextField
              label={t.account.confirmPassword}
              type='password'
              autoComplete='new-password'
              required
            />
          )}
        />
      </FieldGroup>
      <LoadingButton loading={mutation.isPending} type='submit' className='w-full'>
        {t.account.passwordSubmit}
      </LoadingButton>
    </form>
  );
}
