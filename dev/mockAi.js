// Canned AI responses used when MOCK_AI=1, so the entire app (mind map -> node click ->
// all 8 widget renderers -> microCheck -> mastery -> "explain differently" -> chat) can be
// exercised end-to-end in local dev with zero real API keys. Real validation/retry logic in
// api/*.js still runs for real against this canned data.

import { MOCK_SIMULATION_BODY } from './mockSimulation.js';

const BLUEPRINT_FIXTURE = {
  concept: 'Wave frequency and wavelength',
  subject: 'physics',
  rungs: [
    {
      depth: 5,
      headline: 'Wiggle a rope faster and the bumps get closer together',
      gist: 'Shake one end of a long rope up and down. Waves run along it. If you shake it faster, more bumps fit on the rope, so each bump gets narrower.',
      simplifications: [
        {
          claim: 'The wave is the rope moving along.',
          whatItLeavesOut:
            'Nothing travels down the rope except the shape. Each bit of rope only bobs up and down in place. That distinction is what makes waves strange, but you cannot see it until you watch a single point instead of the whole rope.',
          resolvedAtDepth: 14,
        },
      ],
    },
    {
      depth: 10,
      headline: 'Speed stays put, so faster shaking means shorter waves',
      gist: 'How fast a wave travels is set by the rope itself — its tension and weight — not by how you shake it. So if you send more waves per second down a rope whose speed cannot change, each one has to be shorter.',
      simplifications: [
        {
          claim: 'Wave speed is fixed by the material.',
          whatItLeavesOut:
            'True for a rope, and for light in a vacuum, but not in general. In many media the speed depends on frequency — which is dispersion, and it is why a prism splits white light into colours.',
          resolvedAtDepth: 25,
        },
      ],
    },
    {
      depth: 14,
      headline: 'v = fλ',
      gist: 'Wave speed equals frequency times wavelength. Because v is constant for a given medium, f and λ are inversely proportional: double the frequency and you halve the wavelength. Each particle oscillates about a fixed point; only energy and shape propagate.',
      simplifications: [],
    },
    {
      depth: 18,
      headline: 'The travelling-wave solution y(x,t) = A·sin(kx − ωt)',
      gist: 'Write k = 2π/λ for the wavenumber and ω = 2πf for angular frequency. Then v = ω/k. This form satisfies the wave equation ∂²y/∂t² = v²·∂²y/∂x², and the minus sign is what makes it travel in the +x direction rather than stand still.',
      simplifications: [
        {
          claim: 'A single sine wave describes the motion.',
          whatItLeavesOut:
            'A pure sine has existed forever and is infinitely long, which no real wave is. Real pulses are superpositions of many frequencies, and that is exactly why they spread out as they travel.',
          resolvedAtDepth: 25,
        },
      ],
    },
    {
      depth: 25,
      headline: 'Dispersion relations, group velocity, and where v = fλ stops being useful',
      gist: 'ω(k) is the dispersion relation, and only for the non-dispersive case ω = vk does a single speed describe everything. Otherwise phase velocity ω/k and group velocity dω/dk differ — energy and information travel at the group velocity, which is why phase velocity exceeding c violates nothing.',
      simplifications: [
        {
          claim: 'Even here: waves are treated as linear.',
          whatItLeavesOut:
            'Superposition assumes small amplitudes. Push hard enough and the medium responds non-linearly — waves steepen, shock, and can stop obeying v = fλ altogether. Solitons live in exactly that regime.',
          resolvedAtDepth: 25,
        },
      ],
    },
  ],
  stage: {
    kind: 'sim',
    controls: [
      { id: 'amplitude', label: 'Amplitude', kind: 'slider', min: 0.1, max: 1, step: 0.05, default: 0.6 },
      { id: 'frequency', label: 'Frequency', kind: 'slider', min: 0.25, max: 4, step: 0.25, unit: 'Hz', default: 1 },
    ],
    predictPrompt: 'If you double the frequency, what happens to the wavelength?',
    expectedBehavior:
      'Render a travelling sine wave. Amplitude scales height; frequency sets how many cycles fit across the canvas. Wave speed is held constant so wavelength visibly shrinks as frequency rises.',
    visualPlan:
      'A single wave on a dark field. At depth 10 a baseline appears, at 14 a grid, at 18 a measured wavelength bar, at 25 the governing equation.',
  },
  relatedConcepts: ['Wave speed', 'Dispersion', 'Standing waves', 'The Doppler effect'],
};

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

export { WIDGET_FIXTURES, MIND_MAP_FIXTURE, BLUEPRINT_FIXTURE };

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

          if (systemContent.includes('depth ladders')) {
            // MOCK_FAIL_BLUEPRINT=1 forces schema-validation failure so the retry path is exercised.
            if (process.env.MOCK_FAIL_BLUEPRINT === '1') {
              return { choices: [{ message: { content: '{"concept":"broken"}' } }] };
            }
            return { choices: [{ message: { content: JSON.stringify(BLUEPRINT_FIXTURE) } }] };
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

async function* streamText(text, chunkSize = 240) {
  for (let i = 0; i < text.length; i += chunkSize) {
    yield { text: text.slice(i, i + chunkSize) };
  }
}

/*
  Shaped like @google/genai (ai.models.*), not the deprecated @google/generative-ai
  (model.generateContent -> response.text()). Keeping the mock honest to the real SDK is the
  whole point of MOCK_AI: the production code paths in api/*.js must run unmodified.
*/
export function createMockGeminiClient() {
  return {
    models: {
      async generateContentStream() {
        // MOCK_FAIL_SIM=1 makes Phase B fail so the widget-fallback tier is exercised.
        if (process.env.MOCK_FAIL_SIM === '1') {
          throw new Error('Mocked simulation-generation failure.');
        }
        return streamText(MOCK_SIMULATION_BODY);
      },
      async generateContent() {
        return {
          text: '<div style="height:100%;display:flex;align-items:center;justify-content:center;font-family:sans-serif;">Mock Gemini fallback visualization</div>',
        };
      },
    },
  };
}
