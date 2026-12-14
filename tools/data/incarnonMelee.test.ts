import { describe, expect, it } from 'vitest';

import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import { simulate } from '#engine/api.ts';

import { loadRealLibrary } from './loadRealLibrary.ts';

const library = loadRealLibrary();

/** Innodem's rotation at the neutral dummy, from this combo count, its heavy attack at this multiplier. */
const fight = (
  combo: number,
  heavyAt: number,
  { incarnonForm = true, duration = 200, all = 'off' } = {},
) => {
  const conditionals = { all, overrides: [] };
  const build = {
    ...scenario.build,
    ...{ weaponId: 'innodem', modules: [], incarnonForm, combo, heavyAt, conditionals },
  };
  const enemy = { id: 'neutral-dummy', level: 1, steelPath: false, modifiers: [] };
  const aim = { head: 0, body: 1 };
  return simulate(scenarioSchema.parse({ ...scenario, build, enemy, aim, duration }), library);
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

  it('never turns it on with a heavy attack below 5x, or unless the scenario says to', () => {
    expect(fight(79, 4).swaps).toBeUndefined();
    expect(fight(100, 5, { incarnonForm: false }).swaps).toBeUndefined();
  });

  it('swings 40% faster in its form: its attack speed bonus', () => {
    const inForm = medianGap(fight(100, 5, { duration: 60 }));
    const out = medianGap(fight(100, 5, { incarnonForm: false, duration: 60 }));
    expect(out).toBeCloseTo(1 / 0.75, 9);
    expect(inForm).toBeCloseTo(out / 1.4, 9);
  });

  it('starts out of its form, its bonuses off, even with every conditional on', () => {
    const before = fight(79, 4, { duration: 60, all: 'on' });
    expect(medianGap(before)).toBeCloseTo(1 / 0.75, 9);
  });
});
