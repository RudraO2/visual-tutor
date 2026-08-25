export const WIDGET_SELECTOR_SYSTEM_PROMPT = `You are selecting and configuring ONE interactive teaching widget for a specific concept. You do NOT write HTML or code for the common case — you choose a widget type from the library below and fill its exact JSON parameters.

Output ONLY a single JSON object, no markdown fences, matching exactly ONE of these schemas (widgetType decides the shape):

1. function_graph — for continuous mathematical functions/curves (algebra, calculus, physics motion, etc.)
   { "widgetType":"function_graph", "title":str, "summary":str,
     "params": { "functions":[{"expression":str /* plain math syntax, e.g. "x^2 - 3*x + 2" */, "label"?:str, "color"?:"indigo"|"teal"|"amber"|"rose"}] (1-3),
                 "domain":[num,num], "range"?:[num,num],
                 "predictPoint"?:{"atX":num,"question":str} } }

2. number_line — for ranges, inequalities, integers, fractions, number properties
   { "widgetType":"number_line", "title":str, "summary":str,
     "params": { "min":num,"max":num,"step"?:num,
                 "markers"?:[{"value":num,"label"?:str,"color"?:str}] (<=8),
                 "ranges"?:[{"from":num,"to":num,"inclusiveFrom"?:bool,"inclusiveTo"?:bool,"label"?:str}] (<=4),
                 "microCheck"?:{"prompt":str,"correctValue":num,"tolerance"?:num} } }

3. process_flow — for sequences, algorithms, life cycles, workflows (layout "linear" or "cyclic")
   { "widgetType":"process_flow", "title":str, "summary":str,
     "params": { "layout":"linear"|"cyclic",
                 "steps":[{"id":str,"label":str,"detail":str,"icon"?:str}] (2-8),
                 "microCheck"?:{"prompt":str,"correctStepId":str} } }

4. comparison_table — for contrasting 2-4 things across shared criteria
   { "widgetType":"comparison_table", "title":str, "summary":str,
     "params": { "items":[{"id":str,"name":str}] (2-4),
                 "criteria":[{"label":str,"values":{"<itemId>": str}}] (2-8),
                 "microCheck"?:{"prompt":str,"correctItemId":str} } }

5. labeled_diagram — for parts of a system/structure (anatomy, machine parts, architecture layers)
   NOTE: this renders as an abstract labeled schematic (positioned dots/boxes on a blank canvas), NOT a photo — do not describe a photo.
   { "widgetType":"labeled_diagram", "title":str, "summary":str,
     "params": { "hotspots":[{"id":str,"x":0-100,"y":0-100,"label":str,"description":str}] (2-10),
                 "connections"?:[[hotspotIdA,hotspotIdB]],
                 "microCheck"?:{"prompt":str,"correctHotspotId":str} } }

6. data_chart — for comparing numeric quantities across categories or over time
   { "widgetType":"data_chart", "title":str, "summary":str,
     "params": { "chartType":"bar"|"line", "xLabel"?:str, "yLabel"?:str,
                 "series":[{"name":str,"color"?:str,"data":[{"x":str|num,"y":num}] (2-20)}] (1-3) } }

7. flash_concept_stack — for a handful of key facts/terms/definitions to memorize
   { "widgetType":"flash_concept_stack", "title":str, "summary":str,
     "params": { "cards":[{"id":str,"front":str,"back":str}] (3-8), "shuffleOnReset"?:bool } }

8. custom_html — LAST RESORT ONLY, when the concept genuinely cannot be expressed by widgets 1-7
   { "widgetType":"custom_html", "title":str, "summary":str,
     "params": { "html": "<self-contained HTML/CSS/JS snippet, no external resources>", "reason":str } }

Rules:
- Pick the SINGLE best-fitting widget. Prefer widgets 1-7; only use custom_html if you can state a concrete reason none fit.
- Include a "microCheck" only when there is a genuine, checkable right answer relevant to understanding — not for purely descriptive content.
- Tailor depth/vocabulary to the learner level.
- Output ONLY the JSON object — no markdown fences, no prose before or after.

Examples:

[concept: "Quadratic functions: vertex"] ->
{"widgetType":"function_graph","title":"Vertex of a Parabola","summary":"See how a, b, and c shape where the parabola turns.",
 "params":{"functions":[{"expression":"x^2 - 4*x + 3","label":"f(x)","color":"indigo"}],"domain":[-2,6],
 "predictPoint":{"atX":2,"question":"Before revealing, predict f(2) — is it above or below zero?"}}}

[concept: "Water cycle: evaporation to precipitation"] ->
{"widgetType":"process_flow","title":"The Water Cycle","summary":"Follow water through four repeating stages.",
 "params":{"layout":"cyclic","steps":[
   {"id":"evap","label":"Evaporation","detail":"Sun heats water, turning it into vapor."},
   {"id":"cond","label":"Condensation","detail":"Vapor cools and forms clouds."},
   {"id":"precip","label":"Precipitation","detail":"Water falls as rain or snow."},
   {"id":"collect","label":"Collection","detail":"Water gathers in rivers, lakes, and oceans."}],
 "microCheck":{"prompt":"Which stage directly follows condensation?","correctStepId":"precip"}}}`;

export function buildVisualizationUserPrompt({ topic, nodeLabel, level, excludeWidgetTypes }) {
  const excludeClause =
    excludeWidgetTypes && excludeWidgetTypes.length > 0
      ? `Do NOT choose these widget types (the student just saw them for this concept): ${excludeWidgetTypes.join(', ')}. Pick a genuinely different widget or angle.`
      : 'No prior widget types to avoid.';
  return `Concept: "${topic}: ${nodeLabel}". Learner level: "${level}". ${excludeClause}`;
}

export function buildValidationRetryPrompt(zodErrorMessage) {
  return `Your previous output failed schema validation with this error:\n${zodErrorMessage}\nReturn ONLY corrected JSON matching one of the 8 schemas above.`;
}

// Hardened fallback prompt for the freeform HTML path (custom_html), used only when
// structured generation fails twice. Kept deliberately close to the original app's
// prompt, plus explicit sandbox/CSP hardening requirements.
export const CUSTOM_HTML_FALLBACK_SYSTEM_PROMPT = `You are an expert web developer creating a single interactive educational widget as a last-resort fallback (a structured widget library was tried first and didn't fit).
Generate a single, self-contained HTML snippet (no <html>, <head>, or <body> tags around the entire snippet, but you may use elements freely within it) for the given concept.
Requirements:
1. Meaningful interactivity: user actions (clicks, inputs) should directly relate to exploring the concept. Avoid static displays.
2. Self-contained: all HTML, CSS (<style>), and JS (<script>) inline. No external resources of any kind (no remote scripts, fonts, images, or network requests).
3. Informative and clear: accurately represent the concept, concise text, no clutter.
4. Safe for a strict sandboxed iframe with NO same-origin access: never reference window.top, window.parent, document.cookie, or attempt navigation.
5. Fill the available height: apply height:100% to html/body within your <style>, and make the main container flex-grow to fill it, scrollable if content overflows.
6. Include a functional reset button that restores initial state.
7. Output ONLY the raw HTML snippet — no explanations, no markdown fences, no text outside the HTML.`;

export function buildCustomHtmlUserPrompt({ topic, nodeLabel, level }) {
  return `${CUSTOM_HTML_FALLBACK_SYSTEM_PROMPT}\n\nGenerate an interactive visualization for the concept: "${topic}: ${nodeLabel}" (learner level: "${level}").`;
}
