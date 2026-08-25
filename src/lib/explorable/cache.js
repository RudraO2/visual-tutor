/*
  Bounded localStorage cache for generated explorables.

  A blueprint costs a model call and a simulation costs a much bigger one, so re-asking for
  the same concept should be instant and free. Entries are small (a sim body is ~5-15KB),
  but localStorage is not, so the cache is explicitly capped and evicts least-recently-used
  rather than growing until it throws QuotaExceededError mid-session.
*/
const PREFIX = 'visual-tutor:explorable:v1:';
const INDEX_KEY = 'visual-tutor:explorable:index:v1';
const MAX_ENTRIES = 24;

// FNV-1a — short, stable, and good enough to key a cache on.
export function hashKey(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(36);
}

function readIndex() {
  try {
    const raw = localStorage.getItem(INDEX_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function writeIndex(keys) {
  try {
    localStorage.setItem(INDEX_KEY, JSON.stringify(keys));
  } catch {
    /* storage unavailable */
  }
}

export function cacheGet(concept) {
  if (typeof localStorage === 'undefined') return null;
  const key = hashKey(concept.trim().toLowerCase());
  try {
    const raw = localStorage.getItem(PREFIX + key);
    if (!raw) return null;
    // Touch for LRU ordering.
    const idx = readIndex().filter((k) => k !== key);
    idx.push(key);
    writeIndex(idx);
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function cacheSet(concept, value) {
  if (typeof localStorage === 'undefined') return;
  const key = hashKey(concept.trim().toLowerCase());
  try {
    let idx = readIndex().filter((k) => k !== key);
    idx.push(key);
    while (idx.length > MAX_ENTRIES) {
      const evicted = idx.shift();
      localStorage.removeItem(PREFIX + evicted);
    }
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
    writeIndex(idx);
  } catch {
    // Quota exceeded or storage disabled — drop the whole cache and carry on uncached
    // rather than leaving it in a half-written state.
    try {
      readIndex().forEach((k) => localStorage.removeItem(PREFIX + k));
      writeIndex([]);
    } catch {
      /* nothing more we can do */
    }
  }
}
