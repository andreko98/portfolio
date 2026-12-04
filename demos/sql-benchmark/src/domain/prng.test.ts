import { describe, expect, it } from 'vitest';

import { mulberry32, randInt, pick } from './prng';

describe('mulberry32', () => {
  it('same seed => same sequence', () => {
    const a = mulberry32(123);
    const b = mulberry32(123);
    const seqA = [a(), a(), a(), a()];
    const seqB = [b(), b(), b(), b()];
    expect(seqA).toEqual(seqB);
  });

  it('different seed => (almost surely) different', () => {
    expect(mulberry32(1)()).not.toBe(mulberry32(2)());
  });

  it('values in [0,1)', () => {
    const rng = mulberry32(42);
    for (let i = 0; i < 1000; i += 1) {
      const v = rng();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  it('randInt bounds inclusive', () => {
    const rng = mulberry32(7);
    for (let i = 0; i < 200; i += 1) {
      const v = randInt(rng, 1, 4);
      expect(v).toBeGreaterThanOrEqual(1);
      expect(v).toBeLessThanOrEqual(4);
      expect(Number.isInteger(v)).toBe(true);
    }
  });

  it('pick returns element', () => {
    const rng = mulberry32(9);
    expect(['a', 'b', 'c']).toContain(pick(rng, ['a', 'b', 'c'] as const));
  });
});
