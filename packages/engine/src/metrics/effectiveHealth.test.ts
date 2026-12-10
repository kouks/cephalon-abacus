import { describe, expect, it } from 'vitest';

import type { EnemyStats } from '@/enemy/scaleEnemy';
import type { HitTrace } from '@/trace/hitTrace';

import { effectiveHealth } from './effectiveHealth';

const stat = (value: number) => ({ value, terms: [] });
type Layers = { health: number; armor: number; shield?: number; overguard?: number };
const stats = ({ health, armor, shield = 0, overguard = 0 }: Layers): EnemyStats => ({
  level: 1,
  health: stat(health),
  shield: stat(shield),
  overguard: stat(overguard),
  armor: stat(armor),
});
const meeting = (reduction: number): readonly HitTrace[] => [
  {
    t: 0,
    pellet: 0,
    factors: [{ name: 'reduction', value: reduction, effects: [] }],
    perType: new Map(),
    layer: 'health',
    procs: [],
    dots: [],
  },
];

describe('effective health (BIBLE §10)', () => {
  it('is health over what armor leaves: 2,700 armor leaves 10%', () => {
    expect(effectiveHealth(stats({ health: 1000, armor: 2700 }), [])).toBeCloseTo(10_000, 6);
    expect(effectiveHealth(stats({ health: 1000, armor: 0 }), [])).toBe(1000);
  });

  it('adds shields and Overguard, which armor doesn’t reach', () => {
    expect(
      effectiveHealth(stats({ health: 1000, armor: 0, shield: 500, overguard: 250 }), []),
    ).toBe(1750);
  });

  it('divides it all by the reduction the hits meet: a ward’s 90% is ten times as much', () => {
    expect(
      effectiveHealth(stats({ health: 1000, armor: 2700, shield: 500 }), meeting(0.1)),
    ).toBeCloseTo(105_000, 6);
    expect(effectiveHealth(stats({ health: 1000, armor: 0 }), meeting(1.15))).toBeCloseTo(
      1000 / 1.15,
      9,
    );
  });

  it('is infinite where the enemy takes no damage', () => {
    expect(effectiveHealth(stats({ health: 1000, armor: 0 }), meeting(0))).toBe(
      Number.POSITIVE_INFINITY,
    );
  });
});
