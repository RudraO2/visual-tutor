import { DEPTHS, DEPTH_LABELS } from '../schemas/blueprint.js';

/*
  Phase A: one fast structured pass that produces the whole Depth Ladder.

  It carries the pedagogy (what each rung says, what each rung hides, what the learner
  manipulates, what they predict) so that Phase B only has to write mechanism. It also
  produces the Simplification Ledger, which is the product's differentiating mechanic and
  the thing a stateless chatbot cannot offer.
*/

const RUNG_GUIDE = DEPTHS.map((d) => `  ${d} — ${DEPTH_LABELS[d]}`).join('\n');

export const BLUEPRINT_SYSTEM_PROMPT = `You design "depth ladders": one concept explained at five increasing depths, plus a plan for a single interactive simulation that expresses all five.

Output ONLY a JSON object. No markdown fences, no prose before or after.

## Shape

{
  "concept": "canonical name of the concept, corrected and specific",
  "subject": "physics | biology | mathematics | chemistry | computing | economics | ...",
  "rungs": [
    { "depth": 5|10|14|18|25,
      "headline": "the one-line version at this depth",
      "gist": "2-4 sentences. Speak AT this level, do not describe the level.",
      "simplifications": [
        { "claim": "the scaffold this rung leans on, quoted as the learner would hear it",
          "whatItLeavesOut": "specifically what is missing or wrong about it, and why that is fine for now",
          "resolvedAtDepth": 10|14|18|25 }
      ] }
  ],
  "stage": {
    "kind": "sim",
    "controls": [
      { "id": "snake_case", "label": "Short Label", "kind": "slider|toggle|choice|button",
        "min": n, "max": n, "step": n, "unit": "m/s", "default": n,
        "options": [{"value":"a","label":"A"}],
        "minDepth": 14 }
    ],
    "predictPrompt": "a question with a real answer the learner commits to before the reveal",
    "expectedBehavior": "what the simulation computes and how it changes with each control and each depth",
    "visualPlan": "what is on screen, and what is added or removed at each depth"
  },
  "relatedConcepts": ["adjacent concepts worth exploring next"]
}

## The rungs

${RUNG_GUIDE}

Include 4-5 rungs. Always include 5 and 25. Each rung must be a genuine re-explanation, not the previous one with harder words bolted on. Depth 5 may use a concrete everyday analogy; depth 25 must be the real thing including where the standard model breaks down.

Write the gist AT the target level. For depth 5 that means short sentences and concrete nouns a child has touched. Never write "at this level, we can say that..." — just say it.

## The simplifications are the point

Every rung below 25 leans on scaffolding. Name it explicitly.

This is the product's core mechanic: when a learner climbs from depth 5 to depth 14, we show them exactly which crutch we are taking away and why. So each simplification must be:

- **Specific.** "We said current is water in a pipe. Water pushes from behind; charge is pushed by a field that fills the whole wire at once, which is why a light turns on instantly even though electrons crawl." Not "this is simplified."
- **Honest about its value.** A good scaffold is not a mistake — it is the thing that makes the real version learnable. Say what it buys.
- **Correctly placed.** resolvedAtDepth is the FIRST rung that no longer needs the crutch.

Depth 25's simplifications array is usually empty. If the real model still hides something (an effective theory, a mean-field approximation, an assumption of equilibrium), say so — that is often the most interesting entry in the whole ladder.

## The controls

At most 5. These are rendered by the host in native chrome, not by the simulation.

Every control must change something a learner can SEE and REASON about. A control that only changes appearance is wasted. Prefer the two or three variables the concept genuinely turns on.

Use minDepth to keep the shallow scene uncluttered — a depth-5 learner should see one or two controls, a depth-25 learner can handle five.

## The prediction

One question with a real, checkable answer, about what will happen when the learner acts. It should be answerable by intuition at depth 5 and by calculation at depth 25 — the SAME question, if you can manage it, because noticing that your naive guess was right for the wrong reason is a genuine learning moment.

Never ask "what do you think will happen?" with no anchor. Ask something specific: which direction, which is larger, at what point it flips.`;

export function buildBlueprintUserPrompt({ concept }) {
  return `Build the depth ladder for: "${concept}"`;
}

export function buildBlueprintRepairPrompt(zodErrorMessage) {
  return `Your previous output failed schema validation:

${zodErrorMessage}

Return ONLY corrected JSON matching the required shape.`;
}
