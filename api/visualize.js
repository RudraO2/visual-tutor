import { getGroqClient, VISUALIZE_MODEL } from './_lib/groqClient.js';
import { getGeminiClient, SIM_MODEL } from './_lib/geminiClient.js';
import { ApiError, sendError } from './_lib/httpErrors.js';
import {
  VisualizeRequestSchema,
  VisualizationResponseSchema,
} from '../src/lib/schemas/visualization.js';
import { SANDBOX_CSP } from '../src/lib/explorable/document.js';
import {
  WIDGET_SELECTOR_SYSTEM_PROMPT,
  buildVisualizationUserPrompt,
  buildValidationRetryPrompt,
  buildCustomHtmlUserPrompt,
} from '../src/lib/prompts/visualization.js';

// Shares the hardened policy used by generated simulations rather than keeping a second,
// looser copy in sync by hand. Notably drops the old `img-src https:`, which was an
// exfiltration channel a widget has no legitimate use for.
const CSP_META = `<meta http-equiv="Content-Security-Policy" content="${SANDBOX_CSP}">`;

function stripFences(text) {
  return text.replace(/^```(?:json|html)?\s*|\s*```$/g, '').trim();
}

async function generateWidgetJson(groq, messages) {
  const completion = await groq.chat.completions.create({
    messages,
    model: VISUALIZE_MODEL,
    temperature: 0.4,
    stream: false,
    response_format: { type: 'json_object' },
  });
  const raw = completion.choices[0]?.message?.content;
  if (!raw) throw new Error('No content received from the visualization model.');
  return JSON.parse(stripFences(raw));
}

async function generateCustomHtmlFallback({ topic, nodeLabel, level }) {
  const ai = getGeminiClient();
  const response = await ai.models.generateContent({
    model: SIM_MODEL,
    contents: buildCustomHtmlUserPrompt({ topic, nodeLabel, level }),
  });
  if (response.promptFeedback?.blockReason) {
    throw new Error(`Visualization blocked: ${response.promptFeedback.blockReason}`);
  }
  const text = response.text;
  if (!text) throw new Error('Empty response from the fallback visualization model.');
  const html = CSP_META + stripFences(text);
  return {
    widgetType: 'custom_html',
    title: nodeLabel,
    summary: 'A custom interactive exploration of this concept.',
    params: { html, reason: 'No library widget fit this concept.' },
  };
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return sendError(res, 405, 'method_not_allowed', 'Only POST is supported.');
  }

  const parsedRequest = VisualizeRequestSchema.safeParse(req.body);
  if (!parsedRequest.success) {
    return sendError(res, 400, 'invalid_request', parsedRequest.error.message);
  }
  const { topic, nodeLabel, level, excludeWidgetTypes } = parsedRequest.data;

  const messages = [
    { role: 'system', content: WIDGET_SELECTOR_SYSTEM_PROMPT },
    {
      role: 'user',
      content: buildVisualizationUserPrompt({ topic, nodeLabel, level, excludeWidgetTypes }),
    },
  ];

  try {
    const groq = getGroqClient();

    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        const json = await generateWidgetJson(groq, messages);
        const parsed = VisualizationResponseSchema.safeParse(json);
        if (parsed.success) {
          const data = parsed.data;
          if (data.widgetType === 'custom_html') {
            data.params.html = CSP_META + data.params.html;
          }
          return res.status(200).json(data);
        }
        messages.push({ role: 'assistant', content: JSON.stringify(json) });
        messages.push({ role: 'user', content: buildValidationRetryPrompt(parsed.error.message) });
      } catch (err) {
        // JSON.parse failure or upstream hiccup — fall through to retry, then fallback.
        console.warn('visualize widget-selection attempt failed:', err.message);
      }
    }

    // Both structured attempts failed — hardened freeform-HTML fallback.
    const fallback = await generateCustomHtmlFallback({ topic, nodeLabel, level });
    res.status(200).json(fallback);
  } catch (err) {
    if (err instanceof ApiError) return sendError(res, err.status, err.code, err.message);
    console.error('visualize handler error:', err);
    sendError(res, 503, 'all_generation_failed', err.message || 'Failed to generate a visualization.');
  }
}
