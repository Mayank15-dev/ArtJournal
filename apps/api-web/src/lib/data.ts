import { and, desc, eq } from 'drizzle-orm';
import type { PgDatabase } from 'drizzle-orm/pg-core';
import type { Analysis, DesignTokens, EntryType } from '@artjournal/shared';
import { schema } from '@artjournal/shared/db';
import { decryptBody, encryptBody } from './crypto';

/**
 * Hardened data-access layer (mitigation R1).
 *
 * Built as a factory over a Drizzle `db` so it can run against the production
 * Neon connection AND a throwaway test Postgres (see data.test.ts). EVERY
 * function REQUIRES `userId` as its first argument and scopes all reads/writes
 * to it. Route handlers call these — never `db` directly. This makes "forgot to
 * scope by user" structurally hard rather than a review judgment.
 */
export type Db = PgDatabase<any, typeof schema>;

export interface EntryDTO {
  id: string;
  type: EntryType;
  body: string;
  language: string;
  createdAt: string;
  updatedAt: string;
}

export class NotFoundError extends Error {
  constructor() {
    super('Not found');
    this.name = 'NotFoundError';
  }
}

function toDTO(row: typeof schema.entries.$inferSelect): EntryDTO {
  return {
    id: row.id,
    type: row.type,
    body: decryptBody(row.body),
    language: row.language,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function createDataLayer(db: Db) {
  async function getEntry(userId: string, entryId: string): Promise<EntryDTO | null> {
    const rows = await db
      .select()
      .from(schema.entries)
      .where(and(eq(schema.entries.id, entryId), eq(schema.entries.userId, userId)))
      .limit(1);
    return rows[0] ? toDTO(rows[0]) : null;
  }

  return {
    getEntry,

    async listEntries(userId: string): Promise<EntryDTO[]> {
      const rows = await db
        .select()
        .from(schema.entries)
        .where(eq(schema.entries.userId, userId))
        .orderBy(desc(schema.entries.createdAt));
      return rows.map(toDTO);
    },

    async createEntry(
      userId: string,
      input: { type: EntryType; body: string; language?: string },
    ): Promise<EntryDTO> {
      const rows = await db
        .insert(schema.entries)
        .values({
          userId,
          type: input.type,
          body: encryptBody(input.body),
          language: input.language ?? 'en',
        })
        .returning();
      return toDTO(rows[0]!);
    },

    async updateEntry(
      userId: string,
      entryId: string,
      input: { body?: string },
    ): Promise<EntryDTO | null> {
      const rows = await db
        .update(schema.entries)
        .set({ ...(input.body !== undefined ? { body: encryptBody(input.body) } : {}) })
        .where(and(eq(schema.entries.id, entryId), eq(schema.entries.userId, userId)))
        .returning();
      return rows[0] ? toDTO(rows[0]) : null;
    },

    async deleteEntry(userId: string, entryId: string): Promise<boolean> {
      const rows = await db
        .delete(schema.entries)
        .where(and(eq(schema.entries.id, entryId), eq(schema.entries.userId, userId)))
        .returning({ id: schema.entries.id });
      return rows.length > 0;
    },

    /** Persist an analysis, verifying the entry belongs to the user first. */
    async saveAnalysis(userId: string, entryId: string, analysis: Analysis): Promise<void> {
      const owner = await getEntry(userId, entryId);
      if (!owner) throw new NotFoundError();
      await db.insert(schema.analyses).values({ entryId, engine: analysis.engine, data: analysis });
    },

    /** Most recent saved analysis for an entry, scoped by entry ownership (R1). */
    async getLatestAnalysis(userId: string, entryId: string): Promise<Analysis | null> {
      const rows = await db
        .select({ data: schema.analyses.data })
        .from(schema.analyses)
        .innerJoin(schema.entries, eq(schema.analyses.entryId, schema.entries.id))
        .where(and(eq(schema.analyses.entryId, entryId), eq(schema.entries.userId, userId)))
        .orderBy(desc(schema.analyses.createdAt))
        .limit(1);
      return rows[0]?.data ?? null;
    },

    async saveWallpaper(
      userId: string,
      entryId: string,
      blobUrl: string,
      designTokens: DesignTokens,
    ): Promise<string> {
      const owner = await getEntry(userId, entryId);
      if (!owner) throw new NotFoundError();
      const rows = await db
        .insert(schema.wallpapers)
        .values({ userId, entryId, blobUrl, designTokens })
        .returning({ id: schema.wallpapers.id });
      return rows[0]!.id;
    },
  };
}

export type DataLayer = ReturnType<typeof createDataLayer>;
