import { NextRequest, NextResponse } from 'next/server';
import { put } from '@vercel/blob';
import { z } from 'zod';
import { requireUserId } from '@/lib/auth';
import { data } from '@/lib/server';
import { errorResponse } from '@/lib/http';

/**
 * The mobile app composites the final wallpaper PNG (FLUX image + phrase, or the
 * Skia fallback) and uploads the bytes here as a backup. Stored in Vercel Blob;
 * `meta` is loose provenance (prompt/model/phrase).
 */
const metaSchema = z.record(z.string(), z.unknown());

export async function POST(req: NextRequest) {
  try {
    const userId = await requireUserId();
    const form = await req.formData();
    const entryId = z.string().uuid().parse(form.get('entryId'));
    const meta = metaSchema.parse(JSON.parse(String(form.get('designTokens') ?? '{}')));
    const file = form.get('file');
    if (!(file instanceof Blob)) {
      return NextResponse.json({ error: 'missing_file' }, { status: 400 });
    }

    const blob = await put(`wallpapers/${userId}/${entryId}-${Date.now()}.png`, file, {
      access: 'public', // switch to 'private' once enabled on the project (R2)
      contentType: 'image/png',
    });

    const id = await data.saveWallpaper(userId, entryId, blob.url, meta);
    return NextResponse.json({ id, url: blob.url }, { status: 201 });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: 'invalid_input', issues: err.issues }, { status: 400 });
    }
    return errorResponse(err);
  }
}
