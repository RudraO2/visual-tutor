import { WIDGET_FIXTURES } from '../../dev/mockAi.js';
import VisualizationRenderer from '../features/visualization/VisualizationRenderer';

// Dev-only route (see main.jsx, gated on import.meta.env.DEV) for visually QA-ing all 8
// widgets against fixture data with zero AI round trips.
export default function WidgetGallery() {
  return (
    <div className="mx-auto max-w-5xl p-8">
      <h1 className="mb-6 text-2xl font-semibold text-ink-800">Widget Gallery (dev only)</h1>
      <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
        {Object.entries(WIDGET_FIXTURES).map(([type, data]) => (
          <div key={type} className="rounded-xl border border-ink-200 bg-surface p-5 shadow-sm">
            <VisualizationRenderer
              data={data}
              isLoading={false}
              error={null}
              onMicroCheckResult={(correct) => console.log(type, 'microCheck result:', correct)}
              onEngage={() => console.log(type, 'engaged')}
              onExplainDifferently={() => console.log(type, 'explain differently clicked')}
              onAskTanya={() => console.log(type, 'ask tanya clicked')}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
