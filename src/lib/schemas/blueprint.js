import { z } from 'zod';

/*
  The Depth Ladder — the contract for Phase A generation.

  One concept, explained at five canonical rungs. This is what makes the depth dial cheap:
  a single generation pass produces the whole ladder, so dragging the dial is a local state
  change (and a postMessage into the sim), never a re-prompt.
*/

// Canonical rungs. 5/10/18 mirror the familiar "ELI5 / ELI10 / ELI18" framing; 14 and 25
// fill the gap between "real terminology" and "where this model actually breaks down".
export const DEPTHS = [5, 10, 14, 18, 25];
export const MIN_DEPTH = DEPTHS[0];
export const MAX_DEPTH = DEPTHS[DEPTHS.length - 1];

export const DEPTH_LABELS = {
  5: 'Like I’m 5',
  10: 'Like I’m 10',
  14: 'Like I’m 14',
  18: 'Like I’m 18',
  25: 'Give me the real thing',
};

const DepthEnum = z.union(DEPTHS.map((d) => z.literal(d)));

/*
  A simplification is a scaffold this rung leans on that a deeper rung takes away.
  Deliberately NOT called a "lie" in the data model: the field is filled by a model, and
  asking it for "the lie" invites flippancy or claims that something true is false. Asking
  what was *left out* yields precise, checkable text. The UI can still be punchy about it.
*/
const SimplificationSchema = z.object({
  claim: z.string().min(1).max(240),
  whatItLeavesOut: z.string().min(1).max(400),
  resolvedAtDepth: DepthEnum,
});

const RungSchema = z.object({
  depth: DepthEnum,
  headline: z.string().min(1).max(120),
  gist: z.string().min(1).max(900),
  simplifications: z.array(SimplificationSchema).max(4).default([]),
});

/*
  Controls are declared here (Phase A) and rendered by the HOST in native chrome — the
  simulation never draws a slider. That single split is what keeps every generated
  explorable visually on-brand instead of looking like eight different AI outputs.
*/
export const ControlSchema = z.object({
  id: z.string().regex(/^[a-z][a-z0-9_]{0,31}$/, 'control id must be snake_case'),
  label: z.string().min(1).max(48),
  kind: z.enum(['slider', 'toggle', 'choice', 'button']),
  min: z.number().optional(),
  max: z.number().optional(),
  step: z.number().positive().optional(),
  unit: z.string().max(12).optional(),
  default: z.union([z.number(), z.boolean(), z.string()]).optional(),
  options: z.array(z.object({ value: z.string(), label: z.string() })).max(6).optional(),
  // Controls can appear as the learner descends deeper — a depth-5 scene stays uncluttered.
  minDepth: DepthEnum.optional(),
});

const StageSchema = z.object({
  kind: z.enum(['sim', 'widget']),
  controls: z.array(ControlSchema).max(5).default([]),
  predictPrompt: z.string().min(1).max(280),
  // Free-text briefs handed to Phase B. Phase A pins the pedagogy so the code model only
  // has to write mechanism — the thing it is actually good at.
  expectedBehavior: z.string().min(1).max(1200),
  visualPlan: z.string().min(1).max(1200),
});

export const BlueprintSchema = z.object({
  concept: z.string().min(1).max(120),
  subject: z.string().min(1).max(60),
  rungs: z.array(RungSchema).min(2).max(5),
  stage: StageSchema,
  relatedConcepts: z.array(z.string().min(1).max(80)).max(6).default([]),
});

export const BlueprintRequestSchema = z.object({
  concept: z.string().trim().min(1).max(160),
  depth: DepthEnum.optional(),
});

export function rungAt(blueprint, depth) {
  if (!blueprint?.rungs?.length) return null;
  return (
    blueprint.rungs.find((r) => r.depth === depth) ||
    // Nearest rung at or below the requested depth, else the shallowest available.
    [...blueprint.rungs].reverse().find((r) => r.depth <= depth) ||
    blueprint.rungs[0]
  );
}

/*
  What the learner is about to *stop* being told, moving from one rung to a deeper one.
  This is the Simplification Ledger — the mechanic a stateless chatbot structurally cannot
  offer, because it has no memory of which scaffold it handed you.
*/
export function ledgerBetween(blueprint, fromDepth, toDepth) {
  if (!blueprint?.rungs?.length || toDepth <= fromDepth) return [];
  return blueprint.rungs
    .filter((r) => r.depth <= fromDepth)
    .flatMap((r) => r.simplifications.map((s) => ({ ...s, introducedAtDepth: r.depth })))
    .filter((s) => s.resolvedAtDepth > fromDepth && s.resolvedAtDepth <= toDepth);
}
