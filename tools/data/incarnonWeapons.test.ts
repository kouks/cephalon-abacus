import { describe, expect, it } from 'vitest';

import { must } from '#data/assert.ts';
import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import { evaluate, simulate } from '#engine/api.ts';

import { loadRealLibrary } from './loadRealLibrary.ts';

const library = loadRealLibrary();
const incarnons = [...library.weapons.values()].filter(({ incarnon }) => incarnon !== undefined);
const firing = incarnons.filter(({ incarnon }) => (incarnon?.attacks.length ?? 0) > 0);
/** What the native forms with no attacks of their own either multiply attack speed by (ABA-483, ABA-485). */
const NATIVE: Readonly<Record<string, number>> = { praedos: 1.4, thalys: 1.4, ruvox: 0.65 };
const genesis = incarnons.filter(
  ({ id, incarnon }) => incarnon?.attacks.length === 0 && !(id in NATIVE),
);

const enemy = { id: 'neutral-dummy', level: 1, steelPath: false, modifiers: [] };

/** A weapon at the neutral dummy, this much at its head, with these evolutions. */
const scenarioOf = (
  weaponId: string,
  { head = 1, evolutions = [] as string[], all = 'off' } = {},
) =>
  scenarioSchema.parse({
    ...scenario,
    build: {
      ...scenario.build,
      ...{ weaponId, modules: [], evolutions, incarnonForm: true },
      conditionals: { all, overrides: [] },
    },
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

  it.each(firing.map(({ id }) => id))('%s evaluates in both forms', (weaponId) => {
    const weapon = must(library.weapons.get(weaponId), weaponId);
    const form = must(weapon.incarnon?.attacks[0], 'A form attack').id;
    const { byAttack } = evaluate(scenarioOf(weaponId), library);
    const perShot = (id: string) => byAttack.find(({ attackId }) => attackId === id)?.perShot ?? 0;
    expect(perShot(must(weapon.attacks[0], 'An attack').id)).toBeGreaterThan(0);
    expect(perShot(form)).toBeGreaterThan(0);
  });
});

/** The firing mode's attack, as `evaluate` gives it. */
const normalOf = (weaponId: string, all: string) =>
  must(
    evaluate(scenarioOf(weaponId, { all }), library).byAttack.find(
      ({ attackId }) => attackId === 'normal',
    ),
    'A normal attack',
  );

describe('a native melee Incarnon’s form (BIBLE §14, ABA-483)', () => {
  it.each(Object.entries(NATIVE))('%s’s swings at %dx its attack speed', (weaponId, times) => {
    const rate = (all: string) => normalOf(weaponId, all).stats.fireRate.value;
    expect(rate('on') / rate('off')).toBeCloseTo(times, 9);
  });
});

describe('a melee Genesis form (BIBLE §14, ABA-481)', () => {
  it('is on 24 weapons, each with its evolutions', () => {
    expect(genesis).toHaveLength(24);
    expect(genesis.filter(({ incarnon }) => incarnon?.evolutions.length !== 3)).toEqual([]);
  });

  /** Its +100% melee damage, which adds to Pressure Point's (the Genesis pages). */
  it.each(genesis.map(({ id }) => id))('%s swings twice as hard in its form', (weaponId) => {
    // The swing's base damage: the Destreza's form adds Puncture too, and Hate's a blade (ABA-482).
    const normal = (all: string) =>
      normalOf(weaponId, all).shots[0]?.shot.hits[0]?.hit.trace.factors.find(
        ({ name }) => name === 'base',
      )?.value ?? 0;
    expect(normal('off')).toBeGreaterThan(0);
    expect(normal('on') / normal('off')).toBeCloseTo(2, 9);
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
