// Pure statistics. No DOM.

export function percentile(values: readonly number[], p: number): number {
  if (values.length === 0) return Number.NaN;
  const sorted = [...values].sort((a, b) => a - b);
  if (sorted.length === 1) return sorted[0] ?? Number.NaN;
  const rank = p * (sorted.length - 1);
  const lo = Math.floor(rank);
  const hi = Math.ceil(rank);
  const frac = rank - lo;
  const a = sorted[lo] ?? 0;
  const b = sorted[hi] ?? a;
  return a * (1 - frac) + b * frac;
}

export function p50(values: readonly number[]): number {
  return percentile(values, 0.5);
}

export function p95(values: readonly number[]): number {
  return percentile(values, 0.95);
}

export function min(values: readonly number[]): number {
  return values.length === 0 ? Number.NaN : Math.min(...values);
}

/** Gain factor with a safe floor (never 0ms / Infinity). */
export function safeFactor(beforeMs: number, afterMs: number, floorMs = 0.0001): number {
  const b = Math.max(beforeMs, floorMs);
  const a = Math.max(afterMs, floorMs);
  if (!Number.isFinite(b) || !Number.isFinite(a)) return 1;
  return b / a;
}
