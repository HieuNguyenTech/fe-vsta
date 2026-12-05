import { apiClient } from '@/lib/api-client';

export async function subscribeNewsletter(email: string) {
  await apiClient('/contacts/newsletter', { method: 'POST', body: JSON.stringify({ email }) });
}
