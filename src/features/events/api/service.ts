import { apiClient, ApiError, type ApiResponse, type PaginatedResponse } from '@/lib/api-client';
import { PUBLIC_BACKEND_URL } from '@/lib/backend-url';
import { uploadImage } from '@/lib/upload-image';
import type {
  EventDetail,
  EventFilters,
  EventPayload,
  EventRegistration,
  EventStatus,
  EventSummary,
  RegistrationEvent,
  RegistrationEventFilters,
  RegistrationFilters,
  RegistrationPayload,
  RegistrationStatus,
  SpeakerOption
} from './types';

const EVENTS = '/events';
/** Reads events in every status, drafts included. */
const MANAGE_EVENTS = '/events/manage';
/** The events with the seats taken, to follow their registrations. */
const REGISTRATION_EVENTS = '/event-registrations/events';

export function getEvents({ page, limit, status }: EventFilters) {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (status) params.set('status', status);
  return apiClient<PaginatedResponse<EventSummary>>(`${MANAGE_EVENTS}?${params}`);
}

export async function getEvent(id: string) {
  const path = `${MANAGE_EVENTS}/${encodeURIComponent(id)}`;
  return (await apiClient<ApiResponse<EventDetail>>(path)).data;
}

export function createEvent(payload: EventPayload) {
  return apiClient(EVENTS, { method: 'POST', body: JSON.stringify(payload) });
}

export function updateEvent(id: string, payload: EventPayload) {
  return apiClient(`${EVENTS}/${id}`, { method: 'PATCH', body: JSON.stringify(payload) });
}

export function setEventStatus(id: string, status: EventStatus) {
  return apiClient(`${EVENTS}/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
}

export function deleteEvent(id: string) {
  return apiClient(`${EVENTS}/${id}`, { method: 'DELETE' });
}

export function uploadEventImage(file: File) {
  return uploadImage(file, 'events');
}

/** The approved members that match `search`; the first page is enough for a picker. */
export async function getSpeakerOptions(search: string) {
  const params = new URLSearchParams({ limit: '20' });
  if (search) params.set('search', search);
  const path = `${MANAGE_EVENTS}/speaker-options?${params}`;
  return (await apiClient<PaginatedResponse<SpeakerOption>>(path)).data;
}

function registrationParams({ page, limit, status, search }: RegistrationFilters) {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (status) params.set('status', status);
  if (search) params.set('search', search);
  return params;
}

export function getRegistrations(eventId: string, filters: RegistrationFilters) {
  const params = registrationParams(filters);
  const path = `${EVENTS}/${encodeURIComponent(eventId)}/registrations?${params}`;
  return apiClient<PaginatedResponse<EventRegistration>>(path);
}

export function getRegistrationEvents({ page, limit, search }: RegistrationEventFilters) {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (search) params.set('search', search);
  const path = `${REGISTRATION_EVENTS}?${params}`;
  return apiClient<PaginatedResponse<RegistrationEvent>>(path);
}

export function setRegistrationStatus(eventId: string, id: string, status: RegistrationStatus) {
  return apiClient(`${EVENTS}/${eventId}/registrations/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ status })
  });
}

export function deleteRegistration(eventId: string, id: string) {
  return apiClient(`${EVENTS}/${eventId}/registrations/${id}`, { method: 'DELETE' });
}

/**
 * Public, so the browser calls the backend itself instead of going through this app: the backend
 * then limits the requests of each visitor rather than of this server.
 */
export async function submitRegistration(eventId: string, registration: RegistrationPayload) {
  const response = await fetch(`${PUBLIC_BACKEND_URL}${EVENTS}/${eventId}/registrations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(registration)
  });
  if (!response.ok) {
    // The message tells apart the reasons a registration is refused.
    const body = (await response.json().catch(() => null)) as {
      error?: { message?: string | string[] };
    } | null;
    throw new ApiError(response.status, [body?.error?.message ?? []].flat().join(', '));
  }

  return ((await response.json()) as ApiResponse<EventRegistration>).data;
}
