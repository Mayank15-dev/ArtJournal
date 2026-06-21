import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Analysis } from '@artjournal/shared';
import { useApi } from './useApi';

/** Latest persisted analysis for an entry (e.g. a prior cloud SMILE run). */
export function useEntryAnalysis(id: string) {
  const api = useApi();
  return useQuery({
    queryKey: ['entry-analysis', id],
    queryFn: async () =>
      (await api<{ analysis: Analysis | null }>(`/api/entries/${id}/analysis`)).analysis,
    enabled: !!id,
  });
}

export interface AnalyzeResult {
  analysis: Analysis;
  source: 'local' | 'cloud';
  degraded?: boolean;
}

/**
 * Run analysis on the server. `deep` opts into cloud SMILE for poems (R2) — it
 * is only ever sent on an explicit user tap. Falls back to local on the server
 * if the cloud model misbehaves (R3); `degraded` flags that.
 */
export function useAnalyze(entryId: string) {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (deep: boolean) =>
      api<AnalyzeResult>(
        '/api/analyze',
        { method: 'POST', body: JSON.stringify({ entryId, deep }) },
        // Deep analysis can be slow on local/self-hosted models — allow 3 min.
        { timeoutMs: deep ? 180_000 : 30_000 },
      ),
    onSuccess: (res) => {
      qc.setQueryData(['entry-analysis', entryId], res.analysis);
    },
  });
}
