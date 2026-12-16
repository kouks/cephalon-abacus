import { describe, expect, it } from 'vitest';

import type { Scenario } from '#data/schema/scenario.ts';
import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import { evaluate, simulate } from '#engine/api.ts';
import { makeLoadout } from '#engine/build/loadout.ts';
import { setupOf } from '#engine/metrics/fightSetup.ts';
import { EXPECTED_ROLLER } from '#engine/resolve/roller.ts';
import { fightUntil } from '#engine/timeline/fight.ts';

import { loadRealLibrary } from './loadRealLibrary.ts';

const library = loadRealLibrary();

type HeavyAt = Scenario['build']['heavyAt'];

/** A melee weapon's fight at the neutral dummy, from this combo count, with this heavy rule. */
const parsed = (
  combo: number,
  heavyAt: HeavyAt,
  { incarnonForm = true, duration = 200, all = 'off', weaponId = 'innodem' } = {},
) => {
  const conditionals = { all, overrides: [] };
  const rule = heavyAt === undefined ? {} : { heavyAt };
  const build = {
    ...scenario.build,
    ...{ weaponId, modules: [], incarnonForm, combo, ...rule, conditionals },
  };
  const enemy = { id: 'neutral-dummy', level: 1, steelPath: false, modifiers: [] };
  const aim = { head: 0, body: 1 };
  return scenarioSchema.parse({ ...scenario, build, enemy, aim, duration });
};

/** Innodem's rotation, from this combo count, its heavy attack at this multiplier. */
const fight = (combo: number, heavyAt: HeavyAt, options: Parameters<typeof parsed>[2] = {}) =>
  simulate(parsed(combo, heavyAt, options), library);

/** The same fight's hits, each with its attack, and its swaps (ABA-377). */
const fought = (combo: number, heavyAt: HeavyAt, options: Parameters<typeof parsed>[2] = {}) => {
  const asked = parsed(combo, heavyAt, options);
  const loadout = makeLoadout(asked, library);
  const setup = setupOf(asked, { loadout, attackId: 'normal', roller: EXPECTED_ROLLER });
  const { hits, swaps } = fightUntil(setup, asked.duration);
  const heavies = hits.filter(({ built }) => built.attack.flags?.includes('heavy') === true);
  return { heavies, swaps };
};

/** The median time between hits, a swing's time where most hits are swings. */
const medianGap = ({ trace }: ReturnType<typeof fight>) => {
  const gaps = trace
    .slice(1)
    .map((hit, index) => hit.t - (trace[index]?.t ?? 0))
    .filter((gap) => gap > 0)
    .sort((a, b) => a - b);
  return gaps[Math.floor(gaps.length / 2)] ?? 0;
};

describe('an Incarnon melee weapon in a fight (BIBLE §14, ABA-147)', () => {
  /**
   * From 100 hits (6x), the first attack is the heavy one, which lands after its 0.4 s wind-up and
   * turns the form on for 90 s. The next heavy at 5x comes in the form and doesn't renew it; the one
   * after turns it on again.
   */
  it('turns its form on with a heavy attack at 5x or more, for 90 s, not renewed', () => {
    const { swaps = [] } = fight(100, 5);
    expect(swaps.slice(0, 2)).toEqual([
      { at: 0.4, until: 0.4, toForm: true },
      { at: 90.4, until: 90.4, toForm: false },
    ]);
    expect(swaps[2]?.toForm).toBe(true);
    expect(swaps[2]?.at).toBeGreaterThan(90.4);
  });

  it('traces the hits in the form, and the heavy attack’s two hits that turn it on before it', () => {
    const { trace } = fight(100, 5);
    const first = trace.findIndex(({ incarnon }) => incarnon?.isForm === true);
    expect(trace.slice(0, first).map(({ t, incarnon }) => [t, incarnon])).toEqual([
      [0.4, { charge: 0, isForm: false }],
      [0.4, { charge: 0, isForm: false }],
    ]);
    expect(trace[first]?.incarnon).toEqual({ charge: 0, isForm: true, until: 90.4 });
  });

  it('never turns it on with a heavy attack below 5x', () => {
    expect(fight(79, 4).swaps).toBeUndefined();
    expect(fight(40, 3).swaps).toBeUndefined();
  });

  it('turns it on with no switch: a melee weapon’s fight reads no incarnonForm (ABA-377)', () => {
    expect(fight(100, 5, { incarnonForm: false }).swaps).toEqual(fight(100, 5).swaps);
  });

  it('swings 40% faster in its form: its attack speed bonus', () => {
    const inForm = medianGap(fight(100, 5, { duration: 60 }));
    const out = medianGap(fight(79, 4, { duration: 60 }));
    expect(out).toBeCloseTo(1 / 0.75, 9);
    expect(inForm).toBeCloseTo(out / 1.4, 9);
  });

  it('starts out of its form, its bonuses off, even with every conditional on', () => {
    const before = fight(79, 4, { duration: 60, all: 'on' });
    expect(medianGap(before)).toBeCloseTo(1 / 0.75, 9);
  });
});

describe('a heavy attack only for the melee form: heavyAt "form" (BIBLE §14, ABA-377)', () => {
  /** From 60 hits (4x), it swings to 80, then the heavy attack at 5x turns the form on. */
  it('swings until the form’s multiplier, then one heavy attack turns the form on', () => {
    const { heavies, swaps } = fought(60, 'form');
    const [first] = heavies;
    expect(first?.hit.trace.combo).toBe(5);
    expect(swaps[0]).toEqual({ at: first?.at, until: first?.at, toForm: true });
  });

  /**
   * From 100 hits (6x), the first attack is the heavy one: the form is on from 0.4 s to 90.4 s with
   * no heavy attack in it, and the first one after turns it on again.
   */
  it('does none while the form is on, and one more once it has run out', () => {
    const { heavies, swaps } = fought(100, 'form');
    expect(swaps.slice(0, 2)).toEqual([
      { at: 0.4, until: 0.4, toForm: true },
      { at: 90.4, until: 90.4, toForm: false },
    ]);
    expect(heavies.filter(({ at }) => at > 0.4 && at < 90.4)).toEqual([]);
    const next = heavies.find(({ at }) => at > 90.4);
    expect(swaps[2]).toEqual({ at: next?.at, until: next?.at, toForm: true });
  });

  it('keeps heavy attacking in the form at a multiplier instead', () => {
    const { heavies } = fought(100, 5);
    expect(heavies.some(({ at }) => at > 0.4 && at < 90.4)).toBe(true);
  });

  it('gives no closed-form rotation: the swings alone, as with no heavy rule', () => {
    const asked = evaluate(parsed(100, 'form'), library);
    expect(asked.rotation).toBeUndefined();
    expect(asked).toEqual(evaluate(parsed(100, undefined), library));
  });

  it('warns on a weapon with no melee form, and does no heavy attack', () => {
    const options = { weaponId: 'nikana' };
    expect(fought(100, 'form', options).heavies).toEqual([]);
    expect(fight(100, 'form', options).warnings).toContainEqual({
      code: 'noMeleeForm',
      weaponId: 'nikana',
    });
  });
});

describe('a melee form where the fight lands no heavy attack (ABA-377)', () => {
  it('stands as the scenario sets its conditional, never swapping', () => {
    const on = fight(0, undefined, { duration: 60, all: 'on' });
    const off = fight(0, undefined, { duration: 60 });
    expect(on.swaps).toBeUndefined();
    expect(medianGap(off)).toBeCloseTo(1 / 0.75, 9);
    expect(medianGap(on)).toBeCloseTo(1 / 0.75 / 1.4, 9);
  });
});
