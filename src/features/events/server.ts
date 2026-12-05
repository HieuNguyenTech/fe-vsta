// Server only: reads published events for the public website.
import { cookies, headers } from 'next/headers';
import { cache } from 'react';
import { backendFetch } from '@/features/auth/server/backend';
import { ACCESS_COOKIE } from '@/features/auth/server/cookies';
import type { Locale } from '@/i18n/config';
import type { ApiResponse, PaginatedResponse } from '@/lib/api-client';
import type { EventDetail, EventSummary } from './api/types';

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

/**
 * The events of a period, the earliest first, narrowed by a text when there is one. Without a
 * period, those that have not ended.
 */
export async function getUpcomingEvents(query: {
  page?: number;
  limit?: number;
  search?: string;
  from?: string;
  to?: string;
}) {
  const params = new URLSearchParams({
    page: String(query.page ?? 1),
    limit: String(query.limit ?? EVENTS_PER_PAGE)
  });
  const from = query.from ?? (query.to ? undefined : new Date().toISOString());
  if (from) params.set('from', from);
  if (query.to) params.set('to', query.to);
  if (query.search) params.set('search', query.search);
  const response = await read(`/events?${params}`);
  if (!response.ok) throw new Error(`Cannot load the events (${response.status})`);
  return (await response.json()) as PaginatedResponse<EventSummary>;
}

/** The published events that take place between two instants, the earliest first. */
export async function getEventsBetween(from: string, to: string) {
  const events: EventSummary[] = [];
  for (let page = 1; page <= 10; page++) {
    const params = new URLSearchParams({ page: String(page), limit: '50', from, to });
    const response = await read(`/events?${params}`);
    if (!response.ok) throw new Error(`Cannot load the events (${response.status})`);
    const { data, meta } = (await response.json()) as PaginatedResponse<EventSummary>;
    events.push(...data);
    if (page >= meta.totalPages) break;
  }
  return events;
}

/** The published events matching a text, ended ones included, the earliest first. */
export async function searchEvents(query: { search: string; page: number; limit: number }) {
  const params = new URLSearchParams({
    search: query.search,
    page: String(query.page),
    limit: String(query.limit)
  });
  const response = await read(`/events?${params}`);
  if (!response.ok) throw new Error(`Cannot search the events (${response.status})`);
  return (await response.json()) as PaginatedResponse<EventSummary>;
}

/** `null` when no published event has this slug. */
export const getPublicEvent = cache(
  async (locale: Locale, slug: string): Promise<EventDetail | null> => {
    const response = await read(`/events/by-slug/${locale}/${encodeURIComponent(slug)}`);
    if (response.status === 404) return null;
    if (!response.ok) throw new Error(`Cannot load the event (${response.status})`);
    return ((await response.json()) as ApiResponse<EventDetail>).data;
  }
);
