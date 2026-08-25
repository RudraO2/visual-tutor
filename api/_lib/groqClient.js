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

export const MINDMAP_MODEL = 'openai/gpt-oss-20b';
export const VISUALIZE_MODEL = 'openai/gpt-oss-20b';
export const CHAT_MODEL = 'meta-llama/llama-4-scout-17b-16e-instruct';
