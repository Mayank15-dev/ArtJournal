import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { EntryType } from '@artjournal/shared';
import { useApi } from './useApi';

export interface Entry {
  id: string;
  type: EntryType;
  body: string;
  language: string;
  createdAt: string;
  updatedAt: string;
}

const KEY = ['entries'] as const;

export function useEntries() {
  const api = useApi();
  return useQuery({
    queryKey: KEY,
    queryFn: async () => (await api<{ entries: Entry[] }>('/api/entries')).entries,
  });
}

export function useEntry(id: string) {
  const api = useApi();
  return useQuery({
    queryKey: ['entry', id],
    queryFn: async () => (await api<{ entry: Entry }>(`/api/entries/${id}`)).entry,
    enabled: !!id,
  });
}

export function useCreateEntry() {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { type: EntryType; body: string }) =>
      (await api<{ entry: Entry }>('/api/entries', {
        method: 'POST',
        body: JSON.stringify(input),
      })).entry,
    // Optimistic insert so the new entry shows instantly; rollback on error (R8).
    onMutate: async (input) => {
      await qc.cancelQueries({ queryKey: KEY });
      const prev = qc.getQueryData<Entry[]>(KEY) ?? [];
      const optimistic: Entry = {
        id: `tmp-${Date.now()}`,
        type: input.type,
        body: input.body,
        language: 'en',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      qc.setQueryData<Entry[]>(KEY, [optimistic, ...prev]);
      return { prev };
    },
    onError: (_e, _v, ctx) => ctx && qc.setQueryData(KEY, ctx.prev),
    onSettled: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useUpdateEntry() {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, body }: { id: string; body: string }) =>
      (await api<{ entry: Entry }>(`/api/entries/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ body }),
      })).entry,
    onSettled: (_d, _e, vars) => {
      qc.invalidateQueries({ queryKey: KEY });
      qc.invalidateQueries({ queryKey: ['entry', vars.id] });
    },
  });
}

export function useDeleteEntry() {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await api<void>(`/api/entries/${id}`, { method: 'DELETE' });
      return id;
    },
    onMutate: async (id) => {
      await qc.cancelQueries({ queryKey: KEY });
      const prev = qc.getQueryData<Entry[]>(KEY) ?? [];
      qc.setQueryData<Entry[]>(KEY, prev.filter((e) => e.id !== id));
      return { prev };
    },
    onError: (_e, _v, ctx) => ctx && qc.setQueryData(KEY, ctx.prev),
    onSettled: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}
