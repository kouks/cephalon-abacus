import { describe, expect, it } from 'vitest';

import { must } from '#data/assert.ts';
import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import { evaluate, simulate } from '#engine/api.ts';

import { loadRealLibrary } from './loadRealLibrary.ts';

const library = loadRealLibrary();
const incarnons = [...library.weapons.values()].filter(({ incarnon }) => incarnon !== undefined);

const enemy = { id: 'neutral-dummy', level: 1, steelPath: false, modifiers: [] };

/** A weapon at the neutral dummy, this much at its head, with these evolutions. */
const scenarioOf = (weaponId: string, { head = 1, evolutions = [] as string[] } = {}) =>
  scenarioSchema.parse({
    ...scenario,
    build: { ...scenario.build, weaponId, modules: [], evolutions, incarnonForm: true },
    enemy,
    aim: { head, body: 1 - head },
    duration: 30,
  });

describe('the Incarnon weapons (BIBLE §14, ABA-148)', () => {
  it('are five or more, one of them melee, with all three ways to charge', () => {
    expect(incarnons.length).toBeGreaterThanOrEqual(5);
    expect(incarnons.some(({ slot }) => slot === 'melee')).toBe(true);
    const sources = new Set(incarnons.map(({ incarnon }) => incarnon?.charge.source));
    expect(sources).toEqual(new Set(['weakPointHit', 'directHit', 'heavyAtCombo']));
  });

  it.each(incarnons.map(({ id }) => id))('%s evaluates in both forms', (weaponId) => {
    const weapon = must(library.weapons.get(weaponId), weaponId);
    const form = must(weapon.incarnon?.attacks[0], 'A form attack').id;
    const { byAttack } = evaluate(scenarioOf(weaponId), library);
    const perShot = (id: string) => byAttack.find(({ attackId }) => attackId === id)?.perShot ?? 0;
    expect(perShot(must(weapon.attacks[0], 'An attack').id)).toBeGreaterThan(0);
    expect(perShot(form)).toBeGreaterThan(0);
  });
});

describe('charging an Incarnon form (BIBLE §14, ABA-148)', () => {
  /** Laetum's 8th headshot at 2.8 s fills its gauge with +50% a headshot, and the next shot swaps. */
  it('fills Laetum’s gauge in 8 headshots with Incarnon Efficiency, not 12', () => {
    const swapAt = (evolutions: string[]) =>
      simulate(scenarioOf('laetum', { evolutions }), library).swaps?.[0]?.at;
    expect(swapAt([])).toBeCloseTo(4.8, 9);
    expect(swapAt(['laetum-incarnon-efficiency'])).toBeCloseTo(3.2, 9);
  });

  it('fills Torid’s from body hits too, which Phenmor’s doesn’t', () => {
    expect(simulate(scenarioOf('torid', { head: 0 }), library).swaps).toBeDefined();
    expect(simulate(scenarioOf('phenmor', { head: 0 }), library).swaps).toBeUndefined();
  });
});
