/**
 * Standalone smoke test for the cloud SMILE path — no Clerk, no DB.
 * Verifies AI Gateway connectivity, the model slug, and that the model returns
 * a response matching cloudAnalysisSchema (mood + SMILE).
 *
 * Usage:
 *   pnpm --filter @artjournal/api-web smoke:smile
 *   pnpm --filter @artjournal/api-web smoke:smile "your own poem here"
 *
 * Requires AI_GATEWAY_API_KEY in apps/api-web/.env (loaded via --env-file).
 */
import { analyzeSmile, describeProvider } from '../src/lib/ai';

const DEFAULT_POEM = `Hope is the thing with feathers
That perches in the soul,
And sings the tune without the words,
And never stops at all.`;

async function main() {
  const poem = process.argv.slice(2).join(' ') || DEFAULT_POEM;

  // Either a local OpenAI-compatible server (LLM_BASE_URL) or the AI Gateway.
  if (!process.env.LLM_BASE_URL && !process.env.AI_GATEWAY_API_KEY) {
    console.error('✗ Set LLM_BASE_URL (local) or AI_GATEWAY_API_KEY (cloud) in apps/api-web/.env');
    process.exit(1);
  }

  console.log(`→ provider: ${describeProvider()}`);
  console.log(`→ poem:\n${poem}\n`);

  const start = Date.now();
  const object = await analyzeSmile(false, poem);

  console.log(`✓ valid SMILE response in ${Date.now() - start}ms\n`);
  console.log(JSON.stringify(object, null, 2));
}

main().catch((err) => {
  console.error('✗ smoke test failed:', err);
  process.exit(1);
});
