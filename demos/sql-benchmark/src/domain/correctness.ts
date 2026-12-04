// Pure correctness comparison. No DOM.

import type { CellValue } from './protocol';

export function normalizeValue(value: CellValue | undefined): CellValue {
  return value === undefined ? null : value;
}

function cellKey(value: CellValue): string {
  if (value === null) return 'null';
  if (typeof value === 'number') {
    if (Number.isInteger(value)) return `n:${value}`;
    return `n:${value.toFixed(6)}`; // tolerate float noise
  }
  return `s:${value}`;
}

export function canonicalize(rows: readonly (readonly CellValue[])[]): string[] {
  return rows.map((row) => row.map((c) => cellKey(normalizeValue(c))).join('|')).sort();
}

/** before/after must return the SAME result (order-insensitive, numeric-tolerant). */
export function resultsIdentical(
  a: readonly (readonly CellValue[])[],
  b: readonly (readonly CellValue[])[],
): boolean {
  const ca = canonicalize(a);
  const cb = canonicalize(b);
  if (ca.length !== cb.length) return false;
  for (let i = 0; i < ca.length; i += 1) if (ca[i] !== cb[i]) return false;
  return true;
}
