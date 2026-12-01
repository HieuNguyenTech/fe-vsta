import { toast } from 'sonner';
import { apiClient } from '@/lib/api-client';

/** Ends the session. The tokens are httpOnly cookies, which only the server can remove. */
export async function signOut(failedMessage: string) {
  try {
    await apiClient('/auth/logout', { method: 'POST' });
    // A full load drops all cached data of this user.
    window.location.assign('/login');
  } catch {
    toast.error(failedMessage);
  }
}
