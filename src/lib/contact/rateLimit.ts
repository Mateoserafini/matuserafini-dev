export const RATE_LIMIT = { max: 5, windowMs: 10 * 60 * 1000 } as const;

const hits = new Map<string, number[]>();

function prune(now: number) {
  for (const [key, times] of hits) {
    const recent = times.filter((t) => now - t < RATE_LIMIT.windowMs);
    if (recent.length) hits.set(key, recent);
    else hits.delete(key);
  }
}

/** Sliding window. Returns true if the request is allowed (and counts it). */
export function consume(key: string, now = Date.now()): boolean {
  prune(now);
  const times = hits.get(key) ?? [];
  if (times.length >= RATE_LIMIT.max) return false;
  times.push(now);
  hits.set(key, times);
  return true;
}

export function resetRateLimit() {
  hits.clear();
}

export function trackedKeys(): number {
  return hits.size;
}
