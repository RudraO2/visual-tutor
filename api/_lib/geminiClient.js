import { GoogleGenAI } from '@google/genai';
import { ApiError } from './httpErrors.js';
import { isMockAi, createMockGeminiClient } from '../../dev/mockAi.js';

let client = null;

/*
  Model IDs are aliases by default, not pinned versions.

  This project has already been bitten twice by pinned/retired models (llama-4-scout and
  llama-3.3-70b were both deprecated on Groq in June 2026, and gemini-2.0-flash is two
  generations behind on code generation). An alias tracks Google's current Flash model, so
  the app self-heals as models roll over instead of silently rotting.

  Pin explicitly via env when you need reproducibility — e.g. GEMINI_SIM_MODEL=gemini-3.6-flash.
*/
export const SIM_MODEL = process.env.GEMINI_SIM_MODEL || 'gemini-flash-latest';

export function getGeminiClient() {
  if (isMockAi()) return createMockGeminiClient();
  if (client) return client;
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new ApiError(500, 'config_error', 'GEMINI_API_KEY is not configured on the server.');
  }
  client = new GoogleGenAI({ apiKey });
  return client;
}
