import { describe, expect, it } from 'vitest';

import { add, mod } from '@/testing/build';
import { AT_LEVEL_1, groupOf, groupSetupOf } from '@/testing/group';
import { attackOf, simulateBuild } from '@/testing/metrics';

/** +10% damage a stack, on a melee kill, up to 2 stacks, which run out 1.2 s after the last. */
const ON_MELEE_KILL = mod('on-melee-kill', [
  add('damage.base', 0.1, {
    condition: {
      trigger: 'onMeleeKill',
      target: 'self',
      stacks: { max: 2, perTrigger: 1, decay: 'all', duration: 1.2 },
    },
  }),
]);

/** Two swings a second, with no procs, of a melee weapon that reaches 2.9 m. */
const SWING = attackOf('normal', { statusChance: 0, ammoCost: 0, fireRate: 2 });
const MELEE = { range: 2.9, comboDuration: 5, followThrough: 1, stanceClass: 'heavy-blade' };

type Fight = {
  readonly scenario?: object;
  readonly state?: 'on' | 'off';
  readonly weaponChange?: object;
};

const fightWith = ({ scenario = {}, state = 'off', weaponChange = { melee: MELEE } }: Fight) =>
  simulateBuild({
    ...groupSetupOf({
      attacks: [SWING],
      modules: [ON_MELEE_KILL],
      scenario: { distance: 1, ...scenario },
    }),
    weaponChange,
    build: { conditionals: { all: state, overrides: [] } },
  });

type Fought = ReturnType<typeof fightWith>;

const killsOf = ({ timeline }: Fought) =>
  timeline.events.flatMap((event) => (event.kind === 'kill' ? [event.t] : []));

/** The stacks the mod was at on each swing: its first hit's. */
const stacksOf = ({ trace }: Fought) =>
  [...new Map(trace.map(({ t, switches = [] }) => [t, switches[0]?.stacks])).entries()].map(
    ([t, stacks = 0]) => ({ t, stacks }),
  );

const heldAt = (fought: Fought) => new Set(stacksOf(fought).map(({ stacks }) => stacks));

/** A brute the weapon takes first, two grunts beside it that its swings hit too, and one far off. */
const BESIDE = groupOf([], {
  placed: [
    { id: 'brute', x: 0, y: 10 },
    { id: 'grunt', x: 1, y: 10 },
    { id: 'grunt', x: -1, y: 10 },
    { id: 'grunt', x: 0, y: 30 },
  ],
});

describe.each(['expected', 'montecarlo'])('a melee weapon’s kills in a group, in %s', (mode) => {
  it('earn on-melee-kill stacks, beside the target as much as of it, which run out (ABA-608)', () => {
    const fought = fightWith({ scenario: { mode, group: BESIDE } });
    const [beside = 0, other, target = 0] = killsOf(fought);
    expect(other).toBe(beside);
    expect(target).toBeGreaterThan(beside + 1.2);
    const stacksFrom = (t: number) => {
      if (t > target) return t < target + 1.2 ? 1 : 0;
      return t > beside && t < beside + 1.2 ? 2 : 0;
    };
    expect(stacksOf(fought)).toEqual(
      stacksOf(fought).map(({ t }) => ({ t, stacks: stacksFrom(t) })),
    );
    expect(heldAt(fought)).toEqual(new Set([0, 2, 1]));
  });
});

describe('on-melee-kill stacks (ABA-608)', () => {
  it('come from a melee weapon’s kills elsewhere too, against one enemy', () => {
    const fought = fightWith({ scenario: { enemy: { id: 'brute', ...AT_LEVEL_1 }, killRate: 1 } });
    expect([...heldAt(fought)]).toEqual([0, 1, 2]);
  });

  it('run out in a melee fight with no kills to earn them, as on-kill ones do (ABA-424)', () => {
    const scenario = { enemy: { id: 'brute', ...AT_LEVEL_1 } };
    expect([...heldAt(fightWith({ scenario, state: 'on' }))]).toEqual([2, 0]);
    expect([...heldAt(fightWith({ scenario }))]).toEqual([0]);
  });

  it('stay as set for a gun, whose kills are no melee kills', () => {
    const gun = { scenario: { group: BESIDE, killRate: 1 }, weaponChange: {} };
    expect(heldAt(fightWith({ ...gun, state: 'on' }))).toEqual(new Set([2]));
    expect(heldAt(fightWith(gun))).toEqual(new Set([0]));
  });
});

/** +30% status duration for 1.2 s, on a heavy attack kill: Harmony's Harmonic Resonance, cut short. */
const ON_HEAVY_KILL = mod('on-heavy-kill', [
  add('status.duration', 0.3, {
    condition: {
      trigger: 'onHeavyAttackKill',
      target: 'self',
      stacks: { max: 1, perTrigger: 1, decay: 'all', duration: 1.2 },
    },
  }),
]);

const heldWith = (flags: readonly string[], state: 'on' | 'off') =>
  heldAt(
    simulateBuild({
      attacks: [{ ...SWING, flags }],
      modules: [ON_HEAVY_KILL],
      scenario: { duration: 10, killRate: 0.25 },
      weaponChange: { melee: MELEE },
      build: { conditionals: { all: state, overrides: [] } },
    }),
  );

describe('on-heavy-attack-kill stacks (ABA-667)', () => {
  it('come from the kills of a fight of heavy attacks, and run out', () => {
    expect(heldWith(['heavy'], 'off')).toEqual(new Set([0, 1]));
    expect(heldWith(['heavy'], 'on')).toEqual(new Set([1, 0]));
  });

  it('stay as set with a light attack, whose kills are none', () => {
    expect(heldWith([], 'off')).toEqual(new Set([0]));
    expect(heldWith([], 'on')).toEqual(new Set([1]));
  });
});
