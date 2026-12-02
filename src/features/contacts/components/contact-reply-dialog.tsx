'use client';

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
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { interpolate } from '@/i18n/format';
import { ApiError } from '@/lib/api-client';
import { useAppForm } from '@/lib/form';
import { contactMutations, contactQueries } from '../api/queries';
import { CONTACT_STATUSES, type Contact, type ContactStatus } from '../api/types';
import { getReplySchema, MAX_REPLY_MESSAGE, MAX_REPLY_SUBJECT } from '../schemas/reply';

/** Writes an email to the sender of a request. Mount it only while it is open. */
export function ContactReplyDialog({
  contact,
  onClose
}: {
  contact: Contact;
  onClose: () => void;
}) {
  const { t } = useDashboardI18n();
  const queryClient = useQueryClient();
  const template = interpolate(t.contacts.replyTemplate, { name: contact.name });
  const schema = getReplySchema(t.contacts, template);

  const reply = useMutation({
    ...contactMutations.reply(),
    onSuccess: () => {
      toast.success(interpolate(t.contacts.replySent, { email: contact.email }));
      onClose();
    },
    // The dialog stays open, so that nothing written is lost.
    onError: (error) => {
      const status = error instanceof ApiError ? error.status : undefined;
      if (status === 409) toast.error(t.contacts.mailNotConfigured);
      else if (status === 502) toast.error(t.contacts.sendFailed);
      else toast.error(error.message);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: contactQueries.all() })
  });

  const form = useAppForm({
    defaultValues: {
      subject: interpolate(t.contacts.replySubject, { subject: contact.subject }).slice(
        0,
        MAX_REPLY_SUBJECT
      ),
      message: template,
      status: 'resolved' as ContactStatus
    },
    validators: { onSubmit: schema },
    onSubmit: ({ value }) => {
      // Pressing Enter again must not send the mail twice.
      if (reply.isPending) return;
      // Parsing applies the trimming that the validator only checks.
      reply.mutate({ id: contact.id, reply: schema.parse(value) });
    }
  });

  const formId = `contact-reply-${contact.id}`;

  return (
    // Closing on an outside click would throw away what was written.
    <Dialog open onOpenChange={(open) => !open && onClose()} disablePointerDismissal>
      <DialogContent className='flex max-h-[90vh] flex-col sm:max-w-2xl'>
        <DialogHeader>
          <DialogTitle>{t.contacts.replyTitle}</DialogTitle>
          <DialogDescription className='wrap-anywhere'>
            {interpolate(t.contacts.replyDescription, {
              name: contact.name,
              email: contact.email
            })}
          </DialogDescription>
        </DialogHeader>

        <div className='-mx-4 min-h-0 flex-1 overflow-auto px-4'>
          <div className='flex flex-col gap-4 py-1'>
            <figure className='bg-muted/50 flex flex-col gap-1 rounded-md border p-3 text-sm'>
              <figcaption className='font-medium wrap-anywhere'>{contact.subject}</figcaption>
              <blockquote className='text-muted-foreground max-h-32 overflow-y-auto wrap-anywhere whitespace-pre-line'>
                {contact.message}
              </blockquote>
            </figure>
            <form
              id={formId}
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                form.handleSubmit();
              }}
            >
              <FieldGroup>
                <form.AppField
                  name='subject'
                  children={(field) => (
                    <field.TextField
                      label={t.contacts.subject}
                      required
                      maxLength={MAX_REPLY_SUBJECT}
                    />
                  )}
                />
                <form.AppField
                  name='message'
                  children={(field) => (
                    <field.TextareaField
                      label={t.contacts.replyMessage}
                      required
                      rows={9}
                      maxLength={MAX_REPLY_MESSAGE}
                    />
                  )}
                />
                <form.Field
                  name='status'
                  children={(field) => (
                    <div
                      role='group'
                      aria-label={t.contacts.statusAfterReply}
                      className='flex flex-col gap-2'
                    >
                      <span aria-hidden className='text-sm font-medium'>
                        {t.contacts.statusAfterReply}
                      </span>
                      <div className='flex flex-wrap gap-2'>
                        {CONTACT_STATUSES.map((status) => (
                          <Button
                            key={status}
                            type='button'
                            size='sm'
                            variant={field.state.value === status ? 'default' : 'outline'}
                            aria-pressed={field.state.value === status}
                            onClick={() => field.handleChange(status)}
                          >
                            {t.contacts.statuses[status]}
                          </Button>
                        ))}
                      </div>
                    </div>
                  )}
                />
              </FieldGroup>
            </form>
          </div>
        </div>

        <DialogFooter>
          <Button type='button' variant='outline' onClick={onClose}>
            {t.common.cancel}
          </Button>
          <LoadingButton loading={reply.isPending} type='submit' form={formId}>
            <Icons.send aria-hidden className='size-4' />
            {t.contacts.send}
          </LoadingButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
