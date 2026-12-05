export const CONTACT_STATUSES = ['new', 'in_progress', 'resolved'] as const;

export type ContactStatus = (typeof CONTACT_STATUSES)[number];

/** An email sent to the person who made the request. */
export type ContactReply = {
  subject: string;
  message: string;
  sentBy: string;
  sentAt: string;
};

export type Contact = {
  id: string;
  name: string;
  email: string;
  phone?: string;
  company?: string;
  subject: string;
  message: string;
  status: ContactStatus;
  note?: string;
  /** Oldest first. Missing from a backend that cannot send replies yet. */
  replies?: ContactReply[];
  createdAt: string;
  updatedAt: string;
};

export type ContactFilters = {
  page: number;
  limit: number;
  status?: ContactStatus;
  search?: string;
};

export type ContactChanges = { status?: ContactStatus; note?: string };

export type ContactReplyPayload = {
  subject: string;
  message: string;
  /** The status once the email is sent. Omit to keep the current one. */
  status?: ContactStatus;
};

export type NewsletterSubscriber = {
  id: string;
  email: string;
  createdAt: string;
};

export type SubscriberFilters = {
  page: number;
  limit: number;
  search?: string;
};
