import { keepPreviousData, mutationOptions, queryOptions } from '@tanstack/react-query';
import {
  createEvent,
  deleteEvent,
  deleteRegistration,
  getEvent,
  getAllRegistrations,
  getEvents,
  getRegistrationEvents,
  getRegistrations,
  setEventStatus,
  setRegistrationStatus,
  submitRegistration,
  updateEvent,
  uploadEventImage
} from './service';
import type {
  AllRegistrationFilters,
  EventFilters,
  EventPayload,
  EventStatus,
  RegistrationEventFilters,
  RegistrationFilters,
  RegistrationPayload,
  RegistrationStatus
} from './types';

export const eventQueries = {
  all: () => ['events'] as const,
  list: (filters: EventFilters) =>
    queryOptions({
      queryKey: [...eventQueries.all(), 'list', filters] as const,
      queryFn: () => getEvents(filters),
      placeholderData: keepPreviousData
    }),
  detail: (id: string) =>
    queryOptions({
      queryKey: [...eventQueries.all(), 'detail', id] as const,
      queryFn: () => getEvent(id),
      // The editor reads the event once, so it must never start from a cached copy.
      gcTime: 0,
      refetchOnWindowFocus: false
    }),
  registrations: (eventId: string, filters: RegistrationFilters) =>
    queryOptions({
      queryKey: [...eventQueries.all(), 'registrations', eventId, filters] as const,
      queryFn: () => getRegistrations(eventId, filters),
      placeholderData: keepPreviousData
    }),
  allRegistrations: (filters: AllRegistrationFilters) =>
    queryOptions({
      queryKey: [...eventQueries.all(), 'all-registrations', filters] as const,
      queryFn: () => getAllRegistrations(filters),
      placeholderData: keepPreviousData
    }),
  registrationEvents: (filters: RegistrationEventFilters) =>
    queryOptions({
      queryKey: [...eventQueries.all(), 'registration-events', filters] as const,
      queryFn: () => getRegistrationEvents(filters),
      placeholderData: keepPreviousData
    })
};

export const eventMutations = {
  create: () => mutationOptions({ mutationFn: (data: EventPayload) => createEvent(data) }),
  update: () =>
    mutationOptions({
      mutationFn: ({ id, values }: { id: string; values: EventPayload }) => updateEvent(id, values)
    }),
  setStatus: () =>
    mutationOptions({
      mutationFn: ({ id, status }: { id: string; status: EventStatus }) =>
        setEventStatus(id, status)
    }),
  delete: () => mutationOptions({ mutationFn: (id: string) => deleteEvent(id) }),
  uploadImage: () => mutationOptions({ mutationFn: (file: File) => uploadEventImage(file) }),
  register: () =>
    mutationOptions({
      mutationFn: ({ eventId, values }: { eventId: string; values: RegistrationPayload }) =>
        submitRegistration(eventId, values)
    }),
  setRegistrationStatus: () =>
    mutationOptions({
      mutationFn: ({
        eventId,
        id,
        status
      }: {
        eventId: string;
        id: string;
        status: RegistrationStatus;
      }) => setRegistrationStatus(eventId, id, status)
    }),
  deleteRegistration: () =>
    mutationOptions({
      mutationFn: ({ eventId, id }: { eventId: string; id: string }) =>
        deleteRegistration(eventId, id)
    })
};
