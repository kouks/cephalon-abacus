import { describe, expect, it } from 'vitest';

import { enemy } from '@abacus/data/testing/fixtures';

import type { HitTrace } from '@/trace/hitTrace';
import { add, mod } from '@/testing/build';
import { attackOf, simulateBuild } from '@/testing/metrics';

type Stacking = {
  readonly duration: number;
  readonly decay?: 'one' | 'all';
  readonly perTrigger?: number;
};

/** +100% damage a stack, on a trigger, up to `max` stacks of `duration` seconds. */
const buffOn = (trigger: string, max: number, stacking: Stacking) =>
  mod('buff', [
    add('damage.base', 1, {
      condition: {
        trigger,
        target: 'self',
        stacks: { max, perTrigger: 1, decay: 'one', ...stacking },
      },
    }),
  ]);

type Fight = {
  readonly module: { readonly id: string };
  readonly state?: 'on' | 'off';
  readonly attack?: object;
  readonly scenario?: object;
  readonly enemies?: readonly object[];
};

/** The test rifle, which never crits, at 2 shots a second with the buff, for 5 s. */
const fightWith = ({ module, state = 'off', attack = {}, scenario = {}, enemies }: Fight) =>
  simulateBuild({
    modules: [module],
    attacks: [attackOf('normal', { fireRate: 2, statusChance: 0, ...attack })],
    build: { conditionals: { all: state, overrides: [] } },
    scenario: { duration: 5, ...scenario },
    ...(enemies === undefined ? {} : { enemies }),
  });

/** Each hit's time and the stacks the buff was at, to 2 places. */
const stacksOf = ({ trace }: { readonly trace: readonly HitTrace[] }) =>
  trace.map(({ t, switches = [] }) => [t, Math.round((switches[0]?.stacks ?? 0) * 100) / 100]);

const sum = (values: Iterable<number>) => [...values].reduce((total, value) => total + value, 0);

const times = (count: number) => Array.from({ length: count }, (_, shot) => shot / 2);

describe('a conditional switched on, in a fight (BIBLE §13, ABA-32)', () => {
  it('starts with all its stacks, and loses them as their time runs out', () => {
    const result = fightWith({ module: buffOn('onKill', 2, { duration: 3 }), state: 'on' });
    expect(stacksOf(result)).toEqual(times(10).map((t) => [t, t < 3 ? 2 : 0]));
  });

  it('deals as many stacks as the trace says it was at', () => {
    const { trace } = fightWith({ module: buffOn('onKill', 2, { duration: 3 }), state: 'on' });
    expect(trace.map(({ perType }) => Math.round(sum(perType.values())))).toEqual(
      times(10).map((t) => (t < 3 ? 3 : 1) * 103),
    );
  });
});

describe('kills elsewhere, at the scenario’s kill rate (ABA-32)', () => {
  const killing = (decay: 'one' | 'all', perTrigger = 1) =>
    fightWith({
      module: buffOn('onKill', 3, { duration: 2.5, decay, perTrigger }),
      scenario: { killRate: 1 },
    });

  it('gives each stack its own time with decay one: the oldest of 3 ends first (T-66)', () => {
    expect(stacksOf(killing('one')).slice(2)).toEqual([
      [1, 1],
      [1.5, 1],
      [2, 2],
      [2.5, 2],
      [3, 3],
      [3.5, 2],
      [4, 3],
      [4.5, 2],
    ]);
  });

  it('renews them all on each kill with decay all, so they stay at their most', () => {
    expect(
      stacksOf(killing('all'))
        .slice(2)
        .map(([, stacks]) => stacks),
    ).toEqual([1, 1, 2, 2, 3, 3, 3, 3]);
  });

  it('gives perTrigger stacks a kill, up to the most', () => {
    expect(
      stacksOf(killing('one', 2))
        .slice(2, 5)
        .map(([, stacks]) => stacks),
    ).toEqual([2, 2, 3]);
  });

  it('counts a kill on a weak point as often as the shots aim at one', () => {
    const module = buffOn('onWeakPointKill', 5, { duration: 20 });
    const aim = { head: 0.25, body: 0.75 };
    const result = fightWith({ module, scenario: { killRate: 1, aim, duration: 2.1 } });
    const shots = stacksOf(result).filter((_, hit) => hit % 2 === 0);
    expect(shots.map(([, stacks]) => stacks)).toEqual([0, 0, 0.25, 0.25, 0.5]);
  });

  it('makes no kills without a kill rate', () => {
    expect(
      stacksOf(fightWith({ module: buffOn('onKill', 3, { duration: 20 }) })).every(
        ([, n]) => n === 0,
      ),
    ).toBe(true);
  });
});

describe('triggers a fight’s own hits meet (ABA-32)', () => {
  it('earns from a proc of its type, as likely as the hit is to proc it', () => {
    const module = buffOn('onStatus:cold', 2, { duration: 20 });
    const attack = { damage: { cold: 100 }, statusChance: 0.5 };
    expect(stacksOf(fightWith({ module, attack })).slice(0, 3)).toEqual([
      [0, 0],
      [0.5, 0.5],
      [1, 1],
    ]);
  });

  it('earns from a proc of any type on `onStatus` (ABA-426)', () => {
    const module = buffOn('onStatus', 2, { duration: 20 });
    const attack = { damage: { cold: 100 }, statusChance: 0.5 };
    expect(stacksOf(fightWith({ module, attack })).slice(0, 3)).toEqual([
      [0, 0],
      [0.5, 0.5],
      [1, 1],
    ]);
  });

  it('earns nothing from a proc of another type', () => {
    const module = buffOn('onStatus:heat', 2, { duration: 20 });
    const attack = { damage: { cold: 100 }, statusChance: 1 };
    expect(stacksOf(fightWith({ module, attack })).every(([, stacks]) => stacks === 0)).toBe(true);
  });

  it('earns from a hit that neither crits nor procs, as likely as both (ABA-153)', () => {
    const attack = { critChance: 0.25, statusChance: 0.5, flags: ['canCrit'] };
    const result = fightWith({ module: buffOn('onPlainHit', 10, { duration: 20 }), attack });
    expect(stacksOf(result).slice(0, 3)).toEqual([
      [0, 0],
      [0.5, 0.38],
      [1, 0.75],
    ]);
  });

  it('earns nothing from a plain hit where it always procs', () => {
    const attack = { statusChance: 1.2 };
    const result = fightWith({ module: buffOn('onPlainHit', 10, { duration: 20 }), attack });
    expect(stacksOf(result).every(([, stacks]) => stacks === 0)).toBe(true);
  });

  it('earns from a crit, as likely as the hit is to crit', () => {
    const attack = { critChance: 0.25, flags: ['canCrit'] };
    const result = fightWith({ module: buffOn('onCrit', 10, { duration: 20 }), attack });
    expect(stacksOf(result).slice(0, 3)).toEqual([
      [0, 0],
      [0.5, 0.25],
      [1, 0.5],
    ]);
  });

  it('earns from a headshot and a weak point hit, not a body shot', () => {
    const aim = { head: 0.5, body: 0.5 };
    const scenario = { aim, duration: 1 };
    const heads = fightWith({ module: buffOn('onHeadshot', 10, { duration: 20 }), scenario });
    const weakPoints = fightWith({
      module: buffOn('onWeakPointHit', 10, { duration: 20 }),
      scenario,
    });
    expect(stacksOf(heads)).toEqual([
      [0, 0],
      [0, 0],
      [0.5, 0.5],
      [0.5, 0.5],
    ]);
    expect(stacksOf(weakPoints)).toEqual(stacksOf(heads));
  });

  it('earns nothing from an extra hit, though it lands on the head too', () => {
    const lash = { id: 'extra', pct: 0.3, damageType: 'toxin', procRule: 'never' };
    const spawn = { ...lash, critRule: 'never', factionRule: 'again' };
    const module = { ...buffOn('onHeadshot', 10, { duration: 20 }), spawns: [spawn] };
    const { trace } = fightWith({ module, scenario: { aim: { head: 1, body: 0 }, duration: 1 } });
    expect(trace.map(({ t, extraOf }) => [t, extraOf?.id])).toEqual([
      [0, undefined],
      [0, 'buff'],
      [0.5, undefined],
      [0.5, 'buff'],
    ]);
    expect(stacksOf({ trace }).at(-1)).toEqual([0.5, 1]);
  });

  it.each(['onReload', 'onReloadFromEmpty'])('earns %s once a reload ends (ABA-484)', (trigger) => {
    const module = buffOn(trigger, 1, { duration: 20 });
    const result = fightWith({ module, attack: {}, scenario: { duration: 5 } });
    const reloading = simulateBuild({
      modules: [module],
      attacks: [attackOf('normal', { fireRate: 2, statusChance: 0 })],
      weaponChange: { ammo: { magazine: 2, maxAmmo: 540, reloadStyle: 'magazine', reloadTime: 1 } },
      build: { conditionals: { all: 'off', overrides: [] } },
      scenario: { duration: 3 },
    });
    expect(stacksOf(result).every(([, stacks]) => stacks === 0)).toBe(true);
    expect(stacksOf(reloading)).toEqual([
      [0, 0],
      [0.5, 0],
      [2, 1],
      [2.5, 1],
    ]);
  });

  it('earns once a hit breaks the enemy’s shields', () => {
    const shielded = { ...enemy, id: 'shielded', baseShield: 150, baseHealth: 10_000 };
    const result = fightWith({
      module: buffOn('onShieldBreak', 1, { duration: 20 }),
      enemies: [shielded],
      scenario: { enemy: { id: 'shielded', level: 1, steelPath: false, modifiers: [] } },
    });
    expect(
      stacksOf(result)
        .slice(0, 4)
        .map(([, stacks]) => stacks),
    ).toEqual([0, 0, 1, 1]);
  });
});

describe('switched on or off (ABA-32)', () => {
  const damageOf = ({ trace }: { readonly trace: readonly HitTrace[] }) =>
    trace.map(({ perType }) => perType.get('impact'));

  it('comes to the same once its trigger is met as often as its stacks last', () => {
    const module = buffOn('onHeadshot', 1, { duration: 20 });
    const scenario = { aim: { head: 1, body: 0 } };
    const on = damageOf(fightWith({ module, state: 'on', scenario }));
    const off = damageOf(fightWith({ module, state: 'off', scenario }));
    expect(on[0]).toBeGreaterThan(off[0] ?? 0);
    expect(on.slice(1)).toEqual(off.slice(1));
  });

  it('draws whole stacks in Monte Carlo', () => {
    const attack = { critChance: 0.5, flags: ['canCrit'] };
    const scenario = { mode: 'montecarlo', runs: 3 };
    const result = fightWith({ module: buffOn('onCrit', 10, { duration: 20 }), attack, scenario });
    expect(stacksOf(result).every(([, stacks]) => Number.isInteger(stacks))).toBe(true);
  });
});

describe('what an effect requires, in a fight (BIBLE §13, T-66)', () => {
  /** +100% damage for 20 s after a headshot, while aiming: Galvanized Scope's shape. */
  const scope = mod('scope', [
    add('damage.base', 1, {
      condition: {
        trigger: 'onHeadshot',
        requires: ['whileAiming'],
        target: 'self',
        stacks: { max: 1, perTrigger: 1, decay: 'one', duration: 20 },
      },
    }),
  ]);

  const aiming = (state: 'on' | 'off') => {
    const { trace } = simulateBuild({
      modules: [scope],
      attacks: [attackOf('normal', { fireRate: 2, statusChance: 0 })],
      build: { conditionals: { all: 'off', overrides: [] }, aiming: state === 'on' },
      scenario: { duration: 1, aim: { head: 1, body: 0 } },
    });
    const firstTwo = trace.slice(0, 2);
    return {
      damage: firstTwo.map(({ perType }) => perType.get('impact') ?? 0),
      stacks: firstTwo.map(({ switches = [] }) =>
        switches.find((on) => on.trigger === 'onHeadshot'),
      ),
    };
  };

  it('earns its stacks from the hip too, and gives them only while aiming', () => {
    const hip = aiming('off');
    const aimed = aiming('on');
    expect(hip.stacks.map((on) => on?.stacks)).toEqual([0, 1]);
    expect(aimed.stacks.map((on) => on?.stacks)).toEqual([0, 1]);
    expect(hip.damage[1]).toBe(hip.damage[0]);
    expect(aimed.damage[1]).toBeCloseTo(2 * (hip.damage[0] ?? 0), 9);
  });
});
