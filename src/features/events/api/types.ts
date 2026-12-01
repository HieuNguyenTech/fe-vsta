import type { LocalizedText } from '@/features/blog/api/types';

export type { LocalizedText };

export type EventStatus = 'draft' | 'published';

export type EventCategory = {
  id: string;
  name: LocalizedText;
  slug: LocalizedText;
  order: number;
};

export type EventCategoryPayload = Omit<EventCategory, 'id'>;

export type AgendaItem = {
  /** `HH:mm` */
  time: string;
  title: LocalizedText;
};

/** A member who speaks, with the name and organisation shown on the event. */
export type Speaker = {
  memberId: string;
  name: string;
  organization: LocalizedText;
};

/** A member that can be picked as a speaker. */
export type SpeakerOption = Speaker & { applicantType: 'organization' | 'individual' };

/** An event in a list, without its content. */
export type EventSummary = {
  id: string;
  categoryId: string;
  status: EventStatus;
  title: LocalizedText;
  slug: LocalizedText;
  description: LocalizedText;
  coverImageUrl: string;
  /** ISO 8601 instants. */
  startAt: string;
  endAt: string;
  venue: LocalizedText;
  city: LocalizedText;
  /** Whether the form accepts a registration now. */
  registrationOpen: boolean;
  createdAt: string;
  updatedAt: string;
};

export type EventDetail = EventSummary & {
  /** `null` when the category no longer exists. */
  category: EventCategory | null;
  content: LocalizedText;
  organizer: LocalizedText;
  fee: LocalizedText;
  agenda: AgendaItem[];
  speakers: Speaker[];
  registrationEnabled: boolean;
  registrationNote: LocalizedText;
  /** `YYYY-MM-DD`, or empty. */
  registrationDeadline: string;
  /** `null` means no limit, like `remainingSeats`. */
  capacity: number | null;
  remainingSeats: number | null;
};

export type EventPayload = Pick<
  EventDetail,
  | 'categoryId'
  | 'status'
  | 'title'
  | 'slug'
  | 'description'
  | 'content'
  | 'coverImageUrl'
  | 'startAt'
  | 'endAt'
  | 'venue'
  | 'city'
  | 'organizer'
  | 'fee'
  | 'agenda'
  | 'speakers'
  | 'registrationEnabled'
  | 'registrationNote'
  | 'registrationDeadline'
  | 'capacity'
>;

export type EventFilters = {
  page: number;
  limit: number;
  status?: EventStatus;
  categoryId?: string;
};

export const REGISTRATION_STATUSES = ['registered', 'cancelled'] as const;
export type RegistrationStatus = (typeof REGISTRATION_STATUSES)[number];

export type EventRegistration = {
  id: string;
  eventId: string;
  name: string;
  organization: string;
  email: string;
  attendees: number;
  status: RegistrationStatus;
  createdAt: string;
};

export type RegistrationFilters = {
  page: number;
  limit: number;
  status?: RegistrationStatus;
};

/** Seats one registration may take. Same limit as the backend. */
export const MAX_ATTENDEES = 10;

/** What the public form sends. */
export type RegistrationPayload = {
  name: string;
  organization: string;
  email: string;
  attendees: number;
};
