import { lazy } from 'react';

// Lazy-loaded so the (fairly heavy) math-plotting/charting code only ships to the
// browser once a visualization of that type is actually requested.
export const widgetRegistry = {
  function_graph: { component: lazy(() => import('./widgets/FunctionGraph')), label: 'Function Graph' },
  number_line: { component: lazy(() => import('./widgets/NumberLine')), label: 'Number Line' },
  process_flow: { component: lazy(() => import('./widgets/ProcessFlow')), label: 'Process Flow' },
  comparison_table: { component: lazy(() => import('./widgets/ComparisonTable')), label: 'Comparison Table' },
  labeled_diagram: { component: lazy(() => import('./widgets/LabeledDiagram')), label: 'Labeled Diagram' },
  data_chart: { component: lazy(() => import('./widgets/DataChart')), label: 'Data Chart' },
  flash_concept_stack: { component: lazy(() => import('./widgets/FlashConceptStack')), label: 'Flashcards' },
  custom_html: { component: lazy(() => import('./widgets/CustomHtmlFrame')), label: 'Custom Visualization' },
};
