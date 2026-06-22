import Constants from 'expo-constants';

/**
 * Thin fetch wrapper for the ArtJournal API. The caller supplies a Clerk token
 * getter (from `useAuth().getToken`) so requests are authenticated; the server
 * derives identity from that token, never from the request body (mitigation R1).
 */
const API_URL =
  process.env.EXPO_PUBLIC_API_URL ??
  (Constants.expoConfig?.extra?.apiUrl as string | undefined) ??
  'http://localhost:3000';

export type TokenGetter = () => Promise<string | null>;

export interface ApiOptions {
  /** Abort the request after this many ms (default 30s). */
  timeoutMs?: number;
}

const DEFAULT_TIMEOUT_MS = 30_000;

export async function apiFetch<T>(
  path: string,
  getToken: TokenGetter,
  init: RequestInit = {},
  opts: ApiOptions = {},
): Promise<T> {
  const token = await getToken();
  const controller = new AbortController();
  const timeoutMs = opts.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  // Let fetch set the multipart boundary itself for FormData uploads.
  const isForm = typeof FormData !== 'undefined' && init.body instanceof FormData;

  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      ...init,
      signal: controller.signal,
      headers: {
        ...(isForm ? {} : { 'Content-Type': 'application/json' }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...init.headers,
      },
    });
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new ApiError(0, `Request timed out after ${Math.round(timeoutMs / 1000)}s`);
    }
    throw new ApiError(0, 'Network request failed');
  } finally {
    clearTimeout(timer);
  }

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new ApiError(res.status, text);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export class ApiError extends Error {
  constructor(
    public status: number,
    public detail: string,
  ) {
    super(`API ${status}: ${detail}`);
    this.name = 'ApiError';
  }
  /** True when the failure was a timeout or network error, not an HTTP status. */
  get isNetwork() {
    return this.status === 0;
  }
}

export { API_URL };
