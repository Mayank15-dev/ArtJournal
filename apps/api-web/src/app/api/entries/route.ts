import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireUserId } from '@/lib/auth';
import { createEntry, listEntries } from '@/lib/data';
import { errorResponse } from '@/lib/http';

const createSchema = z.object({
  type: z.enum(['page', 'poem']),
  body: z.string().min(1).max(20000),
  language: z.string().min(2).max(8).optional(),
});

export async function GET() {
  try {
    const userId = await requireUserId();
    return NextResponse.json({ entries: await listEntries(userId) });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const userId = await requireUserId();
    const input = createSchema.parse(await req.json());
    const entry = await createEntry(userId, input);
    return NextResponse.json({ entry }, { status: 201 });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: 'invalid_input', issues: err.issues }, { status: 400 });
    }
    return errorResponse(err);
  }
}
