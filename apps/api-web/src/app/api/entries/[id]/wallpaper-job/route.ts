import { NextRequest, NextResponse, after } from 'next/server';
import { put } from '@vercel/blob';
import { analyzePage, buildImagePrompt } from '@artjournal/shared';
import { requireUserId } from '@/lib/auth';
import { data } from '@/lib/server';
import { errorResponse } from '@/lib/http';
import { FLUX_MODEL, generateImage, imageGenEnabled } from '@/lib/flux';

// FLUX generation can take tens of seconds; allow the function to run long.
export const maxDuration = 300;

type Params = { params: Promise<{ id: string }> };

/** Start (or regenerate) an image job. Returns immediately; work runs in after(). */
export async function POST(_req: NextRequest, { params }: Params) {
  try {
    const userId = await requireUserId();
    const { id } = await params;
    const entry = await data.getEntry(userId, id);
    if (!entry) return NextResponse.json({ error: 'not_found' }, { status: 404 });

    // Kill-switch / missing token → client uses the Skia fallback (R10).
    if (!imageGenEnabled()) return NextResponse.json({ disabled: true });

    // Cancel any in-flight job for this entry (Regenerate semantics).
    await data.supersedeActiveJobs(userId, id);

    const analysis = await data.getLatestAnalysis(userId, id);
    const mood = analysis?.mood ?? analyzePage(entry.body).mood;
    const { prompt, negativePrompt } = buildImagePrompt(mood, analysis?.smile);
    const seed = Math.floor(Math.random() * 1_000_000_000);

    const job = await data.createJob(userId, id, {
      prompt,
      negativePrompt,
      model: FLUX_MODEL,
      seed,
    });

    after(() => processJob(userId, id, job.id, prompt, negativePrompt, seed));
    return NextResponse.json({ jobId: job.id, status: 'queued' }, { status: 202 });
  } catch (err) {
    return errorResponse(err);
  }
}

/** Poll a job (?jobId=…) or the latest job for this entry. */
export async function GET(req: NextRequest, { params }: Params) {
  try {
    const userId = await requireUserId();
    const { id } = await params;
    const jobId = new URL(req.url).searchParams.get('jobId');
    const job = jobId ? await data.getJob(userId, jobId) : await data.getLatestJob(userId, id);
    if (!job) return NextResponse.json({ job: null });
    return NextResponse.json({
      job: {
        id: job.id,
        status: job.status,
        blobUrl: job.blobUrl,
        error: job.error,
        prompt: job.prompt,
      },
    });
  } catch (err) {
    return errorResponse(err);
  }
}

/** Background pipeline: generate → upload → finalize, with latest-wins guards. */
async function processJob(
  userId: string,
  entryId: string,
  jobId: string,
  prompt: string,
  negativePrompt: string,
  seed: number,
) {
  try {
    // queued → generating; abort if a newer job already superseded this one.
    if (!(await data.startJob(jobId))) return;

    let bytes: Uint8Array | null = null;
    let lastErr: unknown;
    for (let attempt = 0; attempt < 2 && !bytes; attempt++) {
      try {
        bytes = await generateImage(prompt, negativePrompt, seed);
      } catch (err) {
        lastErr = err;
        console.warn(`[wallpaper-job] generate attempt ${attempt + 1} failed`, err);
      }
    }
    if (!bytes) throw lastErr ?? new Error('image generation failed');

    // Don't waste a Blob write if a newer Regenerate already won.
    if ((await data.getJobStatus(jobId)) === 'superseded') return;

    const blob = await put(`wallpapers/${userId}/flux-${entryId}-${jobId}.png`, Buffer.from(bytes), {
      access: 'public', // switch to 'private' once enabled (R2)
      contentType: 'image/png',
    });

    // Guarded finalize: only succeeds if still 'generating' (latest-wins).
    await data.succeedJob(jobId, blob.url);
  } catch (err) {
    await data.failJob(jobId, err instanceof Error ? err.message : 'generation failed');
  }
}
