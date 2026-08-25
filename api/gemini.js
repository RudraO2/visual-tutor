// Vercel serverless function — proxies visualization generation to Gemini so
// the API key never reaches the browser. GEMINI_API_KEY must be set as a
// server-only env var (no VITE_ prefix) in the Vercel project settings.
import { GoogleGenerativeAI } from '@google/generative-ai';

// Alias, not a pinned version — Google hot-swaps this to whatever the
// current Flash-Lite release is (stable/preview/experimental), with 2 weeks'
// notice by email before a breaking change lands behind it.
const MODEL_NAME = 'gemini-flash-lite-latest';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed.' });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.status(500).json({ error: 'Gemini API key not configured on server.' });
    return;
  }

  const { prompt } = req.body || {};
  if (!prompt || typeof prompt !== 'string') {
    res.status(400).json({ error: 'prompt is required.' });
    return;
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: MODEL_NAME });
    const result = await model.generateContent(prompt);
    const response = result.response;

    if (response.promptFeedback?.blockReason) {
      res.status(200).json({ text: '', blockReason: response.promptFeedback.blockReason });
      return;
    }

    res.status(200).json({ text: response.text(), blockReason: null });
  } catch (err) {
    console.error('Gemini API error:', err);
    res.status(502).json({ error: err.message || 'Gemini request failed.' });
  }
}
