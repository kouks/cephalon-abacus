import { describe, expect, it } from 'vitest';

import { scenarioSchema } from '@abacus/data/schema/scenario';
import { weaponSchema } from '@abacus/data/schema/weapon';
import { scenario, weapon } from '@abacus/data/testing/fixtures';

import { BLAST, GRENADE } from '@/testing/metrics';

import { asAimed } from './aimed';

const sniper = weaponSchema.parse({
  ...weapon,
  attacks: [GRENADE, { ...BLAST, zoom: 3.5 }],
  zoomLevels: [
    { zoom: 3.5, effects: [] },
    { zoom: 6, effects: [] },
  ],
});

const buildAt = (aiming: boolean | number) =>
  scenarioSchema.parse({ ...scenario, build: { ...scenario.build, aiming } }).build;

const idsAt = (aiming: boolean | number) =>
  asAimed(sniper, buildAt(aiming)).attacks.map(({ id }) => id);

describe('a weapon as the build aims it (ABA-439)', () => {
  it('sets off an attack that names a zoom level only aimed at that level, the default for true', () => {
    expect(idsAt(3.5)).toEqual(['grenade', 'blast']);
    expect(idsAt(true)).toEqual(['grenade', 'blast']);
    expect(idsAt(6)).toEqual(['grenade']);
    expect(idsAt(false)).toEqual(['grenade']);
  });

  it('keeps the weapon itself where nothing names a zoom level', () => {
    const plain = weaponSchema.parse(weapon);
    expect(asAimed(plain, buildAt(6))).toBe(plain);
  });
});
