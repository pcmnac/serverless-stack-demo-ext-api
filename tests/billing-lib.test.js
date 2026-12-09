import { describe, expect, it } from 'vitest';
import { calculateCost } from '../libs/billing-lib.js';

describe('calculateCost', () => {
  it.each([
    [1, 400],
    [10, 4000],
    [11, 2200],
    [100, 20000],
    [101, 10100],
  ])('charges %i units as %i cents', (storage, cents) => {
    expect(calculateCost(storage)).toBe(cents);
  });
});
