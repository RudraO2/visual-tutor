import { z } from 'zod';

export const MindMapRequestSchema = z.object({
  topic: z.string().trim().min(1).max(120),
  level: z.string().trim().min(1).max(60),
  isPlayful: z.boolean().default(false),
});

export const MindMapResponseSchema = z.object({
  nodes: z
    .array(
      z.object({
        id: z.string().min(1),
        data: z.object({ label: z.string().min(1).max(60) }),
        position: z.object({ x: z.number(), y: z.number() }),
      }),
    )
    .min(3)
    .max(20),
  edges: z
    .array(
      z.object({
        id: z.string().min(1),
        source: z.string().min(1),
        target: z.string().min(1),
      }),
    )
    .min(2)
    .max(30),
});
