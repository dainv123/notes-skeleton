/** Server-only AI configuration. Never expose keys to the client. */

export const AI_MODEL = process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini";

export const AI_REQUEST_TIMEOUT_MS = 45_000;
export const AI_TOOL_TIMEOUT_MS = 10_000;
export const AI_MAX_MESSAGE_CHARS = 4_000;
export const AI_MAX_STEPS = 5;
export const AI_SEARCH_LIMIT_CAP = 20;
export const AI_RATE_LIMIT_WINDOW_MS = 60_000;
export const AI_RATE_LIMIT_MAX = 20;

export function hasOpenAIKey(): boolean {
  return Boolean(process.env.OPENAI_API_KEY?.trim());
}

export function getOpenAIApiKey(): string | null {
  const key = process.env.OPENAI_API_KEY?.trim();
  return key || null;
}
