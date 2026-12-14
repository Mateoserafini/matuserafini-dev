export const RATE_LIMIT = { max: 5, windowMs: 10 * 60 * 1000, maxKeys: 5_000 } as const;

const PRUNE_EVERY_MS = 60_000;

const hits = new Map<string, number[]>();
let lastPrune = Number.NEGATIVE_INFINITY;

function prune(now: number) {
  if (now - lastPrune < PRUNE_EVERY_MS) return;
  lastPrune = now;
  for (const [key, times] of hits) {
    const recent = times.filter((t) => now - t < RATE_LIMIT.windowMs);
    if (recent.length) hits.set(key, recent);
    else hits.delete(key);
  }
}

/** Sliding window. Returns true if the request is allowed (and counts it). */
export function consume(key: string, now = Date.now()): boolean {
  prune(now);
  // Map iterates in insertion order, so this evicts the oldest tracked clients first.
  while (hits.size >= RATE_LIMIT.maxKeys && !hits.has(key)) {
    const oldest = hits.keys().next().value;
    if (oldest === undefined) break;
    hits.delete(oldest);
  }
  const times = (hits.get(key) ?? []).filter((t) => now - t < RATE_LIMIT.windowMs);
  if (times.length >= RATE_LIMIT.max) return false;
  times.push(now);
  hits.set(key, times);
  return true;
}

export function resetRateLimit() {
  hits.clear();
  lastPrune = Number.NEGATIVE_INFINITY;
}

export function trackedKeys(): number {
  return hits.size;
}
