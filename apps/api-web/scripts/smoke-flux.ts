/**
 * Standalone smoke test for the FLUX image path — no app/DB/Clerk.
 * Confirms HF_TOKEN, model, provider, and latency, and writes a PNG to disk.
 *
 * Usage:
 *   pnpm --filter @artjournal/api-web smoke:flux
 *   pnpm --filter @artjournal/api-web smoke:flux "your own prompt"
 *
 * Requires HF_TOKEN (Inference Providers permission) in apps/api-web/.env.
 */
import { writeFileSync } from 'node:fs';
import { FLUX_MODEL, generateImage } from '../src/lib/flux';

const DEFAULT_PROMPT =
  'Ethereal abstract atmospheric scene, calm dawn over still water, warm luminous hopeful, soft volumetric light, painterly, vertical phone wallpaper, no text';
const NEGATIVE = 'text, words, watermark, low quality, blurry, deformed';

async function main() {
  if (!process.env.HF_TOKEN) {
    console.error('✗ HF_TOKEN not set in apps/api-web/.env');
    process.exit(1);
  }
  const prompt = process.argv.slice(2).join(' ') || DEFAULT_PROMPT;
  console.log(`→ model: ${FLUX_MODEL}  provider: ${process.env.FLUX_PROVIDER ?? 'auto'}`);
  console.log(`→ prompt: ${prompt}\n`);

  const start = Date.now();
  const bytes = await generateImage(prompt, NEGATIVE, Math.floor(Math.random() * 1e9));
  const out = `flux-smoke-${Date.now()}.png`;
  writeFileSync(out, Buffer.from(bytes));
  console.log(`✓ generated ${bytes.length} bytes in ${Date.now() - start}ms → ${out}`);
}

main().catch((err) => {
  console.error('✗ flux smoke failed:', err);
  process.exit(1);
});
