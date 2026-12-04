import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { formatPeriod, formatYearMonth } from './format.ts';

describe('formatPeriod', () => {
  it('uses the present label when there is no end date', () => {
    assert.match(formatPeriod('2022-03', undefined, 'en', 'Present'), /^Mar 2022 – Present$/);
  });

  it('formats both ends in portuguese', () => {
    assert.match(
      formatPeriod('2020-01', '2021-12', 'pt', 'atual'),
      /^jan\.? de 2020 – dez\.? de 2021$/,
    );
  });

  it('rejects malformed dates instead of rendering "Invalid Date"', () => {
    assert.throws(() => formatYearMonth('2022/03', 'pt'), /expected YYYY-MM/);
  });
});
