import { describe, expect, it } from 'vitest';

import { ANCHOR, DEFAULT_VOLUME, generateData, CUSTOMER_RATIO, TECHNICIAN_COUNT } from './data-gen';

describe('generateData', () => {
  it('same seed => same data', () => {
    const a = generateData(123, 1000);
    const b = generateData(123, 1000);
    expect(a).toEqual(b);
  });

  it('different seed => different data', () => {
    expect(generateData(1, 1000)).not.toEqual(generateData(2, 1000));
  });

  it('volume + customer ratio + technicians', () => {
    const data = generateData(5, 10_000);
    expect(data.orders.length).toBe(10_000);
    expect(data.customers.length).toBe(Math.round(10_000 * CUSTOMER_RATIO));
    expect(data.technicians.length).toBe(TECHNICIAN_COUNT);
  });

  it('fixed anchor; 24 months; never real clock', () => {
    expect(ANCHOR).toBe('2026-12-01 00:00:00');
    const data = generateData(5, 5000);
    // created_at within ~24 months ending at anchor
    for (const o of data.orders.slice(0, 50)) {
      expect(o.created_at).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
      expect(o.created_at <= ANCHOR).toBe(true);
    }
  });

  it('status mostly done; priority 1..4; customer/technician in range; integer cents', () => {
    const data = generateData(11, 5000);
    const done = data.orders.filter((o) => o.status === 'done').length;
    expect(done / data.orders.length).toBeGreaterThan(0.4);
    for (const o of data.orders.slice(0, 100)) {
      expect(['open', 'in_progress', 'done', 'cancelled']).toContain(o.status);
      expect(o.priority).toBeGreaterThanOrEqual(1);
      expect(o.priority).toBeLessThanOrEqual(4);
      expect(o.customer_id).toBeGreaterThanOrEqual(1);
      expect(o.customer_id).toBeLessThanOrEqual(data.customers.length);
      expect(o.technician_id).toBeLessThanOrEqual(TECHNICIAN_COUNT);
      expect(Number.isInteger(o.total_cents)).toBe(true);
    }
  });

  it('closed_at null for open/in_progress', () => {
    const data = generateData(3, 2000);
    for (const o of data.orders) {
      if (o.status === 'open' || o.status === 'in_progress') expect(o.closed_at).toBeNull();
    }
  });

  it('default volume constant', () => expect(DEFAULT_VOLUME).toBe(100_000));
});
