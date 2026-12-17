import { describe, expect, it } from 'vitest';

import type { HitTrace } from '@/trace/hitTrace';
import { add, mod } from '@/testing/build';
import { attackOf, simulateBuild } from '@/testing/metrics';

/** +100% damage a stack, on an ability cast, up to 3 stacks of 2.5 s. */
const onCast = (decay: 'one' | 'all') =>
  mod('on-cast', [
    add('damage.base', 1, {
      condition: {
        trigger: 'onAbilityCast',
        target: 'self',
        stacks: { max: 3, perTrigger: 1, decay, duration: 2.5 },
      },
    }),
  ]);

type Fight = {
  readonly decay?: 'one' | 'all';
  readonly state?: 'on' | 'off';
  readonly scenario?: object;
};

/** The test rifle, which never crits, at 2 shots a second with the on-cast module. */
const fightWith = ({ decay = 'one', state = 'off', scenario = {} }: Fight) =>
  simulateBuild({
    modules: [onCast(decay)],
    attacks: [attackOf('normal', { fireRate: 2, statusChance: 0 })],
    build: { conditionals: { all: state, overrides: [] } },
    scenario: { duration: 5, ...scenario },
  });

/** Each hit's time and the stacks the module was at, to 2 places. */
const stacksOf = ({ trace }: { readonly trace: readonly HitTrace[] }) =>
  trace.map(({ t, switches = [] }) => [t, Math.round((switches[0]?.stacks ?? 0) * 100) / 100]);

describe('ability casts at the scenario’s cast rate (ABA-341)', () => {
  it.each(['expected', 'montecarlo'] as const)(
    'earn on-cast stacks, each with its own time with decay one (%s)',
    (mode) => {
      const result = fightWith({ scenario: { castRate: 1, mode, runs: 1 } });
      expect(stacksOf(result).slice(2)).toEqual([
        [1, 1],
        [1.5, 1],
        [2, 2],
        [2.5, 2],
        [3, 3],
        [3.5, 2],
        [4, 3],
        [4.5, 2],
      ]);
    },
  );

  it('rise and fall with the casts with decay all: a cast every 4 s, stacks of 2.5 s', () => {
    const result = fightWith({ decay: 'all', scenario: { castRate: 0.25, duration: 10 } });
    const rising = (t: number) => (t >= 4 && t < 6.5) || t >= 8;
    expect(stacksOf(result)).toEqual(stacksOf(result).map(([t = 0]) => [t, rising(t) ? 1 : 0]));
  });

  it('start from the stacks the scenario sets, which then run out', () => {
    const result = fightWith({ state: 'on', scenario: { castRate: 0.25 } });
    expect(stacksOf(result).map(([, stacks]) => stacks)).toEqual([3, 3, 3, 3, 3, 0, 0, 0, 1, 1]);
  });

  it('are marked in the run, with no source, at each cast', () => {
    const { timeline } = fightWith({ scenario: { castRate: 1 } });
    expect(timeline.events.filter(({ kind }) => kind === 'cast')).toEqual(
      [1, 2, 3, 4].map((t) => ({ kind: 'cast', t })),
    );
  });

  it('are none without a rate: on-cast stacks stay as the scenario sets them all fight', () => {
    const held = fightWith({ state: 'on' });
    expect(stacksOf(held).every(([, stacks]) => stacks === 3)).toBe(true);
    expect(held.timeline.events.map(({ kind }) => kind)).not.toContain('cast');
    expect(stacksOf(fightWith({})).every(([, stacks]) => stacks === 0)).toBe(true);
  });

  it('count a module cast in place of a reload too, with no rate: Resupply’s, at the end of the magazine', () => {
    const resupply = mod('resupply', [], {
      spawns: [
        {
          ...{ id: 'resupply', pct: 0.25, damageType: 'chosen', procRule: 'always' },
          ...{ critRule: 'never', factionRule: 'again', clearedByReload: true },
        },
      ],
      reloadsByCast: true,
    });
    const { trace } = simulateBuild({
      modules: [onCast('all'), resupply],
      attacks: [attackOf('normal', { statusChance: 0 })],
      build: {
        modules: [{ moduleId: 'on-cast' }, { moduleId: 'resupply', element: 'heat' }],
        reloadByCast: true,
        conditionals: { all: 'off', overrides: [] },
      },
      scenario: { duration: 8 },
    });
    const shots = trace.filter(({ extraOf }) => extraOf === undefined);
    const castAt = 45 / 8;
    expect(
      shots.filter(({ t }) => t < castAt).every((hit) => stacksOf({ trace: [hit] })[0]?.[1] === 0),
    ).toBe(true);
    expect(
      shots.filter(({ t }) => t >= castAt).every((hit) => stacksOf({ trace: [hit] })[0]?.[1] === 1),
    ).toBe(true);
  });
});
