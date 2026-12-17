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
    const overrides = [{ sourceId: 'laetum-reapers-plenty', trigger: 'onHeadshot', state: 'on' }];
    const result = laetum(['laetum-reapers-plenty'], 'off', {
      conditionals: { all: 'off', overrides },
    });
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

type Fight = { mode?: 'expected' | 'montecarlo'; head?: number; run?: number };

/**
 * Laetum in a fight at the neutral dummy, this much at its head, firing its form once its gauge is
 * full; one run named, with every hit traced.
 */
const fight = (incarnonForm: boolean, { mode = 'expected', head = 1, run }: Fight = {}) => {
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
    ...(run === undefined ? {} : { run }),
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

  it('traces the gauge after each shot out of its full 216: 18 a headshot, to full at the swap', () => {
    const before = fight(true).trace.filter(({ t }) => t < 4.8);
    expect(before.length).toBeGreaterThan(0);
    for (const { t, incarnon } of before) {
      const charge = 18 * (Math.round(t / 0.4) + 1);
      expect(incarnon).toEqual({ charge, isForm: false, full: 216 });
    }
    expect(before.at(-1)?.incarnon?.charge).toBe(216);
  });

  it('traces the form’s rounds left after each shot, falling a round a shot to none (ABA-478)', () => {
    const { trace } = fight(true, { mode: 'montecarlo', run: 0 });
    const form = trace.filter(({ incarnon }) => incarnon?.isForm === true);
    expect(form.every(({ t }) => t >= 6.8 && t < 6.8 + 216 / 6.67 + 1e-9)).toBe(true);
    const left = [...new Set(form.map(({ incarnon }) => incarnon?.charge))];
    expect(left).toHaveLength(216);
    left.forEach((rounds, shot) => {
      expect(rounds).toBeCloseTo(215 - shot, 9);
    });
    expect(form.at(-1)?.incarnon).toEqual({ charge: 0, isForm: true, full: 216 });
  });

  it('fills the gauge with drawn pellets in Monte Carlo too', () => {
    expect(fight(true, { mode: 'montecarlo' }).swaps?.[0]?.at).toBeCloseTo(4.8, 9);
  });

  it('never swaps unless the scenario says to', () => {
    expect(fight(false).swaps).toBeUndefined();
  });

  it('fills the gauge from weak points alone: half of the shots on the head take twice as long', () => {
    expect(fight(true, { head: 0 }).swaps).toBeUndefined();
    expect(fight(true, { head: 0.5 }).swaps?.[0]?.at).toBeCloseTo(23 * 0.4 + 2 + 0.4, 9);
  });

  it('has the form’s gauge as its magazine, which mods don’t change', () => {
    const { stats, rates } = modeOf(laetum(), 'incarnon-form');
    expect(stats.magazine?.value).toBe(216);
    expect(rates.shotsPerMagazine).toBe(216);
  });
});

/** A factor Synth Charge is among the sources of. */
const isCharged = ({ effects }: { readonly effects: readonly { source: { id: string } }[] }) =>
  effects.some(({ source }) => source.id === 'synth-charge');

describe('Synth Charge on an Incarnon weapon (its page, ABA-513)', () => {
  it('raises the last shot of the normal mode’s magazine, and none of the form’s', () => {
    const build = {
      ...scenario.build,
      weaponId: 'laetum',
      modules: [{ moduleId: 'synth-charge' }],
      incarnonForm: true,
    };
    const enemy = { id: 'heavy-gunner', level: 100, steelPath: false, modifiers: [] };
    const aim = { head: 1, body: 0 };
    const fight = { ...scenario, build, enemy, aim, duration: 20 };
    const { trace } = simulate(scenarioSchema.parse(fight), library);
    const charged = trace.filter(({ factors }) => factors.some(isCharged));
    // Its 12 rounds empty at 4.4 s; the form it swaps to fires its 12th shot at 8.45 s, for none.
    expect(trace.some(({ t }) => t.toFixed(2) === '8.45')).toBe(true);
    expect(charged.map(({ t }) => t.toFixed(2))).toEqual(['4.40']);
  });
});
