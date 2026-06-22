import { NextRequest, NextResponse } from 'next/server';
import { analyzePage, heuristicDesign, type WallpaperDesign } from '@artjournal/shared';
import { requireUserId } from '@/lib/auth';
import { data } from '@/lib/server';
import { errorResponse } from '@/lib/http';
import { analyzeWallpaperDesign } from '@/lib/ai';

type Params = { params: Promise<{ id: string }> };

const CLOUD_ENABLED = process.env.CLOUD_ANALYSIS_ENABLED !== 'false';

/** Latest persisted design (null if none yet). */
export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const userId = await requireUserId();
    const { id } = await params;
    return NextResponse.json({ design: await data.getLatestDesign(userId, id) });
  } catch (err) {
    return errorResponse(err);
  }
}

/** Generate a fresh AI design (or heuristic fallback), persist it, return it. */
export async function POST(_req: NextRequest, { params }: Params) {
  try {
    const userId = await requireUserId();
    const { id } = await params;
    const entry = await data.getEntry(userId, id);
    if (!entry) return NextResponse.json({ error: 'not_found' }, { status: 404 });

    const smile = (await data.getLatestAnalysis(userId, id))?.smile;
    const mood = analyzePage(entry.body).mood;

    let design: WallpaperDesign | null = null;
    let source: 'cloud' | 'local' = 'local';

    if (CLOUD_ENABLED) {
      for (let attempt = 0; attempt < 2 && !design; attempt++) {
        try {
          design = await analyzeWallpaperDesign(entry.body);
          source = 'cloud';
        } catch (err) {
          console.warn(`[design] attempt ${attempt + 1} failed`, err);
        }
      }
    }
    if (!design) design = heuristicDesign(mood, smile); // R3 / kill-switch fallback

    await data.saveDesign(userId, id, design);
    return NextResponse.json({ design, source });
  } catch (err) {
    return errorResponse(err);
  }
}
