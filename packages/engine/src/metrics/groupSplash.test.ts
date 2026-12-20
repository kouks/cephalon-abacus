import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';

import type { Assumptions } from '@/assumptions';
import { add, mod } from '@/testing/build';
import { AT_LEVEL_1, groupOf, groupSetupOf } from '@/testing/group';
import { AOE, BLAST, GRENADE, simulateBuild } from '@/testing/metrics';

/**
 * 75 impact, 1.5× on the made-up enemies, then a 100 blast whose share falls in a line to half at
 * its 4 m radius.
 */
const SHELL = { ...GRENADE, statusChance: 0 };
const BURST = {
  ...BLAST,
  damage: { blast: 100 },
  statusChance: 0,
  aoe: { ...AOE, curve: 'linear' },
};

/** A brute as the target, 10 m away, and grunts 1, 2, 4 and just over 4 m beside it. */
const HUDDLE = {
  placed: [0, 1, 2, 4, 4.01].map((x, index) => ({ id: index === 0 ? 'brute' : 'grunt', x, y: 10 })),
  targeting: { rule: 'value' },
};

type Shot = {
  readonly scenario?: object;
  readonly burst?: object;
  readonly assumptions?: Partial<Assumptions>;
  readonly modules?: readonly { readonly id: string }[];
};

const shoot = ({ scenario = {}, burst = {}, assumptions = {}, modules = [] }: Shot) =>
  simulateBuild({
    ...groupSetupOf({
      attacks: [SHELL, { ...BURST, ...burst }],
      modules,
      scenario: { duration: 0.1, group: HUDDLE, ...scenario },
    }),
    assumptions,
    build: { conditionals: { all: 'off', overrides: [] } },
  });

const takenOf = (result: ReturnType<typeof shoot>) =>
  must(result.timeline.group, 'A group fight').enemies.map(({ taken }) => taken);

/** What each took, as the target or not. */
const allOf = (result: ReturnType<typeof shoot>) =>
  takenOf(result).map(({ asTarget, splash }) => asTarget + splash);

describe.each(['expected', 'montecarlo'])('an explosion in a huddle, in %s (BIBLE §18)', (mode) => {
  it('reaches each enemy within its radius at its own falloff, and none past it', () => {
    expect(takenOf(shoot({ scenario: { mode } }))).toEqual([
      { asTarget: 75 * 1.5 + 100, splash: 0 },
      { asTarget: 0, splash: 87.5 },
      { asTarget: 0, splash: 75 },
      { asTarget: 0, splash: 50 },
      { asTarget: 0, splash: 0 },
    ]);
  });

  it('goes off short of the target, toward the player, as far as the shot misses by', () => {
    const aim = { head: 0, body: 1, missBy: 1 };
    const [brute, beside] = takenOf(shoot({ scenario: { mode, aim } }));
    expect(brute?.asTarget).toBeCloseTo(87.5, 9);
    expect(beside?.splash).toBeCloseTo(100 * (1 - Math.SQRT2 / 8), 9);
  });

  it('gives its target alone what a hit meets there: Condition Overload (its page, ABA-466)', () => {
    const overload = mod('overload', [
      add('damage.conditionOverload', { value: 1, times: ['statusType'] }),
    ]);
    const scenario = {
      mode,
      enemy: { id: 'brute', ...AT_LEVEL_1, statuses: { confusion: 1 } },
    };
    const burst = { gunCOMode: 'multiplicative' };
    const [plain, met] = [[], [overload]].map((modules) =>
      allOf(shoot({ scenario, burst, modules })),
    );
    expect(met?.[0]).toBeCloseTo(2 * (plain?.[0] ?? 0), 9);
    expect(met?.slice(1)).toEqual(plain?.slice(1));
  });

  it('reaches them where it goes off late', () => {
    const late = takenOf(
      shoot({ scenario: { mode, duration: 0.4 }, burst: { explosionDelay: 0.3 } }),
    );
    expect(late.map(({ splash }) => splash)).toEqual([0, 87.5, 75, 50, 0]);
  });

  it('goes off where its enemy died, and reaches the others still', () => {
    const killer = { ...SHELL, damage: { impact: 200 } };
    const group = groupOf(['chief', 'grunt']);
    const late = simulateBuild({
      ...groupSetupOf({
        attacks: [killer, { ...BURST, explosionDelay: 0.3 }],
        scenario: { mode, duration: 0.4, group },
      }),
    });
    const [chief, grunt] = takenOf(late);
    expect(chief?.asTarget).toBe(200);
    expect((grunt?.asTarget ?? 0) + (grunt?.splash ?? 0)).toBe(87.5);
  });

  it('clears a huddle faster than the same damage on one enemy at a time', () => {
    const scenario = { mode, duration: 20 };
    const one = { aoe: { ...AOE, curve: 'linear', radius: 0.5 } };
    const { timeToKill = 0 } = shoot({ scenario });
    expect(timeToKill).toBeGreaterThan(0);
    expect(timeToKill).toBeLessThan(shoot({ scenario, burst: one }).timeToKill ?? 0);
  });
});

/** +10% critical chance a crit, up to 30: a made-up mod on a crit's trigger. */
const ON_CRIT = mod('on-crit', [
  add('crit.chanceFlat', 0.1, {
    op: 'ADD',
    condition: {
      trigger: 'onCrit',
      target: 'self',
      stacks: { max: 30, perTrigger: 1, decay: 'all' },
    },
  }),
]);

describe('an explosion’s hits on the enemies it reaches (BIBLE §18)', () => {
  const stacksAt = (assumptions: Partial<Assumptions>) => {
    const crits = { critChance: 1, critMultiplier: 2, flags: ['isAoE', 'canCrit'] };
    const { trace } = shoot({
      scenario: { duration: 0.2 },
      burst: crits,
      assumptions,
      modules: [ON_CRIT],
    });
    return trace.at(-1)?.switches?.[0]?.stacks;
  };

  it('each meet the triggers of a hit, crits among them, unless the rule is off (T-135)', () => {
    expect(stacksAt({})).toBe(4);
    expect(stacksAt({ explosionHitsEach: false })).toBe(1);
  });
});
