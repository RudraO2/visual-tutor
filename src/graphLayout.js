import dagre from 'dagre';

// The LLM is deliberately not asked for node coordinates (see prompts.js) —
// single-shot coordinate guesses routinely overlap or scatter unreadably.
// This computes a real layered tree layout from the edge structure instead,
// which keeps the map's spatial arrangement doing its job as an advance
// organizer (parent/child position actually reflects hierarchy).
const NODE_WIDTH = 190;
const NODE_HEIGHT = 56;

export function layoutMindMap(nodes, edges) {
  const g = new dagre.graphlib.Graph();
  g.setGraph({ rankdir: 'TB', nodesep: 40, ranksep: 80, marginx: 20, marginy: 20 });
  g.setDefaultEdgeLabel(() => ({}));

  nodes.forEach((node) => {
    g.setNode(node.id, { width: NODE_WIDTH, height: NODE_HEIGHT });
  });
  edges.forEach((edge) => {
    if (g.hasNode(edge.source) && g.hasNode(edge.target)) {
      g.setEdge(edge.source, edge.target);
    }
  });

  dagre.layout(g);

  return nodes.map((node) => {
    const { x, y } = g.node(node.id) || { x: 0, y: 0 };
    return {
      ...node,
      position: { x: x - NODE_WIDTH / 2, y: y - NODE_HEIGHT / 2 },
    };
  });
}

// Validates and repairs the LLM's mind-map JSON before it ever reaches
// reactflow: enforces unique ids, drops edges that reference a missing node,
// and confirms a single reachable root so a malformed response fails loudly
// with an actionable message instead of silently rendering a broken map.
export function validateMindMapData(data) {
  if (!data || typeof data !== 'object' || !Array.isArray(data.nodes) || !Array.isArray(data.edges)) {
    throw new Error('Invalid JSON structure received for mind map.');
  }

  const seenIds = new Set();
  const nodes = [];
  for (const node of data.nodes) {
    const id = node?.id;
    const label = node?.data?.label;
    if (typeof id !== 'string' || !id || typeof label !== 'string' || !label) continue;
    if (seenIds.has(id)) continue; // drop duplicate ids rather than letting reactflow silently misrender
    seenIds.add(id);
    nodes.push({
      id,
      data: { label, summary: typeof node.data.summary === 'string' ? node.data.summary : '' },
    });
  }

  if (!seenIds.has('root')) {
    throw new Error('Mind map response is missing its root node.');
  }

  const edges = [];
  const seenEdgeIds = new Set();
  for (const edge of data.edges) {
    if (!seenIds.has(edge?.source) || !seenIds.has(edge?.target)) continue; // drop dangling edges
    let id = typeof edge.id === 'string' && edge.id ? edge.id : `${edge.source}->${edge.target}`;
    while (seenEdgeIds.has(id)) id = `${id}-dup`;
    seenEdgeIds.add(id);
    edges.push({ id, source: edge.source, target: edge.target });
  }

  // Keep only nodes reachable from root so an accidentally-disconnected
  // fragment doesn't render as an orphaned island with no explanation.
  const reachable = new Set(['root']);
  const adjacency = new Map();
  edges.forEach((e) => {
    if (!adjacency.has(e.source)) adjacency.set(e.source, []);
    adjacency.get(e.source).push(e.target);
  });
  const queue = ['root'];
  while (queue.length) {
    const current = queue.shift();
    for (const next of adjacency.get(current) || []) {
      if (!reachable.has(next)) {
        reachable.add(next);
        queue.push(next);
      }
    }
  }

  const finalNodes = nodes.filter((n) => reachable.has(n.id));
  const finalEdges = edges.filter((e) => reachable.has(e.source) && reachable.has(e.target));

  if (finalNodes.length < 2) {
    throw new Error('Mind map response did not contain enough connected concepts.');
  }

  return { nodes: finalNodes, edges: finalEdges };
}
