import { auth } from '@clerk/nextjs/server';
import { eq } from 'drizzle-orm';
import { db, schema } from './db';

/**
 * Resolve the current request's app user. Identity comes ONLY from the verified
 * Clerk session — never from the request body or params (mitigation R1).
 * Lazily creates the `profiles` row on first authenticated request.
 *
 * Returns the internal profile UUID used everywhere else as `userId`.
 */
export async function requireUserId(): Promise<string> {
  const { userId: clerkUserId } = await auth();
  if (!clerkUserId) {
    throw new UnauthorizedError();
  }

  const existing = await db
    .select({ id: schema.profiles.id })
    .from(schema.profiles)
    .where(eq(schema.profiles.clerkUserId, clerkUserId))
    .limit(1);

  if (existing[0]) return existing[0].id;

  const inserted = await db
    .insert(schema.profiles)
    .values({ clerkUserId })
    .onConflictDoNothing()
    .returning({ id: schema.profiles.id });

  if (inserted[0]) return inserted[0].id;

  // Lost a race; read the row the other request created.
  const row = await db
    .select({ id: schema.profiles.id })
    .from(schema.profiles)
    .where(eq(schema.profiles.clerkUserId, clerkUserId))
    .limit(1);
  return row[0]!.id;
}

/** The current user's profile (creating it on first call). */
export async function requireProfile() {
  const userId = await requireUserId();
  const rows = await db
    .select({
      id: schema.profiles.id,
      reminderSettings: schema.profiles.reminderSettings,
      createdAt: schema.profiles.createdAt,
    })
    .from(schema.profiles)
    .where(eq(schema.profiles.id, userId))
    .limit(1);
  return rows[0]!;
}

export class UnauthorizedError extends Error {
  constructor() {
    super('Unauthorized');
    this.name = 'UnauthorizedError';
  }
}
