import { describe, expect, it } from 'vitest';

import { must } from '#data/assert.ts';
import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import { evaluate, simulate } from '#engine/api.ts';

import { loadRealLibrary } from './loadRealLibrary.ts';

const library = loadRealLibrary();

/** A seed weapon's firing mode, unmodded, on a Battalyst's body. */
const facing = (weaponId: string, enemy: object, attackId?: string) =>
  scenarioSchema.parse({
    ...scenario,
    build: { ...scenario.build, weaponId, modules: [], ...(attackId && { attackId }) },
    enemy: { id: 'battalyst', level: 30, steelPath: false, modifiers: [], ...enemy },
    aim: { head: 0, body: 1 },
    duration: 60,
  });

const factorsOf = (factors: readonly { name: string; type?: string; value: number }[]) =>
  factors
    .filter(({ name }) => name === 'adaptation' || name === 'hitCap')
    .map(({ name, type, value }) => `${name}${type ? ` ${type}` : ''} ${value.toFixed(4)}`);

describe('a Sentient’s damage adaptation (the wiki’s Sentient page, ABA-142)', () => {
  it('resists the types it adapted to, in order: 90% then 80%, × 60% each', () => {
    const result = evaluate(facing('braton', { adapted: ['slash', 'impact'] }), library);
    const { hit } = must(result.byAttack[0]?.shots[0]?.shot.hits[0], 'A hit');
    expect(factorsOf(hit.trace.factors)).toEqual([
      'adaptation impact 0.1200',
      'adaptation puncture 1.0000',
      'adaptation slash 0.0600',
      'hitCap 1.0000',
    ]);
  });

  it('lets no hit deal more than 25% of its health while it has over 75% left', () => {
    const result = evaluate(facing('gram-prime', { level: 1 }, 'heavy'), library);
    const { hit } = must(result.byAttack[0]?.shots[0]?.shot.hits[0], 'A hit');
    const most = must(library.enemies.get('battalyst'), 'A Battalyst').baseHealth * 0.25;
    expect(Math.max(...hit.tiers.map(({ total }) => total))).toBeCloseTo(most, 9);
    expect(factorsOf(hit.trace.factors).at(-1)).toMatch(/^hitCap 0\.\d+$/);
  });

  it('adapts in a fight to the type it took most, once it has lost 25%', () => {
    const { trace } = simulate(facing('braton', {}), library);
    const first = must(trace[0], 'A first hit');
    const last = must(trace.at(-1), 'A last hit');
    expect(factorsOf(first.factors)).toEqual([
      'adaptation impact 1.0000',
      'adaptation puncture 1.0000',
      'adaptation slash 1.0000',
      'hitCap 1.0000',
    ]);
    expect(factorsOf(last.factors)).toMatchInlineSnapshot(`
      [
        "adaptation impact 0.0600",
        "adaptation puncture 1.0000",
        "adaptation slash 1.0000",
        "hitCap 1.0000",
      ]
    `);
  });
});
