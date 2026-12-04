import { describe, expect, it } from 'vitest';

import { p50, p95, percentile, safeFactor, min } from './stats';

describe('percentile', () => {
  it('empty -> NaN', () => expect(Number.isNaN(percentile([], 0.5))).toBe(true));
  it('single', () => expect(percentile([5], 0.95)).toBe(5));
  it('sorted input not required', () => expect(percentile([3, 1, 2], 0.5)).toBe(2));
  it('p0 = min, p1 = max', () => {
    expect(percentile([1, 2, 3, 4], 0)).toBe(1);
    expect(percentile([1, 2, 3, 4], 1)).toBe(4);
  });
  it('linear interpolation', () => expect(percentile([0, 10], 0.5)).toBe(5));
  it('p50 median', () => expect(p50([1, 2, 3, 4, 100])).toBe(3));
  it('p95', () => {
    const v = Array.from({ length: 100 }, (_, i) => i + 1);
    expect(p95(v)).toBeGreaterThan(90);
    expect(p95(v)).toBeLessThanOrEqual(100);
  });
  it('min', () => expect(min([3, 1, 2])).toBe(1));
});

describe('safeFactor', () => {
  it('never 0ms / Infinity', () => {
    expect(Number.isFinite(safeFactor(0, 0))).toBe(true);
    expect(Number.isFinite(safeFactor(1, 0))).toBe(true);
    expect(safeFactor(1, 0)).toBeGreaterThan(0);
  });
  it('ratio', () => expect(safeFactor(10, 2)).toBe(5));
});
