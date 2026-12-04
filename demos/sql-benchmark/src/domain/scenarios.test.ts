import { describe, expect, it } from 'vitest';

import { SCENARIOS, allIndexNames, indexName, paginationOffset } from './scenarios';

describe('scenarios', () => {
  it('follow the order that tells the story (quick wins first, cost last)', () => {
    expect(SCENARIOS.map((s) => s.id)).toEqual([
      'customer',
      'composite',
      'nonSargable',
      'pagination',
      'nPlusOne',
      'covering',
      'writeCost',
    ]);
    expect(SCENARIOS.map((s) => s.order)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it('only the last scenario measures a cost', () => {
    expect(SCENARIOS.filter((s) => s.measuresCost).map((s) => s.id)).toEqual(['writeCost']);
  });

  it('offsets deep pagination at 40% of the rows for every volume', () => {
    expect(paginationOffset(25_000)).toBe(10_000);
    expect(paginationOffset(100_000)).toBe(40_000);
    expect(paginationOffset(250_000)).toBe(100_000);
  });

  it('reads index names from their DDL', () => {
    expect(indexName('CREATE INDEX idx_a ON t(x)')).toBe('idx_a');
    expect(() => indexName('DROP TABLE t')).toThrow();
    expect(allIndexNames()).toContain('idx_orders_cover');
  });
});
