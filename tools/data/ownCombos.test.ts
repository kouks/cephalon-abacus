import { describe, expect, it } from 'vitest';

import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import { evaluate } from '#engine/api.ts';

import { loadRealLibrary } from './loadRealLibrary.ts';

const library = loadRealLibrary();

/** A weapon's combo, unmodded, on a level 1 Lancer's body: its hits, and its firing modes. */
const swing = (weaponId: string, stance: { readonly id: string; readonly combo: string }) => {
  const build = { ...scenario.build, weaponId, modules: [], stance };
  const enemy = { ...scenario.enemy, id: 'lancer', level: 1 };
  const met = scenarioSchema.parse({ ...scenario, build, enemy, aim: { head: 0, body: 1 } });
  const result = evaluate(met, library);
  const hits = result.stance?.swings.flatMap((each) => each.hits) ?? [];
  return {
    modes: result.byAttack.map(({ attackId }) => attackId),
    hits: hits.map(({ attack, multiplier, damage }) => ({
      attackId: attack.attackId,
      /** What the weapon's page gives: the attack's damage × the hit's multiplier. */
      shown: attack.composition.moddedBase.base * multiplier,
      damage,
    })),
  };
};

describe('a weapon’s own combo, in place of its stance’s (their pages, ABA-448)', () => {
  it.each([
    ['verdilac', 'stanceless-whip', 'block', 'energy-wave', 852],
    ['korumm', 'stanceless-polearm', 'block', 'tactical-combo-slam-attack', 1040],
    ['nepheri', 'stanceless-dual-daggers', 'neutral', 'fireballs', 130.5],
    ['azothane', 'stanceless-two-handed-nikana', 'block', 'shockwave', 85],
  ])('%s with %s, %s: its %s shows %d first, and is no firing mode', (...row) => {
    const [weaponId, id, combo, attackId, shown] = row;
    const { modes, hits } = swing(weaponId, { id, combo });
    expect(hits.find((hit) => hit.attackId === attackId)?.shown).toBeCloseTo(shown, 9);
    expect(modes).not.toContain(attackId);
  });

  it('is the same under a named stance, whose other combos stay its own', () => {
    const own = swing('verdilac', { id: 'stanceless-whip', combo: 'block' }).hits;
    expect(swing('verdilac', { id: 'burning-wasp', combo: 'block' }).hits).toEqual(own);
    const forward = swing('verdilac', { id: 'burning-wasp', combo: 'forward' }).hits;
    expect(forward.map(({ attackId }) => attackId)).not.toContain('energy-wave');
  });

  it('is Verdilac’s alone: another whip swings its stance’s block combo', () => {
    const other = swing('lecta', { id: 'stanceless-whip', combo: 'block' }).hits;
    expect(other.map(({ attackId }) => attackId)).not.toContain('energy-wave');
  });
});

describe('a gunblade’s combo, firing its gun (the Gunblade page, ABA-470)', () => {
  it.each([
    ['redeemer', 90],
    ['sarpa', 105],
    ['stropha', 2100],
    ['vastilok', 207],
  ])('%s: Bullet Dance’s 3x ranged hit is its shot, %d a pellet, and no firing mode', (...row) => {
    const [weaponId, shown] = row;
    const { modes, hits } = swing(weaponId, { id: 'bullet-dance', combo: 'forward-block' });
    expect(hits[0]?.attackId).toBe('ranged-attack');
    expect(hits[0]?.shown).toBeCloseTo(shown, 9);
    expect(modes).not.toContain('ranged-attack');
  });
});

it('fires a bayonet’s Gunshot on Harrowing Spire’s block combo, 3x, and no firing mode (ABA-472)', () => {
  const { modes, hits } = swing('vinquibus-melee', { id: 'harrowing-spire', combo: 'block' });
  expect(hits[0]?.attackId).toBe('gunshot');
  expect(hits[0]?.shown).toBeCloseTo(780, 9);
  expect(modes).not.toContain('gunshot');
});
