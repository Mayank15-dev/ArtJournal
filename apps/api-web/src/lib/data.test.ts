import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import { beforeAll, describe, expect, it } from 'vitest';
import { schema } from '@artjournal/shared/db';
import { createDataLayer, type DataLayer } from './data';

/**
 * R1 gate: the data layer must scope EVERY operation by userId, so user A can
 * never read, update, or delete user B's rows. Runs against a real Postgres
 * (PGlite, in-memory) with the production migration applied.
 */
let data: DataLayer;
let userA: string;
let userB: string;

beforeAll(async () => {
  const client = new PGlite();
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder: './drizzle' });

  const [a] = await db
    .insert(schema.profiles)
    .values({ clerkUserId: 'clerk_user_a' })
    .returning({ id: schema.profiles.id });
  const [b] = await db
    .insert(schema.profiles)
    .values({ clerkUserId: 'clerk_user_b' })
    .returning({ id: schema.profiles.id });
  userA = a!.id;
  userB = b!.id;

  data = createDataLayer(db as unknown as Parameters<typeof createDataLayer>[0]);
});

describe('data layer cross-user isolation (R1)', () => {
  it('round-trips an entry with encrypted body for its owner', async () => {
    const entry = await data.createEntry(userA, { type: 'page', body: 'private words' });
    const fetched = await data.getEntry(userA, entry.id);
    expect(fetched?.body).toBe('private words'); // decrypts transparently
  });

  it('hides one user’s entries from another (getEntry)', async () => {
    const entry = await data.createEntry(userA, { type: 'page', body: 'secret' });
    expect(await data.getEntry(userB, entry.id)).toBeNull();
  });

  it('excludes other users’ entries from listEntries', async () => {
    await data.createEntry(userA, { type: 'page', body: 'a-only' });
    const listB = await data.listEntries(userB);
    expect(listB.every((e) => e.body !== 'a-only')).toBe(true);
  });

  it('refuses cross-user update', async () => {
    const entry = await data.createEntry(userA, { type: 'page', body: 'orig' });
    const result = await data.updateEntry(userB, entry.id, { body: 'hacked' });
    expect(result).toBeNull();
    expect((await data.getEntry(userA, entry.id))?.body).toBe('orig');
  });

  it('refuses cross-user delete', async () => {
    const entry = await data.createEntry(userA, { type: 'page', body: 'keep' });
    expect(await data.deleteEntry(userB, entry.id)).toBe(false);
    expect(await data.getEntry(userA, entry.id)).not.toBeNull();
  });

  it('refuses saving analysis/wallpaper against another user’s entry', async () => {
    const entry = await data.createEntry(userA, { type: 'poem', body: 'mine' });
    await expect(
      data.saveAnalysis(userB, entry.id, {
        engine: 'local',
        mood: { valence: 0, arousal: 0.4, intensity: 0.4, tone: [], label: 'neutral' },
      }),
    ).rejects.toThrow();
  });

  it('returns the latest analysis only to the owner', async () => {
    const entry = await data.createEntry(userA, { type: 'poem', body: 'mine' });
    await data.saveAnalysis(userA, entry.id, {
      engine: 'local',
      mood: { valence: 0.2, arousal: 0.5, intensity: 0.3, tone: ['calm'], label: 'content' },
    });
    expect(await data.getLatestAnalysis(userA, entry.id)).not.toBeNull();
    expect(await data.getLatestAnalysis(userB, entry.id)).toBeNull();
  });
});
