export type ApiResponse<T> = { data: T };

export type PaginatedResponse<T> = {
  data: T[];
  meta: { total: number; page: number; limit: number; totalPages: number };
};

/** Common response envelope returned by the CMS backend. */
export type ApiResult<T> = ApiResponse<T>;

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/** Browser-side calls to this app's own `/api` routes. */
export async function apiClient<T>(endpoint: string, options?: RequestInit): Promise<T> {
  // `/auth/*` are this app's own routes (`app/api/auth`): they set and clear the token cookies.
  const path =
    endpoint.startsWith('/backend/') || endpoint.startsWith('/auth/')
      ? `/api${endpoint}`
      : `/api/backend${endpoint}`;
  const headers = new Headers(options?.headers);
  if (options?.body && !headers.has('Content-Type'))
    headers.set('Content-Type', 'application/json');

  const res = await fetch(path, {
    credentials: 'include',
    headers,
    ...options
  });

  if (!res.ok) {
    // The session ended: go back to the login page. A failed login is not that case.
    if (res.status === 401 && endpoint !== '/auth/login') window.location.assign('/login');

    const body = (await res.json().catch(() => null)) as {
      message?: string | string[];
      error?: { message?: string | string[] };
    } | null;
    const message = [body?.error?.message ?? body?.message ?? []].flat().join(', ');
    throw new ApiError(res.status, message || `Request failed (${res.status})`);
  }

  return res.json() as Promise<T>;
}

/** `page`, `limit`, `search` and the filters of one list. Empty values are left out. */
export type ListParams = {
  page: number;
  limit: number;
  search?: string;
  [filter: string]: string | number | null | undefined;
};

/** The query string of a paginated list, such as `?page=1&limit=10&search=lua`. */
export function listQuery(params: ListParams): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') query.set(key, String(value));
  }
  return `?${query}`;
}

/** The backend's largest page. */
const MAX_PAGE_SIZE = 100;

/** Every item of a paginated list, page after page: for dropdowns and checks that need all. */
export async function fetchAllPages<T>(endpoint: string): Promise<T[]> {
  const items: T[] = [];
  for (let page = 1; ; page++) {
    const { data, meta } = await apiClient<PaginatedResponse<T>>(
      `${endpoint}${listQuery({ page, limit: MAX_PAGE_SIZE })}`
    );
    items.push(...data);
    if (page >= meta.totalPages) return items;
  }
}
