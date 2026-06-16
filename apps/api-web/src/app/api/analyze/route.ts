import { NextRequest, NextResponse } from 'next/server';
import { generateObject } from 'ai';
import { z } from 'zod';
import {
  SMILE_SYSTEM_PROMPT,
  analyzePoemLocal,
  cloudAnalysisSchema,
  type Analysis,
} from '@artjournal/shared';
import { requireUserId } from '@/lib/auth';
import { data } from '@/lib/server';
import { errorResponse } from '@/lib/http';

const requestSchema = z.object({
  entryId: z.string().uuid(),
  /** Opt-in flag — cloud only runs when the user explicitly asks (R2). */
  deep: z.boolean().default(false),
});

// Cheap/fast default; Opus reserved for explicit deep requests (mitigation R6).
const MODEL = process.env.SMILE_MODEL ?? 'anthropic/claude-haiku-4-5';
const DEEP_MODEL = process.env.SMILE_DEEP_MODEL ?? 'anthropic/claude-opus-4-8';
const CLOUD_ENABLED = process.env.CLOUD_ANALYSIS_ENABLED !== 'false'; // kill-switch (R2)

export async function POST(req: NextRequest) {
  try {
    const userId = await requireUserId();
    const { entryId, deep } = requestSchema.parse(await req.json());

    const entry = await data.getEntry(userId, entryId);
    if (!entry) return NextResponse.json({ error: 'not_found' }, { status: 404 });

    // Always have a private, free baseline ready (fallback for R3/R6).
    const local = analyzePoemLocal(entry.body);

    if (entry.type !== 'poem' || !deep || !CLOUD_ENABLED) {
      await data.saveAnalysis(userId, entryId, local);
      return NextResponse.json({ analysis: local, source: 'local' });
    }

    const cloud = await runCloudSmile(entry.body, deep);
    if (cloud) {
      await data.saveAnalysis(userId, entryId, cloud);
      return NextResponse.json({ analysis: cloud, source: 'cloud' });
    }

    // Cloud failed validation twice → degrade gracefully (R3).
    await data.saveAnalysis(userId, entryId, local);
    return NextResponse.json({ analysis: local, source: 'local', degraded: true });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: 'invalid_input', issues: err.issues }, { status: 400 });
    }
    return errorResponse(err);
  }
}

/** One bounded retry; returns null if the model can't produce valid SMILE JSON. */
async function runCloudSmile(text: string, deep: boolean): Promise<Analysis | null> {
  const model = deep ? DEEP_MODEL : MODEL;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const { object } = await generateObject({
        model,
        schema: cloudAnalysisSchema,
        system: SMILE_SYSTEM_PROMPT,
        prompt: `Poem:\n\n${text}`,
      });
      return { engine: 'cloud', mood: object.mood, smile: object.smile };
    } catch (err) {
      console.warn(`[analyze] cloud attempt ${attempt + 1} failed`, err);
    }
  }
  return null;
}
