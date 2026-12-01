'use client';

import { useQuery } from '@tanstack/react-query';
import { Skeleton } from '@/components/ui/skeleton';
import { eventQueries } from '../api/queries';
import { EventForm } from './event-form';

/** Loads the event before the form is created, which reads its values only once. */
export function EventEditor({ id }: { id: string }) {
  const event = useQuery(eventQueries.detail(id));

  if (event.data) return <EventForm key={event.data.id} event={event.data} />;
  if (event.error) return <p role='alert'>{event.error.message}</p>;
  return <Skeleton className='h-[60vh] w-full' />;
}
