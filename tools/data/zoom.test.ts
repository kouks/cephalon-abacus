import { describe, expect, it } from 'vitest';

import { must } from '#data/assert.ts';
import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import { evaluate } from '#engine/api.ts';

import { loadRealLibrary } from './loadRealLibrary.ts';

const library = loadRealLibrary();

/** Vectis Prime's shot at the head or the body of a Runner, from the hip or at a zoom level. */
const shotAt = (part: 'head' | 'body', zoom?: number, modules: readonly string[] = []) => {
  const build = {
    ...scenario.build,
    weaponId: 'vectis-prime',
    modules: modules.map((moduleId) => ({ moduleId })),
    conditionals: { all: 'off', overrides: [] },
    ...(zoom === undefined ? {} : { zoom }),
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
    { zoom: 3.5, more: 1.4 },
    { zoom: 6, more: 1.6 },
  ])(
    'multiply its headshots by $more at $zoom x, the weapon named as the source',
    ({ zoom, more }) => {
      const zoomed = shotAt('head', zoom);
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

  it('aim down sights at a zoom level: Galvanized Scope’s whileAiming is on, though all are off', () => {
    const scope = ['galvanized-scope'];
    const aiming = (zoom?: number) =>
      shotAt('head', zoom, scope).switches.filter((each) => each.startsWith('whileAiming'));
    expect(aiming()).toEqual(['whileAiming 0']);
    expect(aiming(3.5)).toEqual(['whileAiming 1']);
  });
});
