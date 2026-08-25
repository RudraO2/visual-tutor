// Thin wrapper around the /api/* serverless proxies (see /api/groq.js,
// /api/gemini.js). No API keys live in this file or anywhere else in the
// client bundle — they stay server-side.
async function postJson(url, body) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request to ${url} failed (${res.status}).`);
  }
  return data;
}

// payload: { model, messages, temperature?, response_format?, max_tokens? }
// resolves to { content, role }
export const callGroq = (payload) => postJson('/api/groq', payload);

// resolves to { text, blockReason }
export const callGemini = (prompt) => postJson('/api/gemini', { prompt });
