import { describe, expect, it } from 'vitest';

import { must } from '#data/assert.ts';
import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import { evaluate, simulate } from '#engine/api.ts';

import { loadRealLibrary } from './loadRealLibrary.ts';

const library = loadRealLibrary();

/**
 * Laetum at a level 1 Lancer's head, with the evolutions taken, every conditional on or off, and
 * what else the build changes.
 */
const laetum = (evolutions: readonly string[] = [], all: 'on' | 'off' = 'off', change = {}) => {
  const conditionals = { all, overrides: [] };
  const build = {
    ...scenario.build,
    weaponId: 'laetum',
    modules: [],
    evolutions,
    conditionals,
    ...change,
  };
  const enemy = { id: 'lancer', level: 1, steelPath: false, modifiers: [] };
  const aim = { head: 1, body: 0 };
  return evaluate(scenarioSchema.parse({ ...scenario, build, enemy, aim }), library);
};

const modeOf = (result: ReturnType<typeof laetum>, attackId: string) =>
  must(
    result.byAttack.find((each) => each.attackId === attackId),
    `A firing mode "${attackId}"`,
  );

describe('an Incarnon form (BIBLE §14, ABA-145)', () => {
  it('is a firing mode beside the normal one, whose explosion it sets off', () => {
    const result = laetum();
    expect(result.byAttack.map(({ attackId }) => attackId)).toEqual(['normal', 'incarnon-form']);
    const shots = modeOf(result, 'incarnon-form').shots.map(({ attackId }) => attackId);
    expect(shots).toEqual(['incarnon-form', 'auto-radial-attack']);
  });

  it('warns that its own ammo, its charge, and the swaps to it are left to the fight (ABA-420)', () => {
    const leftOut = (change: object) => laetum([], 'off', change).warnings;
    expect(leftOut({ attackId: 'incarnon-form' })).toContainEqual({
      code: 'leftOut',
      attackId: 'incarnon-form',
      what: 'incarnonCharge',
    });
    expect(leftOut({ incarnonForm: true })).toContainEqual({
      code: 'leftOut',
      attackId: 'normal',
      what: 'incarnonSwaps',
    });
  });

  it('takes the evolutions chosen, and the trace names them: Rapid Wrath’s +20% fire rate', () => {
    const before = modeOf(laetum(), 'incarnon-form').stats.fireRate.value;
    const fireRate = modeOf(laetum(['laetum-rapid-wrath']), 'incarnon-form').stats.fireRate;
    expect(fireRate.value).toBeCloseTo(before * 1.2, 9);
    expect(fireRate.totals.find(({ bucket }) => bucket === 'fireRate')?.stacking).toBeCloseTo(0.2);
  });

  it('keeps a perk off the form’s attacks where it says: Reaper’s Plenty on the normal one alone', () => {
    const result = laetum(['laetum-reapers-plenty'], 'on');
    expect(modeOf(result, 'normal').stats.ammoEfficiency.value).toBeCloseTo(0.4, 9);
    expect(modeOf(result, 'incarnon-form').stats.ammoEfficiency.value).toBe(0);
  });

  it('names its perks in the trace: Caput Mortuum’s +50% on headshots', () => {
    const shot = modeOf(laetum(['laetum-caput-mortuum']), 'normal').shots[0]?.shot;
    const { hit } = must(shot?.hits[0], 'A hit');
    const effects = hit.trace.factors.flatMap((factor) => factor.effects);
    expect(effects.map(({ source }) => source.id)).toContain('laetum-caput-mortuum');
  });

  it('takes one choice a tier, and warns of a second or one the weapon lacks', () => {
    const { warnings } = laetum(['laetum-rapid-wrath', 'laetum-marksmans-hand', 'laetum-nothing']);
    expect(warnings).toContainEqual({
      code: 'exclusiveGroup',
      moduleId: 'laetum-marksmans-hand',
      keptId: 'laetum-rapid-wrath',
    });
    expect(warnings).toContainEqual({ code: 'unknownModule', moduleId: 'laetum-nothing' });
  });
});

/** Laetum in a fight at the neutral dummy, this much at its head, firing its form once its gauge is full. */
const fight = (incarnonForm: boolean, mode: 'expected' | 'montecarlo' = 'expected', head = 1) => {
  const build = { ...scenario.build, weaponId: 'laetum', modules: [], incarnonForm };
  const enemy = { id: 'neutral-dummy', level: 1, steelPath: false, modifiers: [] };
  const aim = { head, body: 1 - head };
  const parsed = scenarioSchema.parse({
    ...scenario,
    build,
    enemy,
    aim,
    duration: 45,
    mode,
    runs: 2,
  });
  return simulate(parsed, library);
};

describe('an Incarnon gun in a fight (BIBLE §14, ABA-146)', () => {
  /**
   * 12 headshots fill the gauge: the 12th shot at 4.4 s empties the magazine too, and the swap takes
   * the 2 s reload from 4.8 s. The form fires its 216 rounds at 6.67 a second from 6.8 s, and swaps
   * back after its last, which takes 2 s too (ABA-401).
   */
  it('swaps to its form once 12 weak point hits fill the gauge, and back once its rounds are spent', () => {
    const { swaps = [], timeline } = fight(true);
    expect(swaps.map(({ toForm }) => toForm)).toEqual([true, false]);
    expect(swaps[0]?.at).toBeCloseTo(4.8, 9);
    expect(swaps[1]?.at).toBeCloseTo(6.8 + 216 / 6.67, 6);
    const recorded = timeline.events.filter((event) => event.kind === 'swap');
    expect(recorded.map(({ until }) => until)).toEqual(swaps.map(({ at }) => at + 2));
    expect(recorded[0]?.until).toBeCloseTo(6.8, 9);
  });

  it('traces the gauge each shot fired at, 18 a headshot before it, and the form’s hits', () => {
    const { trace } = fight(true);
    const before = trace.filter(({ t }) => t < 4.8);
    expect(before.length).toBeGreaterThan(0);
    for (const { t, incarnon } of before) {
      expect(incarnon).toEqual({ charge: 18 * Math.round(t / 0.4), isForm: false });
    }
    const form = trace.filter(({ t }) => t >= 6.8 && t < 39);
    expect(form.length).toBeGreaterThan(0);
    expect(form.every(({ incarnon }) => incarnon?.isForm === true)).toBe(true);
  });

  it('fills the gauge with drawn pellets in Monte Carlo too', () => {
    expect(fight(true, 'montecarlo').swaps?.[0]?.at).toBeCloseTo(4.8, 9);
  });

  it('never swaps unless the scenario says to', () => {
    expect(fight(false).swaps).toBeUndefined();
  });

  it('fills the gauge from weak points alone: half of the shots on the head take twice as long', () => {
    expect(fight(true, 'expected', 0).swaps).toBeUndefined();
    expect(fight(true, 'expected', 0.5).swaps?.[0]?.at).toBeCloseTo(23 * 0.4 + 2 + 0.4, 9);
  });

  it('has the form’s gauge as its magazine, which mods don’t change', () => {
    const { stats, rates } = modeOf(laetum(), 'incarnon-form');
    expect(stats.magazine?.value).toBe(216);
    expect(rates.shotsPerMagazine).toBe(216);
  });
});
