import { describe, expect, it } from 'vitest';

import type { RivenInput } from './rivenOf';
import type { RivenStatId } from './rivenStats';
import { rivenOf } from './rivenOf';

const input = (stats: RivenInput['stats'], change: Partial<RivenInput> = {}): RivenInput => ({
  name: 'My riven',
  gameVersion: '44.1.4.1',
  slot: 'primary',
  stats,
  ...change,
});

const made = (stats: RivenInput['stats'], change: Partial<RivenInput> = {}) => {
  const result = rivenOf(input(stats, change));
  if (!result.ok) throw new Error(result.problems.join('\n'));
  return result;
};

const problemsOf = (stats: RivenInput['stats'], change: Partial<RivenInput> = {}) => {
  const result = rivenOf(input(stats, change));
  return result.ok ? [] : result.problems;
};

describe('rivenOf', () => {
  it("makes T-90's Felarx riven from the stats the game shows", () => {
    const { module, leftOut } = made([
      { stat: 'multishot', shown: 136.7 },
      { stat: 'weakPointDamage', shown: 276 },
      { stat: 'toxin', shown: 110.1 },
      { stat: 'critChance', shown: -88.7 },
    ]);
    expect(module).toMatchObject({
      id: expect.stringMatching(/^user:riven-[0-9a-f]{8}$/) as unknown,
      kind: 'riven',
      compat: { slots: ['primary'] },
    });
    expect(module.effects).toEqual([
      { bucket: 'multishot', op: 'STACKING_MULTIPLY', value: 1.367 },
      { bucket: 'weakPoint.damage', op: 'ADD', value: 2.76 },
      { bucket: 'damage.element.toxin', op: 'STACKING_MULTIPLY', value: 1.101 },
      { bucket: 'crit.chance', op: 'STACKING_MULTIPLY', value: -0.887 },
    ]);
    expect(leftOut).toEqual([]);
  });

  it('reads faction damage as the multiplier it shows', () => {
    const { module } = made([
      { stat: 'grineer', shown: 1.46 },
      { stat: 'corpus', shown: 0.55 },
    ]);
    expect(module.effects.map(({ bucket, value }) => [bucket, value])).toEqual([
      ['damage.faction.grineer', 0.46],
      ['damage.faction.corpus', -0.45],
    ]);
  });

  it('adds metres, seconds and counts as they are', () => {
    const { module } = made([
      { stat: 'range', shown: 2.4 },
      { stat: 'comboDuration', shown: 8.2 },
    ]);
    expect(module.effects).toEqual([
      { bucket: 'range', op: 'ADD', value: 2.4 },
      { bucket: 'combo.duration', op: 'ADD', value: 8.2 },
    ]);
  });

  it('gives heavy attacks their crit chance twice', () => {
    const { module } = made([{ stat: 'critChanceHeavy', shown: 150 }], { slot: 'melee' });
    expect(module.effects).toEqual([
      { bucket: 'crit.chance', op: 'STACKING_MULTIPLY', value: 1.5 },
      {
        bucket: 'crit.chance',
        op: 'STACKING_MULTIPLY',
        value: 1.5,
        filter: { attackTags: ['heavy'] },
      },
    ]);
  });

  it('takes the chance to gain combo off the combo count chance (Pavel, ABA-612)', () => {
    const { module, leftOut } = made([{ stat: 'comboGainChance', shown: -56.1 }], {
      slot: 'melee',
    });
    expect(module.effects).toEqual([{ bucket: 'combo.chance', op: 'ADD', value: -0.561 }]);
    expect(leftOut).toEqual([]);
  });

  it('says what it leaves out, and makes no effect of it', () => {
    const { module, leftOut } = made([
      { stat: 'damage', shown: 100 },
      { stat: 'finisherDamage', shown: 120 },
    ]);
    expect(module.effects.map(({ bucket }) => bucket)).toEqual(['damage.base']);
    expect(leftOut).toEqual(['Finisher Damage: the engine leaves out finishers']);
  });

  it('gives a slide or a slam alone its stat (ABA-502)', () => {
    const { module } = made(
      [
        { stat: 'slideCritChance', shown: 120 },
        { stat: 'slamDamage', shown: 90 },
      ],
      { slot: 'melee' },
    );
    expect(module.effects.map(({ bucket, filter }) => [bucket, filter?.attackTags])).toEqual([
      ['crit.chance', ['slide']],
      ['damage.multiplier.slam', ['slam']],
    ]);
  });

  it('reloads a share of the magazine a second while holstered, flat', () => {
    const { module, leftOut } = made([{ stat: 'reloadWhileHolstered', shown: 90 }]);
    expect(module.effects).toEqual([{ bucket: 'holsterReload', op: 'ADD', value: 0.9 }]);
    expect(leftOut).toEqual([]);
  });

  it('takes a spliced trait as one of its four stats', () => {
    const three = (['damage', 'multishot', 'critChance'] as const).map((stat) => ({
      stat,
      shown: 100,
    }));
    expect(made([...three, { stat: 'viral', shown: 90 }]).module.effects).toHaveLength(4);
  });

  const all = (stats: readonly RivenStatId[]) => stats.map((stat) => ({ stat, shown: 90 }));

  it.each([
    {
      what: 'five stats',
      stats: all(['damage', 'multishot', 'critChance', 'critDamage', 'toxin']),
      change: {},
      problem: 'A riven has at most 4 stats',
    },
    {
      what: 'four stats and a spliced trait',
      stats: all(['damage', 'multishot', 'critChance', 'critDamage', 'viral']),
      change: {},
      problem: 'A riven has at most 4 stats',
    },
    {
      what: 'two spliced traits',
      stats: all(['viral', 'statusDamage']),
      change: {},
      problem: 'A riven has at most one spliced trait',
    },
    {
      what: 'a stat twice',
      stats: all(['damage', 'damage']),
      change: {},
      problem: 'A riven has each stat once',
    },
  ])('refuses $what', ({ stats, change, problem }) => {
    expect(problemsOf(stats, change)).toEqual([problem]);
  });

  it('scales stats shown at a lower rank to rank 8, × 9 ÷ (rank + 1)', () => {
    const { module } = made(
      [
        { stat: 'multishot', shown: 45.6 },
        { stat: 'grineer', shown: 1.15 },
        { stat: 'range', shown: 0.9 },
      ],
      { rank: 2 },
    );
    expect(module.effects).toEqual([
      { bucket: 'multishot', op: 'STACKING_MULTIPLY', value: 1.368 },
      { bucket: 'damage.faction.grineer', op: 'STACKING_MULTIPLY', value: 0.45 },
      { bucket: 'range', op: 'ADD', value: 2.7 },
    ]);
    expect(module.rank).toEqual({ max: 8, perRank: 'linear' });
    expect(module.description).toEqual([
      '+136.8% Multishot',
      'x1.45 Damage to Grineer',
      '+2.7m Range',
    ]);
  });

  it('keeps its drain at rank 0, and its polarity', () => {
    const { module } = made([{ stat: 'damage', shown: 50 }], {
      rank: 3,
      drain: 13,
      polarity: 'madurai',
    });
    expect(module).toMatchObject({ drain: 10, polarity: 'madurai' });
  });

  it('drains 10 at rank 0 when its card isn’t given', () => {
    expect(made([{ stat: 'damage', shown: 50 }], { rank: 3 }).module.drain).toBe(10);
  });

  it('takes a rank from 0 to 8 alone', () => {
    expect(problemsOf([], { rank: 9 })).toEqual(["A riven's rank is a whole number from 0 to 8"]);
    expect(problemsOf([], { rank: 0 })).toEqual([]);
  });
});
