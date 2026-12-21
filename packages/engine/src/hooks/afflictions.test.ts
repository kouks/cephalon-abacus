import { must } from '@abacus/data/assert';
import { describe, expect, it } from 'vitest';

import { DEFAULT_ASSUMPTIONS } from '@/assumptions';
import { buildAttack } from '@/build/buildAttack';
import { hookSpawns } from '@/resolve/hookHits';
import { add, mod } from '@/testing/build';
import { hit, loadoutOf } from '@/testing/hit';
import { attackOf, measureBuild, simulateBuild } from '@/testing/metrics';

import { afflictions } from './afflictions';
import type { Carried } from './registry';

const context = (
  on: readonly (readonly [string, Carried])[],
  assumptions = DEFAULT_ASSUMPTIONS,
) => ({
  on: new Map(on),
  share: 1,
  seeded: (status: string, damage: number) => (status === 'virus' ? 0 : damage),
  assumptions,
});

const TOXIN = ['poison', { stacks: 2, dealt: 225 }] as const;
const VIRAL = ['virus', { stacks: 1, dealt: 0 }] as const;

const LIFTED = [{ status: 'lifted', count: 1 }];
const KNOCKED_DOWN = [{ status: 'knockdown', count: 1 }];

const damageOf = (hits: ReturnType<typeof afflictions>) =>
  hits.map(({ dealt }) => [...dealt.values()].reduce((sum, each) => sum + each, 0));

describe('Melee Afflictions’ hits (T-119, T-139, ABA-560)', () => {
  it('are one on a knockdown: the mean behind each status’s stacks, and 6 more of each status', () => {
    const [hit, ...more] = afflictions(context([TOXIN, VIRAL]), KNOCKED_DOWN);
    expect(more).toEqual([]);
    expect(hit?.dealt).toEqual(
      new Map([
        ['poison', 225],
        ['virus', 0],
      ]),
    );
    expect(hit?.procs).toEqual([
      { status: 'poison', count: 6 },
      { status: 'virus', count: 6 },
    ]);
  });

  it('are two on Lifted, of one size where one status deals damage, and one if the bug is gone', () => {
    expect(damageOf(afflictions(context([TOXIN, VIRAL]), LIFTED))).toEqual([225, 225]);
    const fixed = { ...DEFAULT_ASSUMPTIONS, afflictionsTwiceOnLifted: false };
    expect(damageOf(afflictions(context([TOXIN], fixed), LIFTED))).toEqual([225]);
  });

  it('grow with a second status that deals damage: T-119’s 71 and 126 of Toxin and Blast', () => {
    const on = [
      ['poison', { stacks: 2, dealt: 150 }],
      ['detonate', { stacks: 1, dealt: 558 }],
    ] as const;
    const [first, second] = damageOf(afflictions(context(on), LIFTED));
    expect(first).toBe(708);
    expect(second).toBeCloseTo((2 * 150 + 6 * 708) / 8 + (558 + 6 * 708) / 7, 9);
  });

  it('are none of a hit that doesn’t fling the enemy, or of an enemy with no status', () => {
    expect(afflictions(context([TOXIN]), [{ status: 'bleed', count: 1 }])).toEqual([]);
    expect(afflictions(context([]), LIFTED)).toEqual([]);
  });

  it('come as likely as the hit flings the enemy, and each status counts as likely as it is there', () => {
    const half = ['poison', { stacks: 0.5, dealt: 100 }] as const;
    const [hit] = afflictions(context([half]), [{ status: 'ragdoll', count: 0.25 }]);
    expect(hit).toEqual({
      likely: 0.25,
      dealt: new Map([['poison', 50]]),
      procs: [{ status: 'poison', count: 3 }],
    });
  });

  it('bring as many stacks as the arcane’s rank says: 3 at rank 2 of 5', () => {
    const [hit] = afflictions({ ...context([TOXIN]), share: 0.5 }, KNOCKED_DOWN);
    expect(hit?.procs).toEqual([{ status: 'poison', count: 3 }]);
  });
});

describe('Melee Afflictions in a build', () => {
  const HEAVY = attackOf('heavy', {
    damage: { impact: 100 },
    ...{ statusChance: 0, critChance: 0 },
    forcedProcs: [
      { status: 'lifted', count: 1 },
      { status: 'bleed', count: 1 },
    ],
    flags: ['heavy'],
  });
  const AFFLICTIONS = mod('melee-afflictions', [], { hooks: ['arcane.melee-afflictions'] });
  const DUMMY = { id: 'neutral-dummy', level: 1, steelPath: false, modifiers: [] };

  const extrasOf = (setup: Parameters<typeof measureBuild>[0]) =>
    must(measureBuild(setup).byAttack[0]?.shots[0]?.shot.hits[0], 'A hit').extras;

  const setup = { attacks: [HEAVY], modules: [AFFLICTIONS], scenario: { enemy: DUMMY } };

  it('counts the hit’s own procs, and names the arcane, white and of the status’s own type', () => {
    const extras = extrasOf(setup);
    expect(extras.map(({ hit }) => [hit.total, [...hit.perType.keys()]])).toEqual([
      [100, ['slash']],
      [100, ['slash']],
    ]);
    expect(extras.map(({ hit }) => hit.trace.procs)).toEqual([
      [{ status: 'bleed', count: 6 }],
      [{ status: 'bleed', count: 6 }],
    ]);
    expect(extras[0]?.hit.trace.extraOf).toEqual({
      id: 'melee-afflictions',
      name: 'melee-afflictions',
    });
  });

  it('counts faction once in the hit, on seeds with it already, and once more on the ticks', () => {
    const bane = mod('bane', [add('damage.faction.all', 0.5)]);
    const [extra, second] = extrasOf({ ...setup, modules: [AFFLICTIONS, bane] });
    expect(extra?.hit.total).toBeCloseTo(150 * 1.5, 9);
    // 6 Bleeds of 225, with one +1, × 0.35 and faction again.
    expect(extra?.hit.trace.dots[0]?.damage).toBeCloseTo((6 * 225 + 1) * 0.35 * 1.5, 3);
    // The slam's Bleed of 150 and the first hit's 6 of 225.
    expect(second?.hit.total).toBeCloseTo(((150 + 6 * 225) / 7) * 1.5, 9);
  });

  it('gives none on Overguard, which no hit lifts', () => {
    const loadout = loadoutOf({ modules: [AFFLICTIONS], attack: HEAVY });
    const built = buildAttack(loadout, must(loadout.weapon.attacks[0], 'An attack'));
    const landed = hit({ modules: [AFFLICTIONS], attack: HEAVY });
    expect(hookSpawns(built, landed)).toHaveLength(2);
    const trace = { ...landed.trace, layer: 'overguard' } as const;
    expect(hookSpawns(built, { ...landed, trace })).toEqual([]);
  });

  it('lets Archon Vitality add one stack to an extra hit’s 6, as its page says, not 6', () => {
    const vitality = mod('archon-vitality', [], { hooks: ['mod.archon-vitality'] });
    const forcedProcs = [
      { status: 'lifted', count: 1 },
      { status: 'ignite', count: 1 },
    ];
    const [extra] = extrasOf({
      ...{ ...setup, attacks: [{ ...HEAVY, forcedProcs }], modules: [AFFLICTIONS, vitality] },
      weaponChange: { compatTags: ['POWER_WEAPON'] },
    });
    expect(extra?.hit.trace.procs).toEqual([{ status: 'ignite', count: 7 }]);
  });

  it('finds the stacks its earlier hits left in a fight, each at what its hit dealt', () => {
    const scenario = { enemy: DUMMY, duration: 1.5 };
    const { trace } = simulateBuild({ ...setup, scenario });
    const added = trace.filter(({ extraOf }) => extraOf !== undefined);
    expect(added.length).toBeGreaterThan(2);
    for (const { perType } of added) expect(perType.get('slash')).toBeCloseTo(100, 6);
  });
});
