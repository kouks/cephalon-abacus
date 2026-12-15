import { describe, expect, it } from 'vitest';

import { must } from '#data/assert.ts';
import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import { evaluate } from '#engine/api.ts';

import { loadRealLibrary } from './loadRealLibrary.ts';

const library = loadRealLibrary();

type Aiming = boolean | number;

/** Vectis Prime's shot at the head or the body of a Runner, from the hip or aiming. */
const shotAt = (part: 'head' | 'body', aiming: Aiming = false, modules: readonly string[] = []) => {
  const build = {
    ...scenario.build,
    weaponId: 'vectis-prime',
    modules: modules.map((moduleId) => ({ moduleId })),
    conditionals: { all: 'off', overrides: [] },
    aiming,
  };
  const enemy = { id: 'runner', level: 1, steelPath: false, modifiers: [] };
  const aim = part === 'head' ? { head: 1, body: 0 } : { head: 0, body: 1 };
  const result = evaluate(scenarioSchema.parse({ ...scenario, build, enemy, aim }), library);
  const { hit } = must(result.byAttack[0]?.shots[0]?.shot.hits[0], 'A hit');
  const bodyPart = must(
    hit.trace.factors.find(({ name }) => name === 'bodyPart'),
    'bodyPart',
  );
  const switches = (hit.trace.switches ?? []).map(({ trigger, stacks }) => `${trigger} ${stacks}`);
  return { total: hit.total, bodyPart, switches, warnings: result.warnings };
};

describe('Vectis Prime’s zoom levels (BIBLE §11, ABA-55)', () => {
  const hip = shotAt('head');

  it.each([
    { aiming: true, more: 1.4 },
    { aiming: 3.5, more: 1.4 },
    { aiming: 6, more: 1.6 },
  ])(
    'multiply its headshots by $more aiming at $aiming, the weapon named as the source',
    ({ aiming, more }) => {
      const zoomed = shotAt('head', aiming);
      expect(zoomed.bodyPart.value / hip.bodyPart.value).toBeCloseTo(more, 12);
      expect(zoomed.bodyPart.effects.map(({ source }) => source.name)).toEqual(['Vectis Prime']);
    },
  );

  it('leave its body shots alone', () => {
    expect(shotAt('body', 6).total).toBe(shotAt('body').total);
  });

  it('no longer leave zoom out, and warn of a level it lacks, as from the hip', () => {
    expect(hip.warnings).not.toContainEqual(expect.objectContaining({ what: 'zoom' }));
    const lacking = shotAt('head', 5);
    expect(lacking.warnings).toContainEqual({ code: 'unknownZoom', zoom: 5 });
    expect(lacking.total).toBe(hip.total);
  });

  it('switch Galvanized Scope’s whileAiming on while aiming, though all are off', () => {
    const scope = ['galvanized-scope'];
    const aimed = (aiming: Aiming) =>
      shotAt('head', aiming, scope).switches.filter((each) => each.startsWith('whileAiming'));
    expect(aimed(false)).toEqual(['whileAiming 0']);
    expect(aimed(true)).toEqual(['whileAiming 1']);
    expect(aimed(6)).toEqual(['whileAiming 1']);
  });
});
type With = { readonly modules?: readonly string[]; readonly attackId?: string };

/** A weapon's firing mode, its first unless named, on a Runner's body as the build aims it. */
const aimedWith = (weaponId: string, aiming: Aiming, { modules = [], attackId }: With = {}) => {
  const build = {
    ...scenario.build,
    weaponId,
    modules: modules.map((moduleId) => ({ moduleId })),
    aiming,
  };
  const enemy = { id: 'runner', level: 1, steelPath: false, modifiers: [] };
  const parsed = scenarioSchema.parse({ ...scenario, build, enemy, aim: { head: 0, body: 1 } });
  const { byAttack } = evaluate(parsed, library);
  const named = byAttack.find((each) => each.attackId === attackId);
  return must(named ?? byAttack[0], 'An attack');
};

const firstHit = (aimed: ReturnType<typeof aimedWith>) =>
  must(aimed.shots[0]?.shot.hits[0], 'A hit').hit;

describe('the snipers’ zoom bonuses (ABA-439)', () => {
  it.each([
    { aiming: 2.5, bonus: 0.35 },
    { aiming: 5, bonus: 0.5 },
  ])(
    'rubico prime crit damage at $aiming is +$bonus, added to Vital Sense',
    ({ aiming, bonus }) => {
      const multiplier = (at: Aiming) =>
        aimedWith('rubico-prime', at, { modules: ['vital-sense'] }).stats.critMultiplier.value;
      expect(multiplier(aiming) / multiplier(false)).toBeCloseTo((2.2 + bonus) / 2.2, 9);
    },
  );

  it('lanka crit chance with point strike at 8x is 112.5%, added after mods', () => {
    const chance = (aiming: Aiming) => {
      const aimed = aimedWith('lanka', aiming, {
        modules: ['point-strike'],
        attackId: 'charged-shot',
      });
      return firstHit(aimed).crit.chance.value;
    };
    expect(chance(false)).toBeCloseTo(0.25 * 2.5, 12);
    expect(chance(8)).toBeCloseTo(0.25 * 2.5 + 0.5, 12);
  });

  it('give the komorex at 3.5x twice its Impact, Puncture and Slash, a quarter of its fire rate, and its explosion', () => {
    const [hip, low, high] = [false, 2, 3.5].map((aiming) => aimedWith('komorex', aiming));
    const [from, at] = [must(hip, 'From the hip'), must(high, 'At 3.5x')];
    const shares = (aimed: typeof at) =>
      firstHit(aimed)
        .trace.factors.filter(({ name }) => name === 'share')
        .map(({ value }) => value * 32);
    // 9.7, 40.74 and 46.56 of 97 in 32nds: 3, 13 and 15, then twice as much, 6, 27 and 31.
    expect([shares(from), shares(at)]).toEqual([
      [3, 13, 15],
      [6, 27, 31],
    ]);
    expect(at.stats.fireRate.value / from.stats.fireRate.value).toBeCloseTo(0.25, 12);
    expect([hip, low, high].map((each) => each?.shots.length)).toEqual([1, 1, 2]);
  });
});
