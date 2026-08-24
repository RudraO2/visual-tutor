// Client-side retrieval-practice storage + SM-2 spaced repetition scheduler.
// No backend exists (or is planned) for this app, so review history has to
// live in localStorage: it's small (a handful of KB even at hundreds of
// cards), synchronous, and survives refreshes/topic switches, which is what
// makes spaced repetition possible at all in a purely client-side app.

const STORAGE_KEY = 'visual-tutor-srs-v1';

const readStore = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { cards: {} };
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && parsed.cards ? parsed : { cards: {} };
  } catch {
    return { cards: {} }; // corrupted/unavailable storage shouldn't crash the app
  }
};

const writeStore = (store) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch (e) {
    console.warn('Could not persist study progress to localStorage:', e);
  }
};

const cardId = (topic, nodeId, index) => `${topic}::${nodeId}::${index}`;

const todayISO = () => new Date().toISOString().slice(0, 10);

// Adds newly generated quiz items for a node, seeded as immediately due.
// No-op for items that already exist so re-visiting a node never resets
// progress on cards the learner has already started reviewing.
export function addQuizItems(topic, nodeId, nodeLabel, items) {
  const store = readStore();
  items.forEach((item, index) => {
    const id = cardId(topic, nodeId, index);
    if (store.cards[id]) return;
    store.cards[id] = {
      id,
      topic,
      nodeId,
      nodeLabel,
      question: item.question,
      answer: item.answer,
      ease: 2.5,
      interval: 0,
      repetitions: 0,
      dueDate: todayISO(),
      createdAt: Date.now(),
    };
  });
  writeStore(store);
}

export function hasQuizItems(topic, nodeId) {
  const store = readStore();
  return Object.values(store.cards).some((c) => c.topic === topic && c.nodeId === nodeId);
}

export function getCardsForNode(topic, nodeId) {
  const store = readStore();
  return Object.values(store.cards)
    .filter((c) => c.topic === topic && c.nodeId === nodeId)
    .sort((a, b) => a.id.localeCompare(b.id));
}

export function getDueCards() {
  const today = todayISO();
  const store = readStore();
  return Object.values(store.cards)
    .filter((c) => c.dueDate <= today)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
}

export function getDueCount() {
  return getDueCards().length;
}

// quality: 1 = missed it, 3 = got it with effort, 5 = knew it cold.
// Standard SM-2 (Wozniak): a sub-3 rating resets the card to the beginning
// of the schedule; a passing rating grows the interval, faster each time the
// ease factor climbs.
export function reviewCard(id, quality) {
  const store = readStore();
  const card = store.cards[id];
  if (!card) return null;

  if (quality < 3) {
    card.repetitions = 0;
    card.interval = 1;
  } else {
    if (card.repetitions === 0) card.interval = 1;
    else if (card.repetitions === 1) card.interval = 6;
    else card.interval = Math.round(card.interval * card.ease);
    card.repetitions += 1;
  }

  card.ease = Math.max(1.3, card.ease + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)));

  const due = new Date();
  due.setDate(due.getDate() + card.interval);
  card.dueDate = due.toISOString().slice(0, 10);
  card.lastReviewedAt = Date.now();

  writeStore(store);
  return card;
}

export function getAllTopicsWithProgress() {
  const store = readStore();
  const byTopic = new Map();
  Object.values(store.cards).forEach((c) => {
    if (!byTopic.has(c.topic)) byTopic.set(c.topic, { topic: c.topic, total: 0, due: 0 });
    const entry = byTopic.get(c.topic);
    entry.total += 1;
    if (c.dueDate <= todayISO()) entry.due += 1;
  });
  return Array.from(byTopic.values());
}
