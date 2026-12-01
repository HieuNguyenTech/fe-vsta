/**
 * The backend as the browser reaches it, with its `/api` prefix and no trailing slash.
 * `||`, not `??`: Docker passes an unset variable as an empty string.
 */
export const PUBLIC_BACKEND_URL = (
  process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000/api'
).replace(/\/$/, '');
