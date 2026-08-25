import { getGroqClient, MINDMAP_MODEL } from './_lib/groqClient.js';
import { ApiError, sendError } from './_lib/httpErrors.js';
import { MindMapRequestSchema, MindMapResponseSchema } from '../src/lib/schemas/mindmap.js';
import { MINDMAP_SYSTEM_PROMPT, buildMindMapUserPrompt } from '../src/lib/prompts/mindmap.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return sendError(res, 405, 'method_not_allowed', 'Only POST is supported.');
  }

  const parsedRequest = MindMapRequestSchema.safeParse(req.body);
  if (!parsedRequest.success) {
    return sendError(res, 400, 'invalid_request', parsedRequest.error.message);
  }
  const { topic, level } = parsedRequest.data;

  try {
    const groq = getGroqClient();
    const completion = await groq.chat.completions.create({
      messages: [
        { role: 'system', content: MINDMAP_SYSTEM_PROMPT },
        { role: 'user', content: buildMindMapUserPrompt({ topic, level }) },
      ],
      model: MINDMAP_MODEL,
      temperature: 0.3,
      stream: false,
      response_format: { type: 'json_object' },
    });

    const raw = completion.choices[0]?.message?.content;
    if (!raw) {
      return sendError(res, 502, 'upstream_error', 'No content received from the mind map model.');
    }

    let json;
    try {
      json = JSON.parse(raw.replace(/^```(?:json)?\s*|\s*```$/g, '').trim());
    } catch {
      return sendError(res, 422, 'validation_failed', 'Mind map response was not valid JSON.');
    }

    const parsed = MindMapResponseSchema.safeParse(json);
    if (!parsed.success) {
      return sendError(res, 422, 'validation_failed', parsed.error.message);
    }

    res.status(200).json(parsed.data);
  } catch (err) {
    if (err instanceof ApiError) return sendError(res, err.status, err.code, err.message);
    console.error('mindmap handler error:', err);
    sendError(res, 502, 'upstream_error', err.message || 'Failed to generate mind map.');
  }
}
