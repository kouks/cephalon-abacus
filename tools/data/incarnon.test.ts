import { describe, expect, it } from 'vitest';

import { must } from '#data/assert.ts';
import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import { evaluate } from '#engine/api.ts';

import { loadRealLibrary } from './loadRealLibrary.ts';

const library = loadRealLibrary();

/** Laetum at a level 1 Lancer's head, with the evolutions taken and every conditional on or off. */
const laetum = (evolutions: readonly string[] = [], all: 'on' | 'off' = 'off') => {
  const conditionals = { all, overrides: [] };
  const build = { ...scenario.build, weaponId: 'laetum', modules: [], evolutions, conditionals };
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
    expect(shots).toEqual(['incarnon-form', 'incarnon-radial']);
  });

  it('warns that its own ammo, its charge, is left to the fight', () => {
    expect(laetum().warnings).toContainEqual({
      code: 'leftOut',
      attackId: 'incarnon-form',
      what: 'incarnonCharge',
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
