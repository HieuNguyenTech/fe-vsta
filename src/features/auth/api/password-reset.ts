import { apiClient, ApiError } from '@/lib/api-client';

export function requestPasswordReset(email: string) {
  return apiClient<{ data: null }>('/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify({ email })
  });
}

export function resetPassword(body: { token: string; newPassword: string }) {
  return apiClient<{ data: null }>('/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify(body)
  });
}

/** The backend answers in English: these statuses have a message in the language of the page. */
export function passwordResetError(
  error: Error,
  messages: { tooManyRequests: string; mailUnavailable: string; failed: string }
) {
  const status = error instanceof ApiError ? error.status : 0;
  if (status === 429) return messages.tooManyRequests;
  if (status === 503) return messages.mailUnavailable;
  return messages.failed;
}
