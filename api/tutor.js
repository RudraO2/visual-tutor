import { z } from 'zod';
import { getGroqClient, CHAT_MODEL } from './_lib/groqClient.js';
import { ApiError, sendError } from './_lib/httpErrors.js';
import { buildChatSystemPrompt } from '../src/lib/prompts/chat.js';

// Message content can be a plain string or (for vision) an array of
// { type: 'text', text } / { type: 'image_url', image_url: { url } } parts.
const MessageContentPart = z.object({
  type: z.enum(['text', 'image_url']),
  text: z.string().optional(),
  image_url: z.object({ url: z.string() }).optional(),
});

const TutorRequestSchema = z.object({
  topic: z.string().trim().min(1).max(120),
  level: z.string().trim().min(1).max(60),
  isPlayful: z.boolean().default(false),
  messages: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.union([z.string(), z.array(MessageContentPart)]),
      }),
    )
    .min(1)
    .max(50),
  context: z
    .object({
      widgetType: z.string(),
      title: z.string(),
      summary: z.string(),
      nodeLabel: z.string(),
    })
    .nullish(),
});

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return sendError(res, 405, 'method_not_allowed', 'Only POST is supported.');
  }

  const parsedRequest = TutorRequestSchema.safeParse(req.body);
  if (!parsedRequest.success) {
    return sendError(res, 400, 'invalid_request', parsedRequest.error.message);
  }
  const { topic, level, isPlayful, messages, context } = parsedRequest.data;

  // The system prompt is always built server-side from trusted fields —
  // never taken verbatim from the client — so a student can't override tutor behavior via chat input.
  const systemPrompt = buildChatSystemPrompt({ topic, level, isPlayful, context });

  try {
    const groq = getGroqClient();
    const stream = await groq.chat.completions.create({
      messages: [{ role: 'system', content: systemPrompt }, ...messages],
      model: CHAT_MODEL,
      max_tokens: 1500,
      stream: true,
    });

    res.writeHead(200, {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-cache',
      'X-Content-Type-Options': 'nosniff',
    });

    for await (const chunk of stream) {
      const token = chunk.choices[0]?.delta?.content;
      if (token) res.write(token);
    }
    res.end();
  } catch (err) {
    if (res.headersSent) {
      // Streaming had already begun — end the connection rather than sending a second response.
      console.error('tutor stream error mid-flight:', err);
      return res.end();
    }
    if (err instanceof ApiError) return sendError(res, err.status, err.code, err.message);
    console.error('tutor handler error:', err);
    sendError(res, 502, 'upstream_error', err.message || 'Failed to reach the tutor model.');
  }
}
