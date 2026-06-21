import { useAuth } from '@clerk/clerk-expo';
import { useCallback } from 'react';
import { apiFetch, type ApiOptions } from '@/lib/api';

/**
 * Returns an authenticated fetch bound to the current Clerk session. Identity is
 * carried only by the token; the server derives the user from it (mitigation R1).
 */
export function useApi() {
  const { getToken } = useAuth();
  return useCallback(
    <T>(path: string, init?: RequestInit, opts?: ApiOptions) =>
      apiFetch<T>(path, () => getToken(), init, opts),
    [getToken],
  );
}

export interface Profile {
  id: string;
  reminderSettings: { enabled: boolean; hour: number; minute: number } | null;
  createdAt: string;
}
