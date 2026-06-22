import { InferenceClient } from '@huggingface/inference';

export const FLUX_MODEL = process.env.FLUX_MODEL ?? 'black-forest-labs/FLUX.1-schnell';
export const imageGenEnabled = () =>
  process.env.IMAGE_GEN_ENABLED !== 'false' && !!process.env.HF_TOKEN;

/**
 * Generate a wallpaper image from a prompt via HF Inference Providers
 * (default FLUX.1-schnell: 4 steps, guidance 0, Apache-2.0). Provider/model/
 * params are env-configurable so FLUX.2-dev or a self-hosted route is a swap.
 * Returns raw PNG/JPEG bytes. Throws on failure (caller handles fallback — R3/R10).
 */
export async function generateImage(
  prompt: string,
  negativePrompt: string,
  seed: number,
): Promise<Uint8Array> {
  const token = process.env.HF_TOKEN;
  if (!token) throw new Error('HF_TOKEN not set');

  const client = new InferenceClient(token);
  const provider = process.env.FLUX_PROVIDER || undefined;
  const steps = Number(process.env.FLUX_STEPS ?? 4);
  const guidance = Number(process.env.FLUX_GUIDANCE ?? 0);
  const width = Number(process.env.FLUX_WIDTH ?? 768);
  const height = Number(process.env.FLUX_HEIGHT ?? 1344);

  const result = (await client.textToImage({
    model: FLUX_MODEL,
    ...(provider ? { provider: provider as never } : {}),
    inputs: prompt,
    parameters: {
      negative_prompt: negativePrompt,
      num_inference_steps: steps,
      guidance_scale: guidance,
      width,
      height,
      seed,
    },
  })) as unknown;

  // The JS client returns a Blob of image bytes (handle string fallback too).
  if (result instanceof Blob) {
    return new Uint8Array(await result.arrayBuffer());
  }
  if (typeof result === 'string') {
    // Some providers may return a base64 data URL.
    const b64 = result.startsWith('data:') ? result.split(',')[1]! : result;
    return new Uint8Array(Buffer.from(b64, 'base64'));
  }
  throw new Error('Unexpected textToImage result type');
}
