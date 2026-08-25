// Vercel serverless function — proxies chat completions to Groq so the API
// key never reaches the browser. GROQ_API_KEY must be set as a server-only
// env var (no VITE_ prefix) in the Vercel project settings.
import Groq from 'groq-sdk';

// Only the models this app actually uses may be requested, so the proxy
// can't be repurposed to call arbitrary Groq models with this key.
const ALLOWED_MODELS = new Set(['openai/gpt-oss-20b', 'qwen/qwen3.6-27b']);

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed.' });
    return;
  }

  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    res.status(500).json({ error: 'Groq API key not configured on server.' });
    return;
  }

  const { model, messages, temperature, response_format, max_tokens } = req.body || {};

  if (!ALLOWED_MODELS.has(model)) {
    res.status(400).json({ error: 'Model not allowed.' });
    return;
  }
  if (!Array.isArray(messages) || messages.length === 0) {
    res.status(400).json({ error: 'messages is required.' });
    return;
  }

  try {
    const groq = new Groq({ apiKey });
    const completion = await groq.chat.completions.create({
      model,
      messages,
      temperature,
      response_format,
      max_tokens,
    });
    const choice = completion.choices?.[0]?.message;
    if (!choice?.content) {
      res.status(502).json({ error: 'No content received from Groq.' });
      return;
    }
    res.status(200).json({ content: choice.content, role: choice.role || 'assistant' });
  } catch (err) {
    console.error('Groq API error:', err);
    res.status(502).json({ error: err.message || 'Groq request failed.' });
  }
}
