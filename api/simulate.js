import { z } from 'zod';
import { getGeminiClient, SIM_MODEL } from './_lib/geminiClient.js';
import { ApiError, sendError } from './_lib/httpErrors.js';
import { BlueprintSchema } from '../src/lib/schemas/blueprint.js';
import {
  SIMULATION_SYSTEM_PROMPT,
  buildSimulationUserPrompt,
  buildSimulationRepairPrompt,
} from '../src/lib/prompts/simulation.js';

/*
  Phase B: turn a Depth Ladder into one depth-aware simulation.

  The blueprint arrives from the client rather than from a server-side session store, so it
  is re-validated against BlueprintSchema here. That is the injection boundary: the schema's
  length caps bound how much attacker-controlled text can reach the code model, and the
  system prompt is always assembled server-side and never taken from the request.

  Streaming is for progress, not progressive rendering. Half-written HTML is broken markup
  plus half-defined JS, and the runtime only signals ready() at the end, so the host
  accumulates the stream and mounts the frame once. Perceived latency is solved by Phase A
  painting a real stage in ~1.5s, not by showing the learner a document assembling itself.
*/
const SimulateRequestSchema = z.object({
  blueprint: BlueprintSchema,
  repairError: z.string().max(2000).nullish(),
});

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return sendError(res, 405, 'method_not_allowed', 'Only POST is supported.');
  }

  const parsedRequest = SimulateRequestSchema.safeParse(req.body);
  if (!parsedRequest.success) {
    return sendError(res, 400, 'invalid_request', parsedRequest.error.message);
  }
  const { blueprint, repairError } = parsedRequest.data;

  let userPrompt = buildSimulationUserPrompt(blueprint);
  if (repairError) userPrompt += `\n\n${buildSimulationRepairPrompt(repairError)}`;

  try {
    const ai = getGeminiClient();
    const stream = await ai.models.generateContentStream({
      model: SIM_MODEL,
      contents: userPrompt,
      config: {
        systemInstruction: SIMULATION_SYSTEM_PROMPT,
        temperature: 0.6,
        maxOutputTokens: 16384,
      },
    });

    res.writeHead(200, {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-cache',
      'X-Content-Type-Options': 'nosniff',
    });

    let wrote = false;
    for await (const chunk of stream) {
      const text = chunk.text;
      if (text) {
        wrote = true;
        res.write(text);
      }
    }
    if (!wrote) throw new Error('Empty response from the simulation model.');
    res.end();
  } catch (err) {
    if (res.headersSent) {
      console.error('simulate stream error mid-flight:', err);
      return res.end();
    }
    if (err instanceof ApiError) return sendError(res, err.status, err.code, err.message);
    console.error('simulate handler error:', err);
    sendError(res, 502, 'upstream_error', err.message || 'Failed to generate a simulation.');
  }
}
