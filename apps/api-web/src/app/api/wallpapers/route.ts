import { NextRequest, NextResponse } from 'next/server';
import { put } from '@vercel/blob';
import { z } from 'zod';
import { requireUserId } from '@/lib/auth';
import { saveWallpaper } from '@/lib/data';
import { errorResponse } from '@/lib/http';

/**
 * The mobile app renders the PNG locally (Skia) and uploads the bytes here.
 * We store them in private Vercel Blob and record the row (scoped by user).
 */
const tokensSchema = z.object({
  background: z.tuple([z.string(), z.string()]),
  textColor: z.string(),
  accentColor: z.string(),
  fontFamily: z.string(),
  fontWeight: z.enum(['light', 'regular', 'medium', 'bold']),
  textTransform: z.enum(['none', 'uppercase', 'lowercase']),
  scale: z.number(),
  lineHeight: z.number(),
  preset: z.string(),
});

export async function POST(req: NextRequest) {
  try {
    const userId = await requireUserId();
    const form = await req.formData();
    const entryId = z.string().uuid().parse(form.get('entryId'));
    const tokens = tokensSchema.parse(JSON.parse(String(form.get('designTokens'))));
    const file = form.get('file');
    if (!(file instanceof Blob)) {
      return NextResponse.json({ error: 'missing_file' }, { status: 400 });
    }

    const blob = await put(`wallpapers/${userId}/${entryId}-${Date.now()}.png`, file, {
      access: 'public', // switch to 'private' once enabled on the project (R2)
      contentType: 'image/png',
    });

    const id = await saveWallpaper(userId, entryId, blob.url, tokens);
    return NextResponse.json({ id, url: blob.url }, { status: 201 });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: 'invalid_input', issues: err.issues }, { status: 400 });
    }
    return errorResponse(err);
  }
}
