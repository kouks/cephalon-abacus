import { describe, expect, it } from 'vitest';

import { loadRealLibrary } from './loadRealLibrary.ts';

const library = loadRealLibrary();

const chains = [...library.weapons.values()].flatMap(({ id, attacks, incarnon }) =>
  [...attacks, ...(incarnon?.attacks ?? [])].flatMap(({ id: attack, beam }) =>
    beam?.chain === undefined ? [] : [[`${id} ${attack}`, beam] as const],
  ),
);

/** Targets, metres, share and whether each starts from the one before, then the ramp's start. */
const lines = chains.map(([name, { chain, rampStartPct, radius }]) => {
  const { targets = 0, range = 0, share = 0, hops = false } = chain ?? {};
  const around = radius === undefined ? '' : `, ${String(radius)} m wide`;
  const each = hops ? 'of the last' : 'of the beam';
  return `${name}: ${String(targets)} within ${String(range)} m at ${String(share)} ${each}, from ${String(rampStartPct)}${around}`;
});

describe('the beams that chain (BIBLE §18)', () => {
  it('are the wiki’s chaining weapons, as their pages have them (ABA-154)', () => {
    expect(lines.sort()).toEqual([
      'amprex normal: 3 within 10 m at 0.5 of the last, from 0.3',
      'atomos normal: 3 within 7 m at 0.75 of the last, from 0.35',
      'basmu held: 5 within 7 m at 0.5 of the last, from 0.2',
      'boar incarnon-form: 2 within 10 m at 0.8 of the last, from 0.2',
      'boar-prime incarnon-form: 2 within 10 m at 0.8 of the last, from 0.2',
      'kuva-nukor normal: 2 within 9 m at 0.5 of the beam, from 0.3',
      'tenet-cycron normal: 2 within 7 m at 0.6 of the beam, from 0.3',
      'tenet-glaxion normal: 3 within 8 m at 0.5 of the last, from 0.2',
      'torid incarnon-form: 5 within 7 m at 0.75 of the last, from 0.2, 2.3 m wide',
    ]);
  });
});

const ATTACKS = [...library.weapons.values()].flatMap(({ id, attacks, incarnon }) =>
  [...attacks, ...(incarnon?.attacks ?? [])].map((attack) => ({
    name: `${id} ${attack.id}`,
    attack,
  })),
);

describe('a beam ramps up and merges its multishot (ABA-587)', () => {
  it('is every held attack but those that fire projectiles or explode', () => {
    const held = ATTACKS.filter(
      ({ attack: { trigger, shotType } }) =>
        trigger === 'held' && shotType !== 'projectile' && shotType !== 'aoe',
    );
    expect(held).toHaveLength(40);
    const plain = held.filter(
      ({ attack: { beam, flags = [] } }) =>
        beam === undefined || !flags.includes('mergeMultishotHits'),
    );
    expect(plain.map(({ name }) => name)).toEqual([]);
  });

  it('starts as its page says, and at 20% where the page gives none', () => {
    const from = (share: number) =>
      ATTACKS.filter(({ attack }) => attack.beam?.rampStartPct === share).map(({ name }) => name);
    expect(from(0.15)).toEqual(['phantasma beam', 'phantasma-prime beam']);
    expect(from(0.35)).toEqual(['ignis normal', 'ignis-wraith normal', 'atomos normal']);
    expect(from(0.45)).toEqual(['embolist normal']);
    expect(from(0.6)).toEqual(['convectrix normal']);
    expect(from(0.7)).toEqual(['phage normal']);
    expect(from(0.8)).toEqual(['convectrix alt-fire']);
    expect(from(0.2)).toContain('glaxion normal');
    expect(from(0.3)).toContain('glaxion-vandal normal');
  });

  it('has one beam that multishot leaves alone on the Phage and Phantasmas (T-138)', () => {
    const some = ATTACKS.filter(({ attack }) => attack.beam?.unmultiplied !== undefined);
    expect(some.map(({ name, attack }) => [name, attack.multishot])).toEqual([
      ['phage normal', 7],
      ['phantasma beam', 6],
      ['phantasma-prime beam', 6],
    ]);
  });
});

describe('what a beam reaches past its target (BIBLE §18, ABA-588)', () => {
  it('is what the wiki’s pages give each', () => {
    const reach = ATTACKS.flatMap(({ name, attack: { beam, throughBodies, locksOn } }) => {
      if (beam === undefined) return [];
      const { radius } = beam;
      const given = [
        ...(radius === undefined ? [] : [`${String(radius)} m wide`]),
        ...(throughBodies === undefined ? [] : [`through ${throughBodies}`]),
        ...(locksOn === undefined
          ? []
          : [`${String(locksOn.targets)} more in ${String(locksOn.angle)}°`]),
      ];
      return given.length === 0 ? [] : [`${name}: ${given.join(', ')}`];
    });
    expect(reach.sort()).toEqual([
      'boar incarnon-form: 2 more in 10°',
      'boar-prime incarnon-form: 2 more in 10°',
      'catabolyst primary: 0.7 m wide',
      'coda-catabolyst primary: 0.7 m wide',
      'embolist normal: 1 m wide, through none',
      'glaxion-vandal normal: 2 m wide',
      'ignis normal: 3 m wide, through all',
      'ignis-wraith normal: 3 m wide, through all',
      'lizzie normal: 4 m wide',
      'phantasma beam: through all',
      'phantasma-prime beam: through all',
      'torid incarnon-form: 2.3 m wide, through none',
    ]);
  });
});
