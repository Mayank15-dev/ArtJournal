import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import type { JobStatus } from '@artjournal/shared/db';
import { useApi } from './useApi';

interface JobDTO {
  id: string;
  status: JobStatus;
  blobUrl: string | null;
  error: string | null;
  prompt: string;
}

const TERMINAL: JobStatus[] = ['succeeded', 'failed', 'superseded'];

/**
 * Drives FLUX image generation as an async job: start/regenerate (POST), then
 * poll the job (GET) until terminal. Tracks the active jobId so a rapid
 * Regenerate only ever follows the newest job; polling stops on unmount and at
 * terminal states. `disabled` means image-gen is off → caller uses Skia fallback.
 */
export function useWallpaperJob(entryId: string) {
  const api = useApi();
  const [jobId, setJobId] = useState<string | null>(null);
  const [disabled, setDisabled] = useState(false);

  const start = useMutation({
    mutationFn: () =>
      api<{ jobId?: string; status?: string; disabled?: boolean }>(
        `/api/entries/${entryId}/wallpaper-job`,
        { method: 'POST' },
        { timeoutMs: 30_000 },
      ),
    onSuccess: (res) => {
      if (res.disabled) setDisabled(true);
      else if (res.jobId) setJobId(res.jobId);
    },
  });

  const poll = useQuery({
    queryKey: ['wallpaper-job', entryId, jobId],
    enabled: !!jobId,
    queryFn: () => api<{ job: JobDTO | null }>(`/api/entries/${entryId}/wallpaper-job?jobId=${jobId}`),
    refetchInterval: (q) => {
      const s = q.state.data?.job?.status;
      return s && TERMINAL.includes(s) ? false : 2500;
    },
  });

  const status = poll.data?.job?.status;
  const imageUrl = status === 'succeeded' ? (poll.data?.job?.blobUrl ?? null) : null;
  const isGenerating = start.isPending || status === 'queued' || status === 'generating';
  const error = status === 'failed' ? (poll.data?.job?.error ?? 'Generation failed') : null;

  return {
    start: () => start.mutate(),
    regenerate: () => start.mutate(),
    isGenerating,
    imageUrl,
    error,
    disabled,
    status,
    hasStarted: !!jobId || start.isPending || disabled,
  };
}
