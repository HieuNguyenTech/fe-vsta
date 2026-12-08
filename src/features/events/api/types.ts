import type { RecordSchedule } from '@/features/publishing/api/types';
import type { RecordApproval } from '@/features/approvals/api/types';
import type { LocalizedText } from '@/features/blog/api/types';

export type { LocalizedText };

export type EventStatus = 'draft' | 'published';

export type AgendaItem = {
  /** `HH:mm` */
  time: string;
  title: LocalizedText;
};

/** Someone who speaks, with the name and organisation shown on the event. */
export type Speaker = {
  /** Only for a speaker who was copied from a member. */
  memberId?: string;
  name: string;
  organization: LocalizedText;
  avatarUrl?: string;
};

/** An event in a list, without its content. */
export type EventSummary = RecordApproval & {
  /** The planned publishing, from the list only. */
  schedule?: RecordSchedule | null;
  id: string;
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
  search?: string;
  /** Events that end after this instant. */
  from?: string;
  /** Events that start before this instant. */
  to?: string;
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
  /** A part of the name, the organisation or the email. */
  search?: string;
};

/** An event in the list of registrations, with the seats taken. */
export type RegistrationEvent = Pick<
  EventDetail,
  'id' | 'status' | 'title' | 'startAt' | 'endAt' | 'capacity' | 'registrationOpen'
> & {
  /** Seats taken by the registrations that are not cancelled. */
  registeredCount: number;
};

export type RegistrationEventFilters = { page: number; limit: number; search?: string };

/** Seats one registration may take. Same limit as the backend. */
export const MAX_ATTENDEES = 10;

/** What the public form sends. */
export type RegistrationPayload = {
  name: string;
  organization: string;
  email: string;
  attendees: number;
};

/** A registration in the list of every event, with the event it is for. */
export type RegistrationWithEvent = EventRegistration & {
  /** `null` once the event is deleted. */
  event: { id: string; title: LocalizedText; startAt: string } | null;
};

export type AllRegistrationFilters = RegistrationFilters & { eventId?: string };
