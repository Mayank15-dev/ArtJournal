import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { WallpaperDesign } from '@artjournal/shared';
import { useApi } from './useApi';

/** Latest persisted AI design for an entry (null if none yet). */
export function useEntryDesign(id: string) {
  const api = useApi();
  return useQuery({
    queryKey: ['entry-design', id],
    queryFn: async () =>
      (await api<{ design: WallpaperDesign | null }>(`/api/entries/${id}/design`)).design,
    enabled: !!id,
  });
}

/** Generate (or regenerate) the AI design. Slow on local models → 3 min timeout. */
export function useGenerateDesign(id: string) {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () =>
      api<{ design: WallpaperDesign; source: 'cloud' | 'local' }>(
        `/api/entries/${id}/design`,
        { method: 'POST' },
        { timeoutMs: 180_000 },
      ),
    onSuccess: (res) => qc.setQueryData(['entry-design', id], res.design),
  });
}
