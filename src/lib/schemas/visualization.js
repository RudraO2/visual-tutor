import { z } from 'zod';

export const WIDGET_TYPES = [
  'function_graph',
  'number_line',
  'process_flow',
  'comparison_table',
  'labeled_diagram',
  'data_chart',
  'flash_concept_stack',
  'custom_html',
];

export const VisualizeRequestSchema = z.object({
  topic: z.string().trim().min(1).max(120),
  nodeLabel: z.string().trim().min(1).max(80),
  level: z.string().trim().min(1).max(60),
  isPlayful: z.boolean().default(false),
  excludeWidgetTypes: z.array(z.enum(WIDGET_TYPES)).default([]),
});

const Base = {
  title: z.string().trim().min(1).max(80),
  summary: z.string().trim().min(1).max(240),
};
const Color = z.enum(['indigo', 'teal', 'amber', 'rose']).optional();

export const FunctionGraphSchema = z.object({
  widgetType: z.literal('function_graph'),
  ...Base,
  params: z.object({
    functions: z
      .array(
        z.object({
          expression: z.string().trim().min(1).max(120),
          label: z.string().trim().max(40).optional(),
          color: Color,
        }),
      )
      .min(1)
      .max(3),
    domain: z.tuple([z.number(), z.number()]).default([-10, 10]),
    range: z.tuple([z.number(), z.number()]).optional(),
    predictPoint: z
      .object({ atX: z.number(), question: z.string().trim().max(160) })
      .optional(),
  }),
});

export const NumberLineSchema = z.object({
  widgetType: z.literal('number_line'),
  ...Base,
  params: z.object({
    min: z.number(),
    max: z.number(),
    step: z.number().positive().default(1),
    markers: z
      .array(
        z.object({
          value: z.number(),
          label: z.string().trim().max(30).optional(),
          color: Color,
        }),
      )
      .max(8)
      .default([]),
    ranges: z
      .array(
        z.object({
          from: z.number(),
          to: z.number(),
          inclusiveFrom: z.boolean().default(true),
          inclusiveTo: z.boolean().default(true),
          label: z.string().trim().max(30).optional(),
        }),
      )
      .max(4)
      .default([]),
    microCheck: z
      .object({
        prompt: z.string().trim().max(160),
        correctValue: z.number(),
        tolerance: z.number().nonnegative().default(0),
      })
      .optional(),
  }),
});

export const ProcessFlowSchema = z.object({
  widgetType: z.literal('process_flow'),
  ...Base,
  params: z.object({
    layout: z.enum(['linear', 'cyclic']).default('linear'),
    steps: z
      .array(
        z.object({
          id: z.string().min(1),
          label: z.string().trim().max(60),
          detail: z.string().trim().max(300),
          icon: z.string().max(30).optional(),
        }),
      )
      .min(2)
      .max(8),
    microCheck: z
      .object({ prompt: z.string().trim().max(160), correctStepId: z.string() })
      .optional(),
  }),
});

export const ComparisonTableSchema = z.object({
  widgetType: z.literal('comparison_table'),
  ...Base,
  params: z.object({
    items: z
      .array(z.object({ id: z.string().min(1), name: z.string().trim().max(40) }))
      .min(2)
      .max(4),
    criteria: z
      .array(
        z.object({
          label: z.string().trim().max(40),
          values: z.record(z.string(), z.string().trim().max(120)),
        }),
      )
      .min(2)
      .max(8),
    microCheck: z
      .object({ prompt: z.string().trim().max(160), correctItemId: z.string() })
      .optional(),
  }),
});

export const LabeledDiagramSchema = z.object({
  widgetType: z.literal('labeled_diagram'),
  ...Base,
  params: z.object({
    hotspots: z
      .array(
        z.object({
          id: z.string().min(1),
          x: z.number().min(0).max(100),
          y: z.number().min(0).max(100),
          label: z.string().trim().max(40),
          description: z.string().trim().max(200),
        }),
      )
      .min(2)
      .max(10),
    connections: z.array(z.tuple([z.string(), z.string()])).max(12).default([]),
    microCheck: z
      .object({ prompt: z.string().trim().max(160), correctHotspotId: z.string() })
      .optional(),
  }),
});

export const DataChartSchema = z.object({
  widgetType: z.literal('data_chart'),
  ...Base,
  params: z.object({
    chartType: z.enum(['bar', 'line']),
    xLabel: z.string().trim().max(30).optional(),
    yLabel: z.string().trim().max(30).optional(),
    series: z
      .array(
        z.object({
          name: z.string().trim().max(30),
          color: Color,
          data: z
            .array(z.object({ x: z.union([z.string(), z.number()]), y: z.number() }))
            .min(2)
            .max(20),
        }),
      )
      .min(1)
      .max(3),
  }),
});

export const FlashConceptStackSchema = z.object({
  widgetType: z.literal('flash_concept_stack'),
  ...Base,
  params: z.object({
    cards: z
      .array(
        z.object({
          id: z.string().min(1),
          front: z.string().trim().max(80),
          back: z.string().trim().max(300),
        }),
      )
      .min(3)
      .max(8),
    shuffleOnReset: z.boolean().default(true),
  }),
});

export const CustomHtmlSchema = z.object({
  widgetType: z.literal('custom_html'),
  ...Base,
  params: z.object({
    html: z.string().min(1).max(20000),
    reason: z.string().trim().max(200).default('No library widget fit this concept.'),
  }),
});

export const VisualizationResponseSchema = z.discriminatedUnion('widgetType', [
  FunctionGraphSchema,
  NumberLineSchema,
  ProcessFlowSchema,
  ComparisonTableSchema,
  LabeledDiagramSchema,
  DataChartSchema,
  FlashConceptStackSchema,
  CustomHtmlSchema,
]);
