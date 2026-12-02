import { keepPreviousData, mutationOptions, queryOptions } from '@tanstack/react-query';
import { deleteContact, getContact, getContacts, replyToContact, updateContact } from './service';
import type { ContactChanges, ContactFilters, ContactReplyPayload } from './types';

export const contactQueries = {
  all: () => ['contacts'] as const,
  lists: () => [...contactQueries.all(), 'list'] as const,
  list: (filters: ContactFilters) =>
    queryOptions({
      queryKey: [...contactQueries.lists(), filters] as const,
      queryFn: () => getContacts(filters),
      placeholderData: keepPreviousData
    }),
  detail: (id: string) =>
    queryOptions({
      queryKey: [...contactQueries.all(), 'detail', id] as const,
      queryFn: () => getContact(id)
    })
};

export const contactMutations = {
  update: () =>
    mutationOptions({
      mutationFn: ({ id, changes }: { id: string; changes: ContactChanges }) =>
        updateContact(id, changes)
    }),
  reply: () =>
    mutationOptions({
      mutationFn: ({ id, reply }: { id: string; reply: ContactReplyPayload }) =>
        replyToContact(id, reply)
    }),
  delete: () => mutationOptions({ mutationFn: (id: string) => deleteContact(id) })
};
