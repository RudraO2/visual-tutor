import Groq from 'groq-sdk';
import { ApiError } from './httpErrors.js';
import { isMockAi, createMockGroqClient } from '../../dev/mockAi.js';

let client = null;

// Lazily constructed so a missing key surfaces as a clean request-time error,
// never a build/import-time crash (the app must still build with no secrets set).
export function getGroqClient() {
  if (isMockAi()) return createMockGroqClient();
  if (client) return client;
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    throw new ApiError(500, 'config_error', 'GROQ_API_KEY is not configured on the server.');
  }
  client = new Groq({ apiKey });
  return client;
}

/*
  Model IDs are env-overridable so a Groq deprecation is a config change, not a code change.

  meta-llama/llama-4-scout-17b-16e-instruct was the chat model here until Groq deprecated it
  in June 2026 (llama-3.3-70b-versatile went the same day). Both are replaced by
  openai/gpt-oss-120b, which is Groq's recommended migration target.
*/
export const MINDMAP_MODEL = process.env.GROQ_MINDMAP_MODEL || 'openai/gpt-oss-20b';
export const VISUALIZE_MODEL = process.env.GROQ_VISUALIZE_MODEL || 'openai/gpt-oss-20b';
export const CHAT_MODEL = process.env.GROQ_CHAT_MODEL || 'openai/gpt-oss-120b';

// Phase A of explorable generation. Pedagogy quality here drives everything downstream,
// so this uses the larger model; at ~500 TPS a blueprint still lands inside the ~2s budget.
export const BLUEPRINT_MODEL = process.env.GROQ_BLUEPRINT_MODEL || 'openai/gpt-oss-120b';
