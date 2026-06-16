import { sql } from 'drizzle-orm';
import {
  index,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';
import type { Analysis, DesignTokens } from '../types';

export const entryTypeEnum = pgEnum('entry_type', ['page', 'poem']);
export const analysisEngineEnum = pgEnum('analysis_engine', ['local', 'cloud']);

/** One row per Clerk user. `clerkUserId` is the only identity link. */
export const profiles = pgTable(
  'profiles',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    clerkUserId: text('clerk_user_id').notNull().unique(),
    reminderSettings: jsonb('reminder_settings').$type<{
      enabled: boolean;
      hour: number;
      minute: number;
    }>(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('profiles_clerk_idx').on(t.clerkUserId)],
);

export const entries = pgTable(
  'entries',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    type: entryTypeEnum('type').notNull(),
    /** Encrypted at rest (app-level); ciphertext stored here. */
    body: text('body').notNull(),
    language: text('language').notNull().default('en'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  // Hot path: list a user's entries newest-first (mitigation R4).
  (t) => [index('entries_user_created_idx').on(t.userId, t.createdAt.desc())],
);

export const analyses = pgTable(
  'analyses',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    entryId: uuid('entry_id')
      .notNull()
      .references(() => entries.id, { onDelete: 'cascade' }),
    engine: analysisEngineEnum('engine').notNull(),
    /** Full Analysis payload (mood + metrics + optional smile). */
    data: jsonb('data').$type<Analysis>().notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('analyses_entry_idx').on(t.entryId)],
);

export const wallpapers = pgTable(
  'wallpapers',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    entryId: uuid('entry_id')
      .notNull()
      .references(() => entries.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    blobUrl: text('blob_url').notNull(),
    designTokens: jsonb('design_tokens').$type<DesignTokens>().notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('wallpapers_user_created_idx').on(t.userId, t.createdAt.desc())],
);

export type ProfileRow = typeof profiles.$inferSelect;
export type EntryRow = typeof entries.$inferSelect;
export type AnalysisRow = typeof analyses.$inferSelect;
export type WallpaperRow = typeof wallpapers.$inferSelect;

export const schema = { profiles, entries, analyses, wallpapers };
export { sql };
