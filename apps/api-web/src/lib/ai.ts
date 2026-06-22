import { createOpenAICompatible } from '@ai-sdk/openai-compatible';
import { generateText, type LanguageModel } from 'ai';
import {
  SMILE_SYSTEM_PROMPT,
  WALLPAPER_DESIGN_SYSTEM_PROMPT,
  cloudAnalysisSchema,
  wallpaperDesignSchema,
  type CloudAnalysisResult,
  type WallpaperDesign,
} from '@artjournal/shared';

/**
 * Resolve the SMILE model, provider-agnostic.
 *
 * - If LLM_BASE_URL is set → talk to any OpenAI-compatible server (LM Studio,
 *   Ollama, vLLM, etc.). Lets you run a local model with no API key / billing.
 * - Otherwise → a plain "creator/model" string routed through the Vercel AI
 *   Gateway (e.g. "anthropic/claude-haiku-4-5").
 *
 * `deep` selects SMILE_DEEP_MODEL when configured (cloud only); local setups
 * usually run a single model.
 */
export function getSmileModel(deep: boolean): LanguageModel {
  const modelId =
    (deep ? process.env.SMILE_DEEP_MODEL : undefined) ??
    process.env.SMILE_MODEL ??
    'anthropic/claude-haiku-4-5';

  const baseURL = process.env.LLM_BASE_URL;
  if (baseURL) {
    const local = createOpenAICompatible({
      name: process.env.LLM_PROVIDER_NAME ?? 'local',
      baseURL,
      apiKey: process.env.LLM_API_KEY ?? 'not-needed',
    });
    return local(modelId);
  }

  // Plain string → Vercel AI Gateway (needs AI_GATEWAY_API_KEY).
  return modelId;
}

/** Human-readable description of the active provider, for logs/smoke output. */
export function describeProvider(): string {
  return process.env.LLM_BASE_URL
    ? `openai-compatible @ ${process.env.LLM_BASE_URL} (${process.env.SMILE_MODEL ?? '?'})`
    : `ai-gateway (${process.env.SMILE_MODEL ?? 'anthropic/claude-haiku-4-5'})`;
}

// Compact shape hint appended to the prompt so any model (local or hosted)
// returns the exact JSON we validate — avoids provider-specific structured
// output modes (some servers only accept response_format json_schema/text).
const JSON_SHAPE = `Respond with ONLY a JSON object (no markdown, no code fences, no commentary) of this exact shape:
{"mood":{"valence":number(-1..1),"arousal":number(0..1),"intensity":number(0..1),"tone":[string],"label":string},
"smile":{"structure":string,"meaning":string,"imagery":string,"language":string,"effect":string,"imageryTags":[string],"paletteKeywords":[string],"typographyKeywords":[string]}}`;

/** Strip reasoning tags / code fences and isolate the JSON object. */
function extractJson(raw: string): string {
  const noThink = raw.replace(/<think>[\s\S]*?<\/think>/gi, '');
  const noFence = noThink.replace(/```(?:json)?/gi, '');
  const start = noFence.indexOf('{');
  const end = noFence.lastIndexOf('}');
  if (start < 0 || end < 0) throw new Error('No JSON object in model output');
  return noFence.slice(start, end + 1);
}

/**
 * Run SMILE analysis via plain text generation + manual JSON parse + Zod
 * validation. Portable across LM Studio, Ollama, vLLM, and the AI Gateway.
 * Throws if the model output is not valid SMILE JSON (caller retries / falls
 * back on-device — mitigation R3).
 */
export async function analyzeSmile(deep: boolean, text: string): Promise<CloudAnalysisResult> {
  const { text: out } = await generateText({
    model: getSmileModel(deep),
    system: SMILE_SYSTEM_PROMPT,
    // /no_think disables Qwen3 reasoning (huge speedup on local models); ignored
    // by other models. maxOutputTokens caps decode time.
    prompt: `/no_think\nPoem:\n\n${text}\n\n${JSON_SHAPE}`,
    maxOutputTokens: 900,
  });
  return cloudAnalysisSchema.parse(JSON.parse(extractJson(out)));
}

/**
 * Art-director pass: the model designs a wallpaper (palette, an original written
 * line, font, motif, composition) from the entry's meaning. Validated by Zod;
 * caller retries / falls back to a heuristic design (R3).
 */
export async function analyzeWallpaperDesign(text: string): Promise<WallpaperDesign> {
  const { text: out } = await generateText({
    model: getSmileModel(false),
    system: WALLPAPER_DESIGN_SYSTEM_PROMPT,
    prompt: `/no_think\nJournal entry:\n\n${text}\n\nReturn ONLY the JSON design object.`,
    maxOutputTokens: 600,
  });
  return wallpaperDesignSchema.parse(JSON.parse(extractJson(out)));
}
