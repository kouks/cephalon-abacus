import { describe, expect, it } from 'vitest';

import { must } from '#data/assert.ts';
import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import { evaluate } from '#engine/api.ts';

import { loadRealLibrary } from './loadRealLibrary.ts';

const library = loadRealLibrary();

const THRAX = ['thrax-centurion', 'thrax-legatus'] as const;
const ACOLYTES = ['angst', 'malice', 'mania', 'misery', 'torment', 'violence'] as const;

/** Vectis Prime's shot at an enemy's body at level 100, on the layer named or the first it has. */
const shotAt = (id: string, layer?: 'health') => {
  const build = { ...scenario.build, weaponId: 'vectis-prime', modules: [] };
  const enemy = { id, level: 100, steelPath: false, modifiers: [], ...(layer && { layer }) };
  const aim = { head: 0, body: 1 };
  const result = evaluate(scenarioSchema.parse({ ...scenario, build, enemy, aim }), library);
  const { hit } = must(result.byAttack[0]?.shots[0]?.shot.hits[0], 'A hit');
  const factors = (name: string) =>
    hit.trace.factors.filter((factor) => factor.name === name).map(({ value }) => value);
  return { hit, factors, warnings: result.warnings };
};

describe('the Thrax (ABA-106)', () => {
  it.each(THRAX)('%s meets a hit with its Overguard, neutral to all but Void', (id) => {
    const { hit, factors } = shotAt(id);
    expect(hit.trace.layer).toBe('overguard');
    expect(factors('vulnerability').every((value) => value === 1)).toBe(true);
    expect(hit.total).toBeGreaterThan(0);
  });

  it.each(THRAX)('%s has 200 armor at base on its health', (id) => {
    const { factors } = shotAt(id, 'health');
    expect(factors('armor').every((value) => value < 1)).toBe(true);
  });

  it.each(THRAX)('%s’s spectral form has 40% of its health, and takes only Void', (id) => {
    const physical = must(library.enemies.get(id), id);
    const spectral = must(library.enemies.get(`${id}-spectral`), `${id}-spectral`);
    expect(spectral.baseHealth).toBe(physical.baseHealth * 0.4);
    expect(spectral.baseArmor).toBe(0);
    const { hit, factors } = shotAt(`${id}-spectral`);
    expect(factors('vulnerability')).toEqual([0, 0, 0]);
    expect(hit.total).toBe(0);
    expect(library.factions.get('thrax-spectral')?.damageProfile.void).toBe(10);
  });
});

describe('the Acolytes (ABA-106)', () => {
  it.each(ACOLYTES)('%s meets a hit with its shields, and warns of its attenuation', (id) => {
    const { hit, warnings } = shotAt(id);
    expect(hit.trace.layer).toBe('shield');
    expect(hit.total).toBeGreaterThan(0);
    expect(warnings).toContainEqual({ code: 'enemyLeftOut', enemyId: id, what: 'attenuation' });
  });
});
