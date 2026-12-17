import { describe, expect, it } from 'vitest';

import { must } from '#data/assert.ts';
import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import { evaluate, simulate } from '#engine/api.ts';

import { loadRealLibrary } from './loadRealLibrary.ts';

const library = loadRealLibrary();

const ATTRITION = 'felarx-devastating-attrition';

const sumOf = (values: Iterable<number>) => [...values].reduce((sum, value) => sum + value, 0);

/** Felarx's normal shot at a level 100 Lancer's body, with these evolutions. */
const scenarioOf = (evolutions: string[], change: object = {}) =>
  scenarioSchema.parse({
    ...scenario,
    build: { ...scenario.build, weaponId: 'felarx', modules: [], evolutions },
    enemy: { id: 'lancer', level: 100, steelPath: false, modifiers: [] },
    aim: { head: 0, body: 1 },
    ...change,
  });

const firstHit = (evolutions: string[]) => {
  const result = evaluate(scenarioOf(evolutions), library);
  const attack = must(result.byAttack[0], 'A firing mode');
  return { attack, hit: must(attack.shots[0]?.shot.hits[0], 'A hit').hit };
};

describe('Devastating Attrition (BIBLE §14, ABA-152)', () => {
  it('gives half of the white hits ×21, before the least of 1, and no crit', () => {
    const { hit } = firstHit([ATTRITION]);
    const [plain, boosted, ...crits] = hit.tiers;
    expect(plain?.boost).toBeUndefined();
    expect(boosted?.boost).toBe(21);
    expect(boosted?.chance).toBeCloseTo(must(plain, 'A white hit').chance, 12);
    expect(must(boosted, 'A boosted hit').total).toBeCloseTo(21 * must(plain, '').total, 6);
    expect(crits.every(({ boost }) => boost === undefined)).toBe(true);
  });

  it('is a factor of its own, so the factors still multiply to the hit', () => {
    const { hit } = firstHit([ATTRITION]);
    const attrition = must(
      hit.trace.factors.find(({ name }) => name === 'attrition'),
      'An attrition factor',
    );
    const white = must(hit.tiers[0], 'A white hit').chance * 2;
    expect(attrition.value).toBeCloseTo(hit.crit.expected / hit.crit.critOnly, 12);
    expect(hit.crit.expected - hit.crit.critOnly).toBeCloseTo((white / 2) * 20, 12);
    expect(firstHit([]).hit.trace.factors.some(({ name }) => name === 'attrition')).toBe(false);
  });

  it('raises the damage a shot deals by the white share of ×20 more', () => {
    const without = firstHit([]).attack.perShot;
    const { attack, hit } = firstHit([ATTRITION]);
    expect(attack.perShot / without).toBeCloseTo(hit.crit.expected / hit.crit.critOnly, 6);
  });

  it('seeds a boosted hit’s DoTs at ×21', () => {
    const { hit } = firstHit([ATTRITION]);
    const seeds = (boost: number | undefined) =>
      hit.trace.dots.filter((dot) => dot.tier === 0 && dot.boost === boost).map(({ seed }) => seed);
    const [plain] = seeds(undefined);
    expect(seeds(21)[0]).toBeCloseTo(21 * must(plain, 'A white DoT'), 6);
  });

  it('is drawn in Monte Carlo: some white hits show ×21 and some don’t', () => {
    const { hit } = firstHit([ATTRITION]);
    const white = must(hit.tiers[0], 'A white hit').total;
    const fight = simulate(
      scenarioOf([ATTRITION], { mode: 'montecarlo', runs: 1, duration: 5 }),
      library,
    );
    const totals = fight.trace.map(({ perType }) => sumOf(perType.values()));
    const near = (value: number) => totals.some((total) => Math.abs(total / value - 1) < 1e-6);
    expect(near(white)).toBe(true);
    expect(near(21 * white)).toBe(true);
  });
});

describe('Overwhelming Attrition (BIBLE §14, ABA-153)', () => {
  const OVERWHELMING = 'laetum-overwhelming-attrition';
  const laetum = (state: 'on' | 'off', change: object = {}) =>
    scenarioOf([OVERWHELMING], {
      build: {
        ...scenario.build,
        weaponId: 'laetum',
        modules: [],
        evolutions: [OVERWHELMING],
        // An evolution's switch starts off whatever `all` says, so it is set by hand (ABA-484).
        conditionals: {
          all: 'off',
          overrides: [{ sourceId: OVERWHELMING, trigger: 'onPlainHit', state }],
        },
      },
      ...change,
    });

  it('is +400% base damage a stack, at most 3, in evaluate', () => {
    const perShot = (state: 'on' | 'off') =>
      must(evaluate(laetum(state), library).byAttack[0], 'A firing mode').perShot;
    expect(perShot('on') / perShot('off')).toBeCloseTo(13, 6);
  });

  it('earns its stacks in a fight from hits that neither crit nor proc', () => {
    const { trace } = simulate(laetum('off', { duration: 10 }), library);
    const stacks = trace.map(({ switches = [] }) => switches[0]?.stacks ?? 0);
    expect(stacks[0]).toBe(0);
    expect(stacks[1]).toBeCloseTo((1 - 0.22) * (1 - 0.22), 6);
    expect(Math.max(...stacks)).toBeCloseTo(3, 6);
  });
});
