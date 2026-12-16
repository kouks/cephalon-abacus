import { describe, expect, it } from 'vitest';

import type { HitTrace } from '@/trace/hitTrace';
import { add, mod } from '@/testing/build';
import { attackOf, simulateBuild } from '@/testing/metrics';

const spent = (trigger: string, max: number) => ({
  condition: { trigger, target: 'self', stacks: { max, perTrigger: 1, decay: 'spent' } },
});

/** Longbow Sharpshot: x4 on the next shot after a weak point hit (its wiki page). */
const SHARPSHOT = mod('longbow-sharpshot', [
  add('damage.final.sharpshot', 3, { op: 'MULTIPLY', ...spent('onWeakPointHit', 1) }),
]);

/** Secondary Surge: the next shot, +0.5% an energy a cast, up to x8 (its wiki page). */
const SURGE = mod('secondary-surge', [
  add(
    'damage.final.surge',
    { value: 0.005, times: ['energy'], max: 7 },
    { op: 'MULTIPLY', ...spent('onAbilityCast', 14) },
  ),
]);

/** Melee Animosity: +42% critical chance on the next heavy attack a normal hit (its wiki page). */
const ANIMOSITY = mod('melee-animosity', [
  add('crit.chance', 0.42, { filter: { attackTags: ['heavy'] }, ...spent('onNormalMeleeHit', 10) }),
]);

/** Each shot's damage: the test rifle never crits, at 2 shots a second. */
const shotsOf = ({ trace }: { readonly trace: readonly HitTrace[] }) => {
  const byTime = new Map<number, number>();
  for (const { t, perType, share = 1 } of trace) {
    const dealt = [...perType.values()].reduce((sum, value) => sum + value, 0);
    byTime.set(t, (byTime.get(t) ?? 0) + dealt * share);
  }
  return [...byTime.values()];
};

type Fight = {
  readonly modules: readonly { readonly id: string }[];
  readonly scenario?: object;
  readonly build?: object;
};

const fightOf = ({ modules, scenario = {}, build = {} }: Fight) =>
  simulateBuild({
    modules,
    attacks: [attackOf('normal', { fireRate: 2, statusChance: 0 })],
    build: { conditionals: { all: 'off', overrides: [] }, ...build },
    scenario: { duration: 2, ...scenario },
  });

/** What the modules multiply each shot of the fight by, against the same fight without them. */
const gainsOf = (fight: Fight) => {
  const plain = shotsOf(fightOf({ ...fight, modules: [] }));
  return rounded(shotsOf(fightOf(fight)).map((dealt, shot) => dealt / (plain[shot] ?? 0)));
};

/** To 9 places, past the sums' rounding. */
const rounded = (values: readonly number[]) => values.map((value) => Math.round(value * 1e9) / 1e9);

describe('Longbow Sharpshot in a fight (the wiki’s page, ABA-312)', () => {
  it('gives every weak point hit but the first x4', () => {
    const gains = gainsOf({ modules: [SHARPSHOT], scenario: { aim: { head: 1, body: 0 } } });
    expect(gains).toEqual([1, 4, 4, 4]);
  });

  it('never comes on for shots at the body', () => {
    expect(gainsOf({ modules: [SHARPSHOT] })).toEqual([1, 1, 1, 1]);
  });

  it('is on for the share of shots after a weak point hit: half of them, x2.5 in expected value', () => {
    const gains = gainsOf({ modules: [SHARPSHOT], scenario: { aim: { head: 0.5, body: 0.5 } } });
    expect(gains).toEqual([1, 2.5, 2.5, 2.5]);
  });
});

describe('Secondary Surge in a fight (the wiki’s page, ABA-312)', () => {
  const surged = (stacks: number, scenario: object = {}) =>
    gainsOf({
      modules: [SURGE],
      scenario,
      build: {
        player: { energy: 200 },
        conditionals: {
          all: 'off',
          overrides: [{ sourceId: 'secondary-surge', trigger: 'onAbilityCast', state: { stacks } }],
        },
      },
    });

  it('gives the first shot after a cast at 200 energy x2, and the next none', () => {
    expect(surged(1)).toEqual([2, 1, 1, 1]);
  });

  it('adds up casts to x8, and no further', () => {
    expect(surged(3)).toEqual([4, 1, 1, 1]);
    expect(surged(14)).toEqual([8, 1, 1, 1]);
  });

  it.each(['expected', 'montecarlo'] as const)(
    'comes back with each cast at the scenario’s rate, for the shot after it (ABA-341, %s)',
    (mode) => {
      expect(surged(1, { castRate: 1, mode, runs: 1 })).toEqual([2, 1, 2, 1]);
      expect(surged(0, { castRate: 1, mode, runs: 1 })).toEqual([1, 1, 2, 1]);
    },
  );
});

/** Two swings a second, and a heavy attack that winds up for 0.5 s and takes a second after. */
const SWING = attackOf('normal', { fireRate: 2, ammoCost: 0, statusChance: 0 });
const HEAVY = attackOf('heavy', {
  trigger: 'charge',
  chargeTime: 0.5,
  afterCharge: 'fireDelay',
  fireRate: 1,
  ammoCost: 0,
  statusChance: 0,
  flags: ['heavy', 'canCrit'],
});

const isHeavy = ({ factors }: HitTrace) => factors.some(({ name }) => name === 'combo');

describe('Melee Animosity in a rotation (the wiki’s page, ABA-312)', () => {
  const { trace } = simulateBuild({
    attacks: [SWING, HEAVY],
    weaponChange: {
      melee: { range: 2.9, comboDuration: 5, followThrough: 0.6, stanceClass: 'heavy-blade' },
    },
    modules: [ANIMOSITY],
    build: { heavyAt: 2, conditionals: { all: 'off', overrides: [] } },
    scenario: { duration: 40 },
  });
  const stacksAt = (hit: HitTrace) => hit.switches?.[0]?.stacks ?? 0;

  it('gives each heavy attack a stack for each swing before it, at most 10', () => {
    const heavies = trace.filter(isHeavy);
    expect(heavies.length).toBeGreaterThan(1);
    expect(heavies.map(stacksAt)).toEqual(heavies.map(() => 10));
  });

  it('is spent by the heavy attack: the swing after it starts from none', () => {
    const after = trace.findIndex(isHeavy) + 1;
    expect(trace.slice(after, after + 3).map(stacksAt)).toEqual([0, 1, 2]);
  });

  /** The critical chance Animosity's contribution adds to a hit's crit factor. */
  const animosityOf = ({ factors }: HitTrace) =>
    factors
      .filter(({ name }) => name === 'crit')
      .flatMap(({ effects }) => effects)
      .filter(({ source }) => source.id === 'melee-animosity')
      .reduce((sum, { value }) => sum + value, 0);

  it('adds 42% critical chance a stack to the heavy attack, and none to a swing', () => {
    const heavies = trace.filter(isHeavy);
    expect(rounded(heavies.map(animosityOf))).toEqual(heavies.map(() => 4.2));
    expect(trace.filter((hit) => !isHeavy(hit)).every((hit) => animosityOf(hit) === 0)).toBe(true);
  });
});

describe('Melee Animosity under slams (its wiki page, ABA-502)', () => {
  const SLAM = attackOf('slam', { fireRate: 2, ammoCost: 0, statusChance: 0, flags: ['slam'] });

  it('gains no stack from a slam, which is no normal attack', () => {
    const { trace } = simulateBuild({
      attacks: [SLAM],
      weaponChange: {
        melee: { range: 2.9, comboDuration: 5, followThrough: 0.6, stanceClass: 'heavy-blade' },
      },
      modules: [ANIMOSITY],
      build: { conditionals: { all: 'off', overrides: [] } },
      scenario: { duration: 4 },
    });
    expect(trace.length).toBeGreaterThan(2);
    expect(trace.map((hit) => hit.switches?.[0]?.stacks ?? 0)).toEqual(trace.map(() => 0));
  });
});
