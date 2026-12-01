import type { EventDetail } from '../api/types';
import type { EventFormValues } from '../schemas/event';
import { toVietnamInput } from '../utils/format';

/** `coverFile` is a chosen image: it is uploaded on submit and only its URL is saved. */
export type EventFormState = EventFormValues & { coverFile?: File[] };

const emptyText = () => ({ vi: '', en: '' });

export function eventFormDefaults(event?: EventDetail): EventFormState {
  return {
    categoryId: event?.categoryId ?? '',
    status: event?.status ?? 'draft',
    title: event?.title ?? emptyText(),
    slug: event?.slug ?? emptyText(),
    description: event?.description ?? emptyText(),
    content: event?.content ?? emptyText(),
    coverImageUrl: event?.coverImageUrl ?? '',
    startAt: event ? toVietnamInput(event.startAt) : '',
    endAt: event ? toVietnamInput(event.endAt) : '',
    venue: event?.venue ?? emptyText(),
    city: event?.city ?? emptyText(),
    organizer: event?.organizer ?? emptyText(),
    fee: event?.fee ?? emptyText(),
    agenda: event?.agenda ?? [],
    speakers: event?.speakers ?? [],
    registrationEnabled: event?.registrationEnabled ?? false,
    registrationNote: event?.registrationNote ?? emptyText(),
    registrationDeadline: event?.registrationDeadline ?? '',
    capacity: event?.capacity ?? undefined
  };
}
