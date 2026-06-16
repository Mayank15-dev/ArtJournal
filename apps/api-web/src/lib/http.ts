import { NextResponse } from 'next/server';
import { NotFoundError } from './data';
import { UnauthorizedError } from './auth';

/** Map known errors to status codes; never leak internals to the client. */
export function errorResponse(err: unknown): NextResponse {
  if (err instanceof UnauthorizedError) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }
  if (err instanceof NotFoundError) {
    return NextResponse.json({ error: 'not_found' }, { status: 404 });
  }
  console.error('[api] unhandled error', err);
  return NextResponse.json({ error: 'internal_error' }, { status: 500 });
}
