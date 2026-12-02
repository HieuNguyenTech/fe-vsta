'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { LoadingButton } from '@/components/ui/loading-button';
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
import { LOCALE_TAGS } from '@/i18n/config';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { interpolate } from '@/i18n/format';
import { contactMutations, contactQueries } from '../api/queries';
import type { Contact } from '../api/types';
import { formatDateTime } from '../utils';
import { ContactDeleteDialog } from './contact-delete-dialog';
import { ContactReplyDialog } from './contact-reply-dialog';
import { ContactStatusControl } from './contact-status';

const MAX_NOTE_LENGTH = 2000;

export function ContactDetailSheet({
  contactId,
  onClose
}: {
  contactId: string | null;
  onClose: () => void;
}) {
  const { t } = useDashboardI18n();
  const { data: contact, error } = useQuery({
    ...contactQueries.detail(contactId ?? ''),
    enabled: contactId !== null
  });

  return (
    <Sheet open={contactId !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className='flex w-full flex-col sm:max-w-xl'>
        <SheetHeader>
          <SheetTitle className='wrap-anywhere'>{contact?.name ?? t.contacts.detail}</SheetTitle>
          <SheetDescription className='wrap-anywhere'>
            {contact ? contact.subject : t.common.loading}
          </SheetDescription>
        </SheetHeader>
        {error && (
          <p role='alert' className='text-destructive px-4 text-sm'>
            {error.message}
          </p>
        )}
        {contact ? (
          // The key resets the note when another request is opened.
          <ContactDetail key={contact.id} contact={contact} onDeleted={onClose} />
        ) : (
          !error && <Spinner className='mx-auto' />
        )}
      </SheetContent>
    </Sheet>
  );
}

function ContactDetail({ contact, onDeleted }: { contact: Contact; onDeleted: () => void }) {
  const { locale, t } = useDashboardI18n();
  const { can } = useAuth();
  const canManage = can(PERMISSIONS.contactManage);
  const queryClient = useQueryClient();
  const [note, setNote] = useState(contact.note ?? '');
  const [dialog, setDialog] = useState<'reply' | 'delete' | null>(null);
  const saveNote = useMutation({
    ...contactMutations.update(),
    onSuccess: () => toast.success(t.contacts.noteSaved),
    onError: (error) => toast.error(error.message),
    onSettled: () => queryClient.invalidateQueries({ queryKey: contactQueries.all() })
  });

  const date = (value: string) => formatDateTime(value, LOCALE_TAGS[locale]);

  return (
    <>
      <div className='flex flex-1 flex-col gap-6 overflow-y-auto px-4'>
        <div className='w-fit'>
          <ContactStatusControl contact={contact} />
        </div>

        <dl className='grid gap-x-4 gap-y-3 text-sm sm:grid-cols-[140px_minmax(0,1fr)]'>
          <dt className='text-muted-foreground'>{t.contacts.email}</dt>
          <dd className='wrap-anywhere'>
            <a href={`mailto:${contact.email}`} className='hover:underline'>
              {contact.email}
            </a>
          </dd>
          <dt className='text-muted-foreground'>{t.contacts.phone}</dt>
          <dd>
            {contact.phone ? (
              <a href={`tel:${contact.phone}`} className='hover:underline'>
                {contact.phone}
              </a>
            ) : (
              '—'
            )}
          </dd>
          <dt className='text-muted-foreground'>{t.contacts.company}</dt>
          <dd className='wrap-anywhere'>{contact.company || '—'}</dd>
          <dt className='text-muted-foreground'>{t.contacts.createdAt}</dt>
          <dd>{date(contact.createdAt)}</dd>
          <dt className='text-muted-foreground'>{t.contacts.updatedAt}</dt>
          <dd>{date(contact.updatedAt)}</dd>
        </dl>

        <section className='flex flex-col gap-2'>
          <h3 className='text-sm font-medium'>{t.contacts.message}</h3>
          <p className='bg-muted/50 rounded-md border p-3 text-sm wrap-anywhere whitespace-pre-line'>
            {contact.message}
          </p>
        </section>

        <section className='flex flex-col gap-2'>
          <h3 className='text-sm font-medium'>{t.contacts.replies}</h3>
          {contact.replies?.length ? (
            <ol className='flex flex-col gap-2'>
              {/* Newest first. */}
              {contact.replies.toReversed().map((reply) => (
                <li
                  key={reply.sentAt}
                  className='flex flex-col gap-1 rounded-md border p-3 text-sm'
                >
                  <span className='font-medium wrap-anywhere'>{reply.subject}</span>
                  <span className='text-muted-foreground text-xs'>
                    {interpolate(t.contacts.sentBy, {
                      name: reply.sentBy,
                      date: date(reply.sentAt)
                    })}
                  </span>
                  <p className='wrap-anywhere whitespace-pre-line'>{reply.message}</p>
                </li>
              ))}
            </ol>
          ) : (
            <p className='text-muted-foreground text-sm'>{t.contacts.noReplies}</p>
          )}
        </section>

        <section className='flex flex-col gap-2 pb-1'>
          <label htmlFor='contact-note' className='text-sm font-medium'>
            {t.contacts.note}
          </label>
          <Textarea
            id='contact-note'
            value={note}
            maxLength={MAX_NOTE_LENGTH}
            readOnly={!canManage}
            placeholder={t.contacts.notePlaceholder}
            onChange={(e) => setNote(e.target.value)}
          />
          {canManage && (
            <LoadingButton
              variant='outline'
              size='sm'
              className='w-fit'
              loading={saveNote.isPending}
              disabled={note.trim() === (contact.note ?? '')}
              onClick={() => saveNote.mutate({ id: contact.id, changes: { note } })}
            >
              {t.contacts.saveNote}
            </LoadingButton>
          )}
        </section>
      </div>

      {canManage && (
        <SheetFooter className='flex-row justify-between border-t'>
          <Button variant='destructive' onClick={() => setDialog('delete')}>
            <Icons.trash aria-hidden className='size-4' />
            {t.common.delete}
          </Button>
          <Button onClick={() => setDialog('reply')}>
            <Icons.send aria-hidden className='size-4' />
            {t.contacts.reply}
          </Button>
        </SheetFooter>
      )}

      {dialog === 'reply' && (
        <ContactReplyDialog contact={contact} onClose={() => setDialog(null)} />
      )}
      {dialog === 'delete' && (
        <ContactDeleteDialog
          contact={contact}
          onClose={() => setDialog(null)}
          onDeleted={onDeleted}
        />
      )}
    </>
  );
}
