import { describe, expect, it } from 'vitest';

import { must } from '#data/assert.ts';
import type { Weapon } from '#data/schema/weapon.ts';
import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import type { Result } from '#engine/api.ts';
import { evaluate } from '#engine/api.ts';
import { firingModes } from '#engine/metrics/firingModes.ts';

import { realLibrary as library, seedWeapons } from './realAttack.ts';

/** Elements, faction, crit, multishot and fire rate for each kind of weapon. */
const MODS = {
  rifle: ['serration', 'split-chamber', 'point-strike', 'hellfire', 'bane-of-grineer'],
  shotgun: ['point-blank', 'hells-chamber', 'blunderbuss', 'incendiary-coat', 'cleanse-grineer'],
  pistol: ['hornet-strike', 'barrel-diffusion', 'pistol-gambit', 'heated-charge', 'expel-grineer'],
  melee: ['pressure-point', 'organ-shatter', 'blood-rush', 'molten-impact', 'smite-grineer'],
} as const;

const modsOf = ({ slot, class: classes }: Weapon) => {
  if (slot === 'melee') return MODS.melee;
  if (slot === 'secondary') return MODS.pistol;
  return classes.includes('shotgun') ? MODS.shotgun : MODS.rifle;
};

/**
 * A modded weapon, with Corrosive Projection's strip and Toxic Lash's extra hits, at the head and
 * body of a level 60 Lancer in an Entropic Eximus's aura: armor, faction, strips and a reduction.
 */
const evaluateOn = (weapon: Weapon, build: object = {}) => {
  const ids = [...modsOf(weapon), 'corrosive-projection', 'toxic-lash'];
  const modules = ids.map((moduleId) => ({ moduleId }));
  return evaluate(
    scenarioSchema.parse({
      ...scenario,
      build: { ...scenario.build, weaponId: weapon.id, modules, ...build },
      enemy: {
        id: 'lancer-eximus',
        level: 60,
        steelPath: false,
        modifiers: [{ moduleId: 'entropic-eximus' }],
      },
      aim: { head: 0.5, body: 0.5 },
      distance: weapon.slot === 'melee' ? 1 : 12,
    }),
    library,
  );
};

const productOf = ({ burstFactors }: Result) =>
  burstFactors.reduce((product, { value }) => product * value, 1);

const namesIn = (factors: readonly { readonly name: string }[]) => factors.map(({ name }) => name);

/**
 * Whether each hit's names, each where it first comes, are in the chain in the same order, but
 * multishot, which the chain puts next to the base (a merged beam's comes after its ramp).
 */
const keepsOrder = ({ trace, burstFactors }: Result) => {
  const chain = namesIn(burstFactors);
  return trace.every(({ factors }) => {
    const names = [...new Set(namesIn(factors))].filter((name) => name !== 'multishot');
    const at = names.map((name) => chain.indexOf(name));
    return at.every((index, place) => index >= (at[place - 1] ?? 0));
  });
};

const sharesOf = ({ burstFactors }: Result) =>
  burstFactors.reduce((total, { share }) => total + share, 0);

const modes = seedWeapons.flatMap((weapon) =>
  firingModes(weapon).map(
    (attack) => [`${weapon.name}, ${attack.name}`, weapon, attack.id] as const,
  ),
);

describe('burst DPS as a chain of factors (ABA-409)', () => {
  it.each(modes)(
    '%s: their product is burst DPS, their shares add up to 1, and they keep the trace’s order',
    (...[, weapon, attackId]) => {
      const result = evaluateOn(weapon, { attackId });
      expect(result.burstDps).toBeGreaterThan(0);
      expect(productOf(result) / result.burstDps).toBeCloseTo(1, 12);
      expect(sharesOf(result)).toBeCloseTo(1, 12);
      expect(keepsOrder(result)).toBe(true);
    },
  );

  it('names its factors as the trace does, then extra hits and fire rate', () => {
    const result = evaluateOn(must(library.weapons.get('braton'), 'Braton'));
    const traced = new Set(namesIn(result.trace.flatMap(({ factors }) => factors)));
    const names = result.burstFactors.map(({ name }) => name);
    expect(names.filter((name) => !traced.has(name))).toEqual([
      'multishot',
      'extraHits',
      'fireRate',
    ]);
    expect(names.slice(0, 3)).toEqual(['base', 'multishot', 'share']);
  });

  it('is a stance combo’s, where it is the headline: a swing on average, at its swings a second', () => {
    const gram = must(library.weapons.get('gram-prime'), 'Gram Prime');
    const result = evaluateOn(gram, { stance: { id: 'cleaving-whirlwind', combo: 'neutral' } });
    const stance = must(result.stance, 'A combo');
    expect(result.burstDps).toBe(stance.dps);
    expect(productOf(result) / result.burstDps).toBeCloseTo(1, 12);
    expect(result.trace.some(({ factors }) => namesIn(factors).includes('combo'))).toBe(true);
    expect(keepsOrder(result)).toBe(true);
    const fireRate = result.burstFactors.find(({ name }) => name === 'fireRate');
    expect(fireRate?.value).toBeCloseTo(stance.swings.length / must(stance.time, 'Timed'), 12);
  });
});
