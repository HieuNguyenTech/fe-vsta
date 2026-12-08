import { apiClient, ApiError, type ApiResponse, type PaginatedResponse } from '@/lib/api-client';
import { PUBLIC_BACKEND_URL } from '@/lib/backend-url';
import { uploadImage } from '@/lib/upload-image';
import type {
  AllRegistrationFilters,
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
  RegistrationWithEvent
} from './types';

const EVENTS = '/events';
/** Reads events in every status, drafts included. */
const MANAGE_EVENTS = '/events/manage';
/** The events with the seats taken, to follow their registrations. */
const REGISTRATION_EVENTS = '/event-registrations/events';

export function getEvents({ page, limit, status, search, from, to }: EventFilters) {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (status) params.set('status', status);
  if (search) params.set('search', search);
  if (from) params.set('from', from);
  if (to) params.set('to', to);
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

/** Every registration, optionally of one event. */
const ALL_REGISTRATIONS = '/event-registrations';

export function getAllRegistrations({ eventId, ...filters }: AllRegistrationFilters) {
  const params = registrationParams(filters);
  if (eventId) params.set('eventId', eventId);
  return apiClient<PaginatedResponse<RegistrationWithEvent>>(`${ALL_REGISTRATIONS}?${params}`);
}

/** Every registration that matches the filters, unpaged, for a spreadsheet. */
export async function exportRegistrations({
  eventId,
  status,
  search
}: Omit<AllRegistrationFilters, 'page' | 'limit'>) {
  const params = new URLSearchParams();
  if (eventId) params.set('eventId', eventId);
  if (status) params.set('status', status);
  if (search) params.set('search', search);
  const path = `${ALL_REGISTRATIONS}/export?${params}`;
  return (await apiClient<ApiResponse<RegistrationWithEvent[]>>(path)).data;
}
