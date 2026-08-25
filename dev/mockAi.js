// Canned AI responses used when MOCK_AI=1, so the entire app (mind map -> node click ->
// all 8 widget renderers -> microCheck -> mastery -> "explain differently" -> chat) can be
// exercised end-to-end in local dev with zero real API keys. Real validation/retry logic in
// api/*.js still runs for real against this canned data.

const MIND_MAP_FIXTURE = {
  nodes: [
    { id: 'root', data: { label: 'Photosynthesis' }, position: { x: 0, y: 0 } },
    { id: 'light', data: { label: 'Light-Dependent Reactions' }, position: { x: -300, y: -150 } },
    { id: 'calvin', data: { label: 'Calvin Cycle' }, position: { x: 300, y: -150 } },
    { id: 'chlorophyll', data: { label: 'Chlorophyll & Pigments' }, position: { x: -300, y: 150 } },
    { id: 'factors', data: { label: 'Limiting Factors' }, position: { x: 300, y: 150 } },
    { id: 'equation', data: { label: 'Overall Chemical Equation' }, position: { x: 0, y: -300 } },
  ],
  edges: [
    { id: 'e1', source: 'root', target: 'light' },
    { id: 'e2', source: 'root', target: 'calvin' },
    { id: 'e3', source: 'root', target: 'chlorophyll' },
    { id: 'e4', source: 'root', target: 'factors' },
    { id: 'e5', source: 'root', target: 'equation' },
  ],
};

const WIDGET_FIXTURES = {
  function_graph: {
    widgetType: 'function_graph',
    title: 'Vertex of a Parabola',
    summary: 'See how a, b, and c shape where the parabola turns.',
    params: {
      functions: [{ expression: 'x^2 - 4*x + 3', label: 'f(x)', color: 'indigo' }],
      domain: [-2, 6],
      predictPoint: { atX: 2, question: 'Before revealing, predict f(2) — above or below zero?' },
    },
  },
  number_line: {
    widgetType: 'number_line',
    title: 'Solving an Inequality',
    summary: 'Where does x > 2 live on the number line?',
    params: {
      min: -10,
      max: 10,
      step: 1,
      markers: [{ value: 2, label: '2', color: 'amber' }],
      ranges: [{ from: 2, to: 10, inclusiveFrom: false, inclusiveTo: true, label: 'x > 2' }],
      microCheck: { prompt: 'Is x = 2 included in this range?', correctValue: 0, tolerance: 0 },
    },
  },
  process_flow: {
    widgetType: 'process_flow',
    title: 'The Water Cycle',
    summary: 'Follow water through four repeating stages.',
    params: {
      layout: 'cyclic',
      steps: [
        { id: 'evap', label: 'Evaporation', detail: 'Sun heats water, turning it into vapor.' },
        { id: 'cond', label: 'Condensation', detail: 'Vapor cools and forms clouds.' },
        { id: 'precip', label: 'Precipitation', detail: 'Water falls as rain or snow.' },
        { id: 'collect', label: 'Collection', detail: 'Water gathers in rivers, lakes, and oceans.' },
      ],
      microCheck: { prompt: 'Which stage directly follows condensation?', correctStepId: 'precip' },
    },
  },
  comparison_table: {
    widgetType: 'comparison_table',
    title: 'Mitosis vs. Meiosis',
    summary: 'Two ways cells divide — compare their key traits.',
    params: {
      items: [{ id: 'mitosis', name: 'Mitosis' }, { id: 'meiosis', name: 'Meiosis' }],
      criteria: [
        { label: 'Daughter cells', values: { mitosis: '2, identical', meiosis: '4, genetically distinct' } },
        { label: 'Purpose', values: { mitosis: 'Growth & repair', meiosis: 'Sexual reproduction' } },
      ],
      microCheck: { prompt: 'Which process produces 4 daughter cells?', correctItemId: 'meiosis' },
    },
  },
  labeled_diagram: {
    widgetType: 'labeled_diagram',
    title: 'Parts of a Plant Cell',
    summary: 'Explore the key organelles and their roles.',
    params: {
      hotspots: [
        { id: 'nucleus', x: 50, y: 40, label: 'Nucleus', description: 'Contains the cell’s DNA.' },
        { id: 'chloroplast', x: 25, y: 65, label: 'Chloroplast', description: 'Site of photosynthesis.' },
        { id: 'wall', x: 10, y: 20, label: 'Cell Wall', description: 'Rigid outer structure for support.' },
      ],
      connections: [['nucleus', 'chloroplast']],
      microCheck: { prompt: 'Which organelle performs photosynthesis?', correctHotspotId: 'chloroplast' },
    },
  },
  data_chart: {
    widgetType: 'data_chart',
    title: 'Population Growth Over Time',
    summary: 'Compare growth curves under two conditions.',
    params: {
      chartType: 'line',
      xLabel: 'Year',
      yLabel: 'Population (millions)',
      series: [
        { name: 'Unlimited resources', color: 'teal', data: [{ x: '2020', y: 2 }, { x: '2021', y: 4 }, { x: '2022', y: 8 }, { x: '2023', y: 16 }] },
        { name: 'Limited resources', color: 'rose', data: [{ x: '2020', y: 2 }, { x: '2021', y: 3.5 }, { x: '2022', y: 4.5 }, { x: '2023', y: 5 }] },
      ],
    },
  },
  flash_concept_stack: {
    widgetType: 'flash_concept_stack',
    title: 'Key Photosynthesis Terms',
    summary: 'Flip through the core vocabulary.',
    params: {
      cards: [
        { id: 'c1', front: 'Chlorophyll', back: 'The green pigment that absorbs light energy for photosynthesis.' },
        { id: 'c2', front: 'Stomata', back: 'Small pores in leaves that allow gas exchange.' },
        { id: 'c3', front: 'ATP', back: 'The energy-carrying molecule produced during light-dependent reactions.' },
      ],
      shuffleOnReset: true,
    },
  },
  custom_html: {
    widgetType: 'custom_html',
    title: 'Mock Custom Visualization',
    summary: 'A fallback visualization used only when mocking a schema-validation failure.',
    params: {
      html: '<div style="height:100%;display:flex;align-items:center;justify-content:center;font-family:sans-serif;">Mock custom HTML widget</div>',
      reason: 'Mocked fallback for local testing.',
    },
  },
};

const WIDGET_ORDER = Object.keys(WIDGET_FIXTURES);

export { WIDGET_FIXTURES, MIND_MAP_FIXTURE };

export function isMockAi() {
  return process.env.MOCK_AI === '1';
}

function textFrom(content) {
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) {
    return content.map((part) => (part.type === 'text' ? part.text : '')).join(' ');
  }
  return '';
}

async function* streamChunks(text) {
  const words = text.split(' ');
  for (const word of words) {
    yield { choices: [{ delta: { content: word + ' ' } }] };
    // no artificial delay — mock streaming should feel instant in dev
  }
}

export function createMockGroqClient() {
  return {
    chat: {
      completions: {
        async create({ messages, stream }) {
          const systemContent = textFrom(messages[0]?.content);
          const lastUser = textFrom(messages[messages.length - 1]?.content);

          if (stream) {
            const reply = `(Mock tutor reply) That's a great question about this topic. In mock mode I just echo back a canned, encouraging explanation so you can verify streaming rendering works end-to-end.`;
            return streamChunks(reply);
          }

          if (systemContent.includes('mind map structures')) {
            return { choices: [{ message: { content: JSON.stringify(MIND_MAP_FIXTURE) } }] };
          }

          // Widget selector call: pick a fixture not in excludeWidgetTypes, cycling deterministically.
          const excludeMatch = lastUser.match(/Do NOT choose these widget types[^.]*: ([^.]*)\./);
          const excluded = excludeMatch ? excludeMatch[1].split(',').map((s) => s.trim()) : [];
          const choice = WIDGET_ORDER.find((type) => !excluded.includes(type)) || WIDGET_ORDER[0];
          return { choices: [{ message: { content: JSON.stringify(WIDGET_FIXTURES[choice]) } }] };
        },
      },
    },
  };
}

export function createMockGeminiModel() {
  return {
    async generateContent() {
      return {
        response: {
          promptFeedback: {},
          text: () =>
            '<div style="height:100%;display:flex;align-items:center;justify-content:center;font-family:sans-serif;">Mock Gemini fallback visualization</div>',
        },
      };
    },
  };
}
