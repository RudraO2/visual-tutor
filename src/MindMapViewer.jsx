import React, { useCallback, useEffect, useMemo } from 'react';
import ReactFlow, {
  addEdge,
  Handle,
  Position,
  useNodesState,
  useEdgesState,
  Background,
  Controls,
  ReactFlowProvider,
} from 'reactflow';
import { CheckCircle2, Circle } from 'lucide-react';

import 'reactflow/dist/style.css';

const MASTERY_STYLES = {
  'not-started': { border: 'border-ink-300', icon: null },
  explored: { border: 'border-[var(--accent)]', icon: <Circle size={13} className="text-[var(--accent)]" fill="var(--accent-soft)" /> },
  checked: { border: 'border-teal-500', icon: <CheckCircle2 size={13} className="text-teal-500" /> },
};

function ConceptNode({ data }) {
  const state = data.masteryState || 'not-started';
  const style = MASTERY_STYLES[state];
  return (
    <div
      className={`rounded-lg border-2 bg-surface px-3 py-2 text-sm font-medium text-ink-800 shadow-sm transition hover:shadow-md ${style.border}`}
    >
      <Handle type="target" position={Position.Top} className="!bg-ink-300" />
      <div className="flex items-center gap-1.5">
        {style.icon}
        <span>{data.label}</span>
      </div>
      <Handle type="source" position={Position.Bottom} className="!bg-ink-300" />
    </div>
  );
}

const nodeTypes = { conceptNode: ConceptNode };

function MindMapViewerInternal({ nodes: propNodes, edges: propEdges, isLoading, onNodeClick, masteryByNodeId = {} }) {
  const decoratedNodes = useMemo(
    () =>
      propNodes.map((n) => ({
        ...n,
        type: 'conceptNode',
        data: { ...n.data, masteryState: masteryByNodeId[n.id]?.state },
      })),
    [propNodes, masteryByNodeId],
  );

  const [nodes, setNodes, onNodesChange] = useNodesState(decoratedNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(propEdges);
  const nodesExist = nodes && nodes.length > 0;

  useEffect(() => {
    setNodes(decoratedNodes);
    setEdges(propEdges);
  }, [decoratedNodes, propEdges, setNodes, setEdges]);

  const onConnect = useCallback(
    (params) => setEdges((eds) => addEdge({ ...params, animated: true, style: { stroke: 'var(--accent)' } }, eds)),
    [setEdges],
  );

  const handleNodeClick = useCallback(
    (event, node) => {
      if (onNodeClick && node?.data?.label) onNodeClick(node.id, node.data.label);
    },
    [onNodeClick],
  );

  return (
    <div className="relative h-full min-h-[360px] w-full overflow-hidden rounded-lg bg-ink-50">
      {isLoading && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/40 text-accent-fg">
          Loading mind map…
        </div>
      )}
      {nodesExist && (
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          onNodeClick={handleNodeClick}
          fitView
          attributionPosition="bottom-left"
          style={{ opacity: isLoading ? 0.5 : 1 }}
        >
          <Background color="#d7dae0" gap={16} />
          <Controls />
        </ReactFlow>
      )}
      {!isLoading && !nodesExist && (
        <div className="absolute inset-0 flex items-center justify-center px-6 text-center text-sm text-ink-400">
          Enter a topic and generate a map to see it here.
        </div>
      )}
    </div>
  );
}

const MindMapViewer = (props) => (
  <ReactFlowProvider>
    <MindMapViewerInternal {...props} />
  </ReactFlowProvider>
);

export default MindMapViewer;
