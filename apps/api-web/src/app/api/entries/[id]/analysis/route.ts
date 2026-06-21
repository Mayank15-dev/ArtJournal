import { NextRequest, NextResponse } from 'next/server';
import { requireUserId } from '@/lib/auth';
import { data } from '@/lib/server';
import { errorResponse } from '@/lib/http';

type Params = { params: Promise<{ id: string }> };

/** Latest saved analysis for an entry (null if none yet). */
export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const userId = await requireUserId();
    const { id } = await params;
    const analysis = await data.getLatestAnalysis(userId, id);
    return NextResponse.json({ analysis });
  } catch (err) {
    return errorResponse(err);
  }
}
