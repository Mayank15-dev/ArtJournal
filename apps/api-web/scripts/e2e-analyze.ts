/**
 * End-to-end backend check for the poem SMILE flow — exercises the real chain
 * the app hits, minus the Clerk HTTP hop:
 *   Neon DB + at-rest encryption → local/cloud LLM → persist → retrieve.
 *
 * Usage: pnpm --filter @artjournal/api-web e2e:analyze
 * Requires DATABASE_URL + a SMILE provider (LLM_BASE_URL or AI_GATEWAY_API_KEY).
 */
import { eq } from 'drizzle-orm';
import { db, schema } from '../src/lib/db';
import { createDataLayer } from '../src/lib/data';
import { analyzeSmile, describeProvider } from '../src/lib/ai';

const POEM = `The fog comes
on little cat feet.
It sits looking
over harbor and city
on silent haunches
and then moves on.`;

async function main() {
  console.log(`→ provider: ${describeProvider()}`);
  const data = createDataLayer(db);

  // Dedicated test profile (idempotent).
  await db
    .insert(schema.profiles)
    .values({ clerkUserId: 'e2e-smoke-user' })
    .onConflictDoNothing();
  const [profile] = await db
    .select({ id: schema.profiles.id })
    .from(schema.profiles)
    .where(eq(schema.profiles.clerkUserId, 'e2e-smoke-user'))
    .limit(1);
  const userId = profile!.id;

  const entry = await data.createEntry(userId, { type: 'poem', body: POEM });
  console.log(`✓ created poem entry ${entry.id} (body encrypted at rest)`);

  console.log('… running SMILE (first call warms the model)');
  const t = Date.now();
  const result = await analyzeSmile(true, entry.body);
  await data.saveAnalysis(userId, entry.id, {
    engine: 'cloud',
    mood: result.mood,
    smile: result.smile,
  });
  console.log(`✓ analyzed + persisted in ${Date.now() - t}ms`);

  const saved = await data.getLatestAnalysis(userId, entry.id);
  console.log(`✓ retrieved persisted analysis (engine=${saved?.engine})\n`);
  console.log(JSON.stringify(saved, null, 2));

  // Clean up the test entry (cascades to its analysis).
  await data.deleteEntry(userId, entry.id);
  console.log('\n✓ cleaned up test entry');
  process.exit(0);
}

main().catch((err) => {
  console.error('✗ e2e failed:', err);
  process.exit(1);
});
