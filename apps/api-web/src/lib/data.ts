import { and, desc, eq, inArray } from 'drizzle-orm';
import type { PgDatabase } from 'drizzle-orm/pg-core';
import type { Analysis, EntryType, WallpaperDesign } from '@artjournal/shared';
import type { JobStatus, WallpaperJobRow } from '@artjournal/shared/db';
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

    /** Persist an AI wallpaper design (verifying entry ownership). */
    async saveDesign(userId: string, entryId: string, design: WallpaperDesign): Promise<void> {
      const owner = await getEntry(userId, entryId);
      if (!owner) throw new NotFoundError();
      await db.insert(schema.wallpaperDesigns).values({ entryId, userId, design });
    },

    /** Latest wallpaper design for an entry, scoped by entry ownership (R1). */
    async getLatestDesign(userId: string, entryId: string): Promise<WallpaperDesign | null> {
      const rows = await db
        .select({ design: schema.wallpaperDesigns.design })
        .from(schema.wallpaperDesigns)
        .innerJoin(schema.entries, eq(schema.wallpaperDesigns.entryId, schema.entries.id))
        .where(and(eq(schema.wallpaperDesigns.entryId, entryId), eq(schema.entries.userId, userId)))
        .orderBy(desc(schema.wallpaperDesigns.createdAt))
        .limit(1);
      return rows[0]?.design ?? null;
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
      meta: Record<string, unknown>,
    ): Promise<string> {
      const owner = await getEntry(userId, entryId);
      if (!owner) throw new NotFoundError();
      const rows = await db
        .insert(schema.wallpapers)
        .values({ userId, entryId, blobUrl, design: meta })
        .returning({ id: schema.wallpapers.id });
      return rows[0]!.id;
    },

    // ---- FLUX image-generation jobs (Phase 4c) ----

    /** Mark this entry's in-flight jobs superseded (Regenerate cancels prior). */
    async supersedeActiveJobs(userId: string, entryId: string): Promise<void> {
      await db
        .update(schema.wallpaperJobs)
        .set({ status: 'superseded' })
        .where(
          and(
            eq(schema.wallpaperJobs.userId, userId),
            eq(schema.wallpaperJobs.entryId, entryId),
            inArray(schema.wallpaperJobs.status, ['queued', 'generating']),
          ),
        );
    },

    async createJob(
      userId: string,
      entryId: string,
      input: { prompt: string; negativePrompt: string; model: string; seed: number },
    ): Promise<WallpaperJobRow> {
      const owner = await getEntry(userId, entryId);
      if (!owner) throw new NotFoundError();
      const rows = await db
        .insert(schema.wallpaperJobs)
        .values({ userId, entryId, status: 'queued', ...input })
        .returning();
      return rows[0]!;
    },

    async getJob(userId: string, jobId: string): Promise<WallpaperJobRow | null> {
      const rows = await db
        .select()
        .from(schema.wallpaperJobs)
        .where(and(eq(schema.wallpaperJobs.id, jobId), eq(schema.wallpaperJobs.userId, userId)))
        .limit(1);
      return rows[0] ?? null;
    },

    async getLatestJob(userId: string, entryId: string): Promise<WallpaperJobRow | null> {
      const rows = await db
        .select()
        .from(schema.wallpaperJobs)
        .where(and(eq(schema.wallpaperJobs.entryId, entryId), eq(schema.wallpaperJobs.userId, userId)))
        .orderBy(desc(schema.wallpaperJobs.createdAt))
        .limit(1);
      return rows[0] ?? null;
    },

    /** Read just the status (used by the latest-wins guard). */
    async getJobStatus(jobId: string): Promise<JobStatus | null> {
      const rows = await db
        .select({ status: schema.wallpaperJobs.status })
        .from(schema.wallpaperJobs)
        .where(eq(schema.wallpaperJobs.id, jobId))
        .limit(1);
      return rows[0]?.status ?? null;
    },

    /** queued → generating (guarded; returns false if already superseded/gone). */
    async startJob(jobId: string): Promise<boolean> {
      const rows = await db
        .update(schema.wallpaperJobs)
        .set({ status: 'generating' })
        .where(and(eq(schema.wallpaperJobs.id, jobId), eq(schema.wallpaperJobs.status, 'queued')))
        .returning({ id: schema.wallpaperJobs.id });
      return rows.length > 0;
    },

    /** generating → succeeded (guarded; false if superseded meanwhile = discard). */
    async succeedJob(jobId: string, blobUrl: string): Promise<boolean> {
      const rows = await db
        .update(schema.wallpaperJobs)
        .set({ status: 'succeeded', blobUrl })
        .where(and(eq(schema.wallpaperJobs.id, jobId), eq(schema.wallpaperJobs.status, 'generating')))
        .returning({ id: schema.wallpaperJobs.id });
      return rows.length > 0;
    },

    async failJob(jobId: string, error: string): Promise<void> {
      await db
        .update(schema.wallpaperJobs)
        .set({ status: 'failed', error })
        .where(
          and(
            eq(schema.wallpaperJobs.id, jobId),
            inArray(schema.wallpaperJobs.status, ['queued', 'generating']),
          ),
        );
    },
  };
}

export type DataLayer = ReturnType<typeof createDataLayer>;
