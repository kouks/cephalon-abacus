import { describe, expect, it } from 'vitest';

import type { Adaptation } from '@abacus/data/schema/enemy';

import type { Adapting } from './adaptation';
import { hitCapOf, hitCapped, resisted } from './adaptation';

const RULE: Adaptation = {
  gates: [0.25, 0.45, 0.65, 0.8],
  resistances: [0.9, 0.8, 0.75, 0.7],
  lasting: 0.4,
  hitCap: [
    { above: 0.75, most: 0.25 },
    { above: 0.35, most: 0.2 },
    { above: 0.2, most: 0.15 },
  ],
  ignores: [],
};

const ADAPTING: Adapting = { rule: RULE, most: 1000, adapted: ['heat', 'cold', 'toxin', 'slash'] };

describe('a Sentient’s adaptation (the wiki’s Sentient page)', () => {
  it('resists its first type 90%, then 80%, 75% and 70%, each × 60% more', () => {
    const shares = ['heat', 'cold', 'toxin', 'slash', 'impact'] as const;
    expect(shares.map((type) => Number(resisted(ADAPTING, type).toFixed(6)))).toEqual([
      0.06, 0.12, 0.15, 0.18, 1,
    ]);
  });

  it('caps a hit at 25% of its health above 75%, 20% to 35%, 15% to 20%, then none', () => {
    const caps = [1000, 750, 400, 350, 210, 200, 100].map((health) => hitCapOf(ADAPTING, health));
    expect(caps).toEqual([250, 200, 200, 150, 150, undefined, undefined]);
  });

  it('caps each crit tier on its own, on health alone', () => {
    const perType = new Map([['heat' as const, 400]]);
    const tiers = [
      { tier: 0, chance: 0.5, total: 100, perType: new Map([['heat' as const, 100]]) },
      { tier: 1, chance: 0.5, total: 400, perType },
    ];
    const where = { layer: 'health' as const, adaptation: ADAPTING, health: 1000 };
    const { tiers: capped, factors } = hitCapped(tiers, where);
    expect(capped.map(({ total }) => total)).toEqual([100, 250]);
    expect(capped[1]?.perType.get('heat')).toBe(250);
    expect(factors[0]?.value).toBeCloseTo(175 / 250, 12);
    expect(hitCapped(tiers, { ...where, layer: 'shield' }).factors).toEqual([]);
  });
});
