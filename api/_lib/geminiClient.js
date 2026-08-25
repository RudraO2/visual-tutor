import { GoogleGenerativeAI } from '@google/generative-ai';
import { ApiError } from './httpErrors.js';
import { isMockAi, createMockGeminiModel } from '../../dev/mockAi.js';

let model = null;

const GEMINI_MODEL_NAME = 'gemini-2.0-flash';

export function getGeminiModel() {
  if (isMockAi()) return createMockGeminiModel();
  if (model) return model;
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new ApiError(500, 'config_error', 'GEMINI_API_KEY is not configured on the server.');
  }
  const genAI = new GoogleGenerativeAI(apiKey);
  model = genAI.getGenerativeModel({ model: GEMINI_MODEL_NAME });
  return model;
}
