import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Brain, MessageSquareText, Sparkles, Bot, History } from 'lucide-react';
import MindMapViewer from './MindMapViewer';
import VisualizationRenderer from './features/visualization/VisualizationRenderer';
import Chatbot from './Chatbot';
import { useMindMap } from './hooks/useMindMap';
import { useVisualization } from './hooks/useVisualization';
import { useMastery } from './hooks/useMastery';

const LEVELS = ['Novice Explorer', 'Curious Apprentice', 'Adept Scholar', 'Wise Master'];

function App() {
  const [topic, setTopic] = useState('');
  const [level, setLevel] = useState('Novice Explorer');
  const [isPlayful, setIsPlayful] = useState(false);
  const [activeTopic, setActiveTopic] = useState(''); // topic/level actually submitted (drives hooks/mastery)
  const [activeLevel, setActiveLevel] = useState('');
  const [selectedNodeId, setSelectedNodeId] = useState('');
  const [selectedNodeLabel, setSelectedNodeLabel] = useState('');
  const [chatSeedContext, setChatSeedContext] = useState(null);

  const navigate = useNavigate();
  const mindMap = useMindMap();
  const visualization = useVisualization();
  const mastery = useMastery(activeTopic, activeLevel);

  useEffect(() => {
    const hasVisitedLanding = sessionStorage.getItem('visitedLanding');
    if (!hasVisitedLanding) navigate('/', { replace: true });
  }, [navigate]);

  useEffect(() => {
    document.documentElement.dataset.theme = isPlayful ? 'playful' : 'focused';
  }, [isPlayful]);

  const isChatActive = Boolean(activeTopic);

  const handleGenerateMindMap = useCallback(
    async (e) => {
      if (e) e.preventDefault();
      if (!topic.trim()) return;
      setSelectedNodeId('');
      setSelectedNodeLabel('');
      setChatSeedContext(null);
      visualization.reset();
      setActiveTopic(topic.trim());
      setActiveLevel(level);
      await mindMap.generate({ topic: topic.trim(), level, isPlayful });
    },
    [topic, level, isPlayful, mindMap, visualization],
  );

  const handleNodeClick = useCallback(
    async (nodeId, nodeLabel) => {
      if (visualization.isLoading) return;
      setSelectedNodeId(nodeId);
      setSelectedNodeLabel(nodeLabel);
      document.getElementById('visualization-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      const result = await visualization.generate({ topic: activeTopic, nodeLabel, level: activeLevel, isPlayful });
      if (result) mastery.recordExplored(nodeId, result.widgetType);
    },
    [visualization, activeTopic, activeLevel, isPlayful, mastery],
  );

  const handleExplainDifferently = useCallback(async () => {
    if (!selectedNodeId) return;
    const result = await visualization.generate({
      topic: activeTopic,
      nodeLabel: selectedNodeLabel,
      level: activeLevel,
      isPlayful,
      explainDifferently: true,
    });
    if (result) mastery.recordExplored(selectedNodeId, result.widgetType);
  }, [visualization, activeTopic, selectedNodeLabel, selectedNodeId, activeLevel, isPlayful, mastery]);

  const handleAskTanya = useCallback(() => {
    if (!visualization.data) return;
    setChatSeedContext({
      widgetType: visualization.data.widgetType,
      title: visualization.data.title,
      summary: visualization.data.summary,
      nodeLabel: selectedNodeLabel,
      key: Date.now(), // force effect re-trigger even if same node asked twice
    });
    document.getElementById('chat-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [visualization.data, selectedNodeLabel]);

  const handleMicroCheckResult = useCallback(
    (correct) => {
      if (!selectedNodeId) return;
      mastery.recordCheck(selectedNodeId, correct);
    },
    [mastery, selectedNodeId],
  );

  const handleResume = useCallback(() => {
    if (!mastery.resumeSuggestion) return;
    setTopic(mastery.resumeSuggestion.topic);
    setLevel(mastery.resumeSuggestion.level);
  }, [mastery.resumeSuggestion]);

  const displayTopic = topic.trim() || 'the topic';
  const showResumeBanner = mastery.resumeSuggestion && !activeTopic;
  const showVisualizationSection = Boolean(selectedNodeLabel || visualization.isLoading || visualization.data || visualization.error);

  return (
    <div className="min-h-screen bg-[var(--color-canvas)] pb-16">
      <div className="mx-auto max-w-6xl px-4 pt-10 sm:px-6">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent)] text-accent-fg">
              <Bot size={22} />
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-ink-800">Visual Tutor</h1>
          </div>
          <label className="flex items-center gap-2 text-sm text-ink-600">
            <span className={!isPlayful ? 'font-medium text-ink-800' : ''}>Focused</span>
            <span className="relative inline-block h-6 w-11 shrink-0">
              <input
                type="checkbox"
                checked={isPlayful}
                onChange={() => setIsPlayful((p) => !p)}
                className="peer sr-only"
                aria-label="Toggle Focused/Playful tone"
              />
              <span className="absolute inset-0 cursor-pointer rounded-full bg-ink-300 transition peer-checked:bg-[var(--accent)]" />
              <span className="pointer-events-none absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-surface shadow transition peer-checked:translate-x-5" />
            </span>
            <span className={isPlayful ? 'font-medium text-ink-800' : ''}>Playful</span>
          </label>
        </header>

        {showResumeBanner && (
          <button
            type="button"
            onClick={handleResume}
            className="mb-6 flex w-full items-center gap-3 rounded-xl border border-ink-200 bg-surface px-4 py-3 text-left text-sm shadow-sm transition hover:border-[var(--accent)]"
          >
            <History size={18} className="shrink-0 text-[var(--accent)]" />
            <span className="text-ink-700">
              Pick up where you left off: <span className="font-medium text-ink-800">{mastery.resumeSuggestion.topic}</span> ({mastery.resumeSuggestion.level})
            </span>
          </button>
        )}

        <form onSubmit={handleGenerateMindMap} className="mb-6 flex flex-wrap items-end gap-3 rounded-xl border border-ink-200 bg-surface p-5 shadow-sm">
          <div className="min-w-[220px] flex-[2]">
            <label htmlFor="topic-input" className="mb-1 block text-xs font-medium text-ink-500">
              Topic
            </label>
            <input
              id="topic-input"
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Enter a topic to explore…"
              disabled={mindMap.isLoading}
              className="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm focus:border-[var(--accent)] focus:outline-none disabled:bg-ink-50"
            />
          </div>
          <div className="min-w-[180px] flex-1">
            <label htmlFor="level-select" className="mb-1 block text-xs font-medium text-ink-500">
              Level
            </label>
            <select
              id="level-select"
              value={level}
              onChange={(e) => setLevel(e.target.value)}
              disabled={mindMap.isLoading}
              className="w-full rounded-lg border border-ink-200 bg-surface px-3 py-2 text-sm focus:border-[var(--accent)] focus:outline-none disabled:bg-ink-50"
            >
              {LEVELS.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            disabled={mindMap.isLoading || !topic.trim()}
            className="flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-accent-fg transition hover:opacity-90 disabled:opacity-50"
          >
            <Sparkles size={16} />
            {mindMap.isLoading ? 'Generating…' : 'Generate Map'}
          </button>
        </form>

        {mindMap.error && (
          <p className="mb-6 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">{mindMap.error}</p>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <section className="flex h-[480px] flex-col rounded-xl border border-ink-200 bg-surface p-5 shadow-sm">
            <div className="mb-3 flex items-center gap-2">
              <Brain size={18} className="text-[var(--accent)]" />
              <h3 className="font-semibold text-ink-800">Mind Map</h3>
            </div>
            <p className="mb-3 text-sm text-ink-500">Explore connections within {displayTopic}. Click a node to visualize it.</p>
            <div className="min-h-0 flex-1">
              <MindMapViewer
                key={activeTopic || 'initial-map'}
                nodes={mindMap.nodes}
                edges={mindMap.edges}
                isLoading={mindMap.isLoading}
                onNodeClick={visualization.isLoading ? undefined : handleNodeClick}
                masteryByNodeId={mastery.masteryByNodeId}
              />
            </div>
          </section>

          <section id="chat-panel" className="flex h-[480px] flex-col rounded-xl border border-ink-200 bg-surface p-5 shadow-sm">
            <div className="mb-3 flex items-center gap-2">
              <MessageSquareText size={18} className="text-[var(--accent)]" />
              <h3 className="font-semibold text-ink-800">AI Tutor — Tanya</h3>
            </div>
            <div className="min-h-0 flex-1">
              <Chatbot
                key={activeTopic || 'initial-chat'}
                isChatActive={isChatActive}
                topic={activeTopic}
                level={activeLevel}
                isPlayful={isPlayful}
                displayTopic={displayTopic}
                isDisabled={false}
                seedContext={chatSeedContext}
              />
            </div>
          </section>
        </div>

        {showVisualizationSection && (
          <section id="visualization-panel" className="mt-6 rounded-xl border border-ink-200 bg-surface p-5 shadow-sm">
            <div className="mb-1 flex items-center gap-2">
              <Sparkles size={18} className="text-[var(--accent)]" />
              <h3 className="font-semibold text-ink-800">{selectedNodeLabel || 'Visualization'}</h3>
            </div>
            <VisualizationRenderer
              data={visualization.data}
              isLoading={visualization.isLoading}
              error={visualization.error}
              onMicroCheckResult={handleMicroCheckResult}
              onEngage={() => selectedNodeId && mastery.recordExplored(selectedNodeId, visualization.data?.widgetType)}
              onExplainDifferently={handleExplainDifferently}
              onAskTanya={handleAskTanya}
            />
          </section>
        )}
      </div>
    </div>
  );
}

export default App;
