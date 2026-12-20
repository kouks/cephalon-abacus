import { describe, expect, it } from 'vitest';

import { add, mod } from '@/testing/build';
import { groupSetupOf } from '@/testing/group';
import { BLAST, GRENADE, attackOf, simulateBuild } from '@/testing/metrics';

/** +10% flat critical chance each time the trigger is met, gone after 6 big crits, as Secondary Enervate's. */
const stacksOn = (trigger: string) =>
  mod('stacks', [
    add('crit.chanceFlat', 0.1, {
      op: 'ADD',
      condition: {
        trigger,
        target: 'self',
        stacks: { max: 200, perTrigger: 1, decay: 'all', resetOn: 'onBigCrit', resetAfter: 6 },
      },
    }),
  ]);

type Fight = {
  readonly attacks: readonly object[];
  readonly trigger?: string;
  readonly mode?: string;
  readonly duration?: number;
};

const scenarioOf = ({ mode = 'expected', duration = 3 }: Fight) => ({ mode, duration, runs: 1 });

/** The stacks each shot fires at, in order: a delayed explosion's are its shot's. */
const stacksOf = ({ trace }: ReturnType<typeof simulateBuild>) => {
  const shots = trace.filter(({ firedAt }) => firedAt === undefined);
  return [...new Map(shots.map(({ t, switches }) => [t, switches?.[0]?.stacks])).values()];
};

const stacksIn = (fight: Fight) =>
  stacksOf(
    simulateBuild({
      attacks: fight.attacks,
      modules: [stacksOn(fight.trigger ?? 'onHitTogether')],
      build: { conditionals: { all: 'off', overrides: [] } },
      scenario: scenarioOf(fight),
    }),
  );

const PROJECTILE = { shotType: 'projectile', projectileSpeed: 1000 };
const ROCKETS = { ...GRENADE, ...PROJECTILE, fireRate: 1, statusChance: 0, multishot: 3 };
const EXPLOSIONS = { ...BLAST, statusChance: 0, multishot: 3 };

describe.each(['expected', 'montecarlo'])('hits that land together, in %s (ABA-609)', (mode) => {
  it('count once, a shot’s rockets and their explosions, as an Akarius’s (Pavel)', () => {
    const attacks = [ROCKETS, EXPLOSIONS];
    expect(stacksIn({ attacks, mode })).toEqual([0, 1, 2]);
  });

  it('count each where a trigger counts pellets, as Split Flights’ does (its page)', () => {
    const attacks = [{ ...ROCKETS, linkedAttacks: [] }];
    expect(stacksIn({ attacks, mode, trigger: 'onHit' })).toEqual([0, 3, 6]);
  });

  it('count apart in explosions that go off late, as a Kompressa’s bubbles don’t land together', () => {
    const attacks = [ROCKETS, { ...EXPLOSIONS, explosionDelay: 0.5 }];
    expect(stacksIn({ attacks, mode })).toEqual([0, 4, 8]);
  });

  it('are one big crit, and one a bubble in explosions that go off late', () => {
    const orange = { critChance: 2, critMultiplier: 2, flags: ['isAoE', 'canCrit'] };
    const after = (blast: object) =>
      stacksIn({ attacks: [ROCKETS, { ...EXPLOSIONS, ...orange, ...blast }], mode, duration: 8 });
    expect(after({})).toEqual([0, 1, 2, 3, 4, 5, 0, 1]);
    expect(after({ explosionDelay: 0.5 })).toEqual([0, 4, 0, 4, 0, 4, 0, 4]);
  });
});

describe.each(['expected', 'montecarlo'])('a status’s ticks as hits, in %s (ABA-609)', (mode) => {
  const shot = (change: object) => [attackOf('normal', { statusChance: 1, ...change })];
  const ONE_IN_TWO_SECONDS = { fireRate: 0.5 };
  const stacksWith = (change: object) =>
    stacksIn({ attacks: shot({ ...ONE_IN_TWO_SECONDS, ...change }), mode, duration: 5 });

  it('count Blast whose fuse runs out, once a moment however many stacks', () => {
    expect(stacksWith({ damage: { blast: 100 } })).toEqual([0, 2, 4]);
    expect(stacksWith({ damage: { blast: 100 }, multishot: 3 })).toEqual([0, 2, 4]);
  });

  it('count no Blast that goes off at 10 stacks', () => {
    expect(stacksWith({ damage: { blast: 100 }, multishot: 10 })).toEqual([0, 1, 2]);
  });

  it.each(['electricity', 'heat', 'toxin', 'slash'])('count none of %s’s', (type) => {
    expect(stacksWith({ damage: { [type]: 100 } })).toEqual([0, 1, 2]);
  });
});

describe.each(['expected', 'montecarlo'])('hits together on a group, in %s (ABA-609)', (mode) => {
  /** Three brutes one behind the other, 10 m away. */
  const line = (apart: number) => ({
    placed: [0, 1, 2].map((index) => ({ id: 'brute', x: 0, y: 10 + index * apart })),
    targeting: { rule: 'value' },
  });

  const stacksAt = (attacks: readonly object[], apart = 1) =>
    stacksOf(
      simulateBuild({
        ...groupSetupOf({
          attacks,
          modules: [stacksOn('onHitTogether')],
          scenario: { ...scenarioOf({ attacks, mode, duration: 5 }), group: line(apart) },
        }),
        build: { conditionals: { all: 'off', overrides: [] } },
      }),
    );

  const LIGHT = { damage: { impact: 1 }, statusChance: 0, fireRate: 0.5 };

  it('count once for an explosion, however many enemies and rockets', () => {
    const rockets = (multishot: number) => [
      { ...ROCKETS, ...LIGHT, multishot },
      { ...EXPLOSIONS, damage: { blast: 1 }, multishot },
    ];
    expect(stacksAt(rockets(1))).toEqual([0, 1, 2]);
    expect(stacksAt(rockets(2))).toEqual([0, 1, 2]);
  });

  it('count once an enemy for a projectile that goes through them, and once for a hitscan shot', () => {
    const through = { ...LIGHT, punchThrough: 1.5, multishot: 2 };
    expect(stacksAt([attackOf('normal', { ...through, ...PROJECTILE })])).toEqual([0, 3, 6]);
    expect(stacksAt([attackOf('normal', through)])).toEqual([0, 1, 2]);
  });

  it('count Blast once as its fuses run out on several enemies at once', () => {
    const through = { damage: { blast: 1 }, statusChance: 1, fireRate: 0.5, punchThrough: 1.5 };
    expect(stacksAt([attackOf('normal', through)])).toEqual([0, 2, 4]);
  });

  it('count no Blast on an enemy that dies before its fuse runs out', () => {
    const kills = { damage: { blast: 100_000 }, statusChance: 1, fireRate: 0.5 };
    expect(stacksAt([attackOf('normal', kills)], 10)).toEqual([0, 1, 2]);
  });
});
