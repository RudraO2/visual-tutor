import { getGroqClient, BLUEPRINT_MODEL } from './_lib/groqClient.js';
import { ApiError, sendError } from './_lib/httpErrors.js';
import { BlueprintRequestSchema, BlueprintSchema } from '../src/lib/schemas/blueprint.js';
import {
  BLUEPRINT_SYSTEM_PROMPT,
  buildBlueprintUserPrompt,
  buildBlueprintRepairPrompt,
} from '../src/lib/prompts/blueprint.js';

/*
  Phase A of explorable generation: the Depth Ladder.

  Fast and structured, so the host can paint a real stage — actual title, actual prose at
  the learner's rung, actual controls, actual prediction — in ~1.5s, instead of showing a
  spinner while a code model works. Phase B (api/simulate.js) then fills the frame.
*/
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return sendError(res, 405, 'method_not_allowed', 'Only POST is supported.');
  }

  const parsedRequest = BlueprintRequestSchema.safeParse(req.body);
  if (!parsedRequest.success) {
    return sendError(res, 400, 'invalid_request', parsedRequest.error.message);
  }
  const { concept } = parsedRequest.data;

  const messages = [
    { role: 'system', content: BLUEPRINT_SYSTEM_PROMPT },
    { role: 'user', content: buildBlueprintUserPrompt({ concept }) },
  ];

  try {
    const groq = getGroqClient();

    for (let attempt = 0; attempt < 2; attempt += 1) {
      let json;
      try {
        const completion = await groq.chat.completions.create({
          messages,
          model: BLUEPRINT_MODEL,
          temperature: 0.5,
          stream: false,
          response_format: { type: 'json_object' },
        });
        const raw = completion.choices[0]?.message?.content;
        if (!raw) throw new Error('No content received from the blueprint model.');
        json = JSON.parse(raw.replace(/^```(?:json)?\s*|\s*```$/g, '').trim());
      } catch (err) {
        console.warn(`blueprint attempt ${attempt + 1} failed:`, err.message);
        if (attempt === 1) throw err;
        continue;
      }

      const parsed = BlueprintSchema.safeParse(json);
      if (parsed.success) return res.status(200).json(parsed.data);

      messages.push({ role: 'assistant', content: JSON.stringify(json) });
      messages.push({ role: 'user', content: buildBlueprintRepairPrompt(parsed.error.message) });
    }

    return sendError(res, 422, 'validation_failed', 'Could not build a valid depth ladder.');
  } catch (err) {
    if (err instanceof ApiError) return sendError(res, err.status, err.code, err.message);
    console.error('blueprint handler error:', err);
    sendError(res, 502, 'upstream_error', err.message || 'Failed to build a depth ladder.');
  }
}
