import { describe, expect, it } from 'vitest';

import type { Adaptation } from '@abacus/data/schema/enemy';

import type { Defence } from '@/resolve/defence';
import { LAYER_RULES } from '@/testing/hit';

import { adaptedAfter } from './adapt';
import { stateOf } from './enemyState';

const RULE: Adaptation = {
  gates: [0.25, 0.45, 0.65, 0.8],
  resistances: [0.9, 0.8, 0.75, 0.7],
  lasting: 0.4,
  hitCap: [],
  ignores: ['true', 'finisher', 'cinematic'],
};

const defence: Defence = {
  layer: 'health',
  armor: 0,
  rules: LAYER_RULES,
  left: { overguard: 0, shield: 0, health: 100 },
  adaptation: { rule: RULE, most: 100, adapted: [] },
};

const at = (health: number) => stateOf({ overguard: 0, shield: 0, health });

describe('a Sentient adapting in a fight (the wiki’s Sentient page)', () => {
  it('adapts at a gate to the type it took most since the last, and starts the tally again', () => {
    const before = adaptedAfter(
      at(80),
      [
        ['slash', 10],
        ['heat', 5],
      ],
      defence,
    );
    expect(before.adaptation?.adapted).toEqual([]);
    const after = adaptedAfter(before, [['heat', 10]], { ...defence });
    expect(after.adaptation?.adapted).toEqual([]);
    const gated = adaptedAfter({ ...after, left: { ...after.left, health: 75 } }, [], defence);
    expect(gated.adaptation).toEqual({ adapted: ['heat'], tally: new Map() });
  });

  it('adapts to the next type too where a hit passes two gates', () => {
    const state = adaptedAfter(
      at(50),
      [
        ['slash', 3],
        ['heat', 5],
        ['cold', 1],
      ],
      defence,
    );
    expect(state.adaptation?.adapted).toEqual(['heat', 'slash']);
  });

  it('leaves True, Finisher and Cinematic out, a bleed’s ticks too', () => {
    const state = adaptedAfter(
      at(70),
      [
        ['cinematic', 50],
        ['impact', 1],
      ],
      defence,
    );
    expect(state.adaptation?.adapted).toEqual(['impact']);
  });

  it('starts from what the scenario says, and leaves an enemy that doesn’t adapt alone', () => {
    const adaptation = { rule: RULE, most: 100, adapted: ['toxin' as const] };
    const state = adaptedAfter(at(70), [['impact', 1]], { ...defence, adaptation });
    expect(state.adaptation?.adapted).toEqual(['toxin']);
    const plain = { layer: 'health' as const, armor: 0, rules: LAYER_RULES, left: defence.left };
    expect(adaptedAfter(at(10), [['impact', 1]], plain)).toEqual(at(10));
  });
});
