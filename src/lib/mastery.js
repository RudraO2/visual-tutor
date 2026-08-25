const STORAGE_KEY = 'visual-tutor:mastery:v1';

export function slugify(value) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

export function topicSlugFor(topic, level) {
  return `${slugify(topic)}__${slugify(level)}`;
}

function loadStore() {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveStore(store) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // localStorage unavailable (private browsing, quota) — mastery just won't persist.
  }
}

function ensureTopic(store, slug, topic, level) {
  if (!store[slug]) {
    store[slug] = { topic, level, lastVisitedAt: Date.now(), nodes: {} };
  }
  return store[slug];
}

function ensureNode(topicEntry, nodeId) {
  if (!topicEntry.nodes[nodeId]) {
    topicEntry.nodes[nodeId] = {
      state: 'not-started',
      lastWidgetType: null,
      correctCount: 0,
      incorrectCount: 0,
      lastVisitedAt: null,
    };
  }
  return topicEntry.nodes[nodeId];
}

export function getTopicMastery(topic, level) {
  const store = loadStore();
  return store[topicSlugFor(topic, level)]?.nodes ?? {};
}

export function recordTopicVisit(topic, level) {
  const store = loadStore();
  const slug = topicSlugFor(topic, level);
  const entry = ensureTopic(store, slug, topic, level);
  entry.topic = topic;
  entry.level = level;
  entry.lastVisitedAt = Date.now();
  saveStore(store);
}

export function recordNodeExplored(topic, level, nodeId, widgetType) {
  const store = loadStore();
  const slug = topicSlugFor(topic, level);
  const entry = ensureTopic(store, slug, topic, level);
  const node = ensureNode(entry, nodeId);
  if (node.state === 'not-started') node.state = 'explored';
  node.lastWidgetType = widgetType ?? node.lastWidgetType;
  node.lastVisitedAt = Date.now();
  entry.lastVisitedAt = Date.now();
  saveStore(store);
  return entry.nodes;
}

export function recordMicroCheckResult(topic, level, nodeId, correct) {
  const store = loadStore();
  const slug = topicSlugFor(topic, level);
  const entry = ensureTopic(store, slug, topic, level);
  const node = ensureNode(entry, nodeId);
  node.state = 'checked';
  if (correct) node.correctCount += 1;
  else node.incorrectCount += 1;
  node.lastVisitedAt = Date.now();
  entry.lastVisitedAt = Date.now();
  saveStore(store);
  return entry.nodes;
}

export function getMostRecentTopic(excludeSlug) {
  const store = loadStore();
  const entries = Object.entries(store).filter(([slug]) => slug !== excludeSlug);
  if (entries.length === 0) return null;
  entries.sort((a, b) => b[1].lastVisitedAt - a[1].lastVisitedAt);
  const [slug, entry] = entries[0];
  return { slug, topic: entry.topic, level: entry.level, lastVisitedAt: entry.lastVisitedAt };
}
