// Server only: reads published events for the public website.
import { cookies, headers } from 'next/headers';
import { cache } from 'react';
import { backendFetch } from '@/features/auth/server/backend';
import { ACCESS_COOKIE } from '@/features/auth/server/cookies';
import type { Locale } from '@/i18n/config';
import type { ApiResponse, PaginatedResponse } from '@/lib/api-client';
import type { EventCategory, EventDetail, EventSummary } from './api/types';

export const EVENTS_PER_PAGE = 10;

async function read(path: string) {
  // Forwarded so the backend can rate limit per visitor, not per web server.
  const forwardedFor = (await headers()).get('x-forwarded-for');
  return backendFetch(path, { forwardedFor });
}

/**
 * For the heading of a dashboard page, read with the signed-in user's session: `null` when it
 * cannot be read.
 */
export async function getManagedEventTitle(id: string) {
  if (!/^[a-f\d]{24}$/i.test(id)) return null;
  const accessToken = (await cookies()).get(ACCESS_COOKIE)?.value;
  const forwardedFor = (await headers()).get('x-forwarded-for');
  const response = await backendFetch(`/events/manage/${id}`, { accessToken, forwardedFor });
  if (!response.ok) return null;
  return ((await response.json()) as ApiResponse<EventDetail>).data.title;
}

/** The events that have not ended, the earliest first. */
export async function getUpcomingEvents(query: {
  page?: number;
  limit?: number;
  categoryId?: string;
}) {
  const params = new URLSearchParams({
    page: String(query.page ?? 1),
    limit: String(query.limit ?? EVENTS_PER_PAGE),
    from: new Date().toISOString()
  });
  if (query.categoryId) params.set('categoryId', query.categoryId);
  const response = await read(`/events?${params}`);
  if (!response.ok) throw new Error(`Cannot load the events (${response.status})`);
  return (await response.json()) as PaginatedResponse<EventSummary>;
}

/** Throws when the backend cannot answer. Fetched once per request. */
export const getPublicEventCategories = cache(async (): Promise<EventCategory[]> => {
  const response = await read('/event-categories');
  if (!response.ok) throw new Error(`Cannot load the event categories (${response.status})`);
  return ((await response.json()) as ApiResponse<EventCategory[]>).data;
});

/** `null` when no published event has this slug. */
export const getPublicEvent = cache(
  async (locale: Locale, slug: string): Promise<EventDetail | null> => {
    const response = await read(`/events/by-slug/${locale}/${encodeURIComponent(slug)}`);
    if (response.status === 404) return null;
    if (!response.ok) throw new Error(`Cannot load the event (${response.status})`);
    return ((await response.json()) as ApiResponse<EventDetail>).data;
  }
);
