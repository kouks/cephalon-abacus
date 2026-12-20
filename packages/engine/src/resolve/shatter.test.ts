import { enemy } from '@abacus/data/testing/fixtures';
import { describe, expect, it } from 'vitest';

import { add, mod } from '@/testing/build';
import { factorOf, hit, LAYER_RULES } from '@/testing/hit';
import { attackOf, simulateBuild } from '@/testing/metrics';

/** Shattering Impact at max rank: 6 base armor a hit (its page). */
const SHATTERING = mod('shattering-impact', [add('armor.shatter', 6, { op: 'ADD' })]);

const CORRODER = mod('corroder', [add('enemy.armor', -0.5)]);

const FLAT = mod('flat', [add('enemy.armor', -100, { op: 'ADD' })]);

const OPEN = { overguard: 0, shield: 0, health: Number.POSITIVE_INFINITY };

/** A hit on 600 armor that scales from a base of 100, with some of the base taken off. */
const meeting = (shattered: number, modules: readonly { readonly id: string }[] = [SHATTERING]) =>
  hit({
    attack: { critChance: 0 },
    defence: {
      layer: 'health',
      armor: 600,
      baseArmor: 100,
      shattered,
      rules: LAYER_RULES,
      left: OPEN,
    },
    modules,
  });

type Fought = { readonly attack?: object; readonly modules?: readonly { readonly id: string }[] };

/** One hit a second, of Impact unless `attack` says, on an enemy of 30 base armor, at a level. */
const armorsOf = (level: number, { attack = {}, modules = [SHATTERING] }: Fought = {}) =>
  simulateBuild({
    attacks: [
      attackOf('normal', { damage: { impact: 100 }, fireRate: 1, statusChance: 0, ...attack }),
    ],
    modules,
    enemies: [{ ...enemy, id: 'armored', baseArmor: 30, baseHealth: 1_000_000 }],
    scenario: { duration: 5.5, enemy: { id: 'armored', level, steelPath: false, modifiers: [] } },
  }).trace.map(({ armor }) => armor);

describe('Shattering Impact (its page, ABA-507)', () => {
  it('takes base armor off, so armor at any level falls by the same share', () => {
    const shattered = meeting(50);
    expect(shattered.trace.armor).toBe(300);
    const armor = factorOf(shattered, 'armor', 'impact');
    expect(armor.effects.map(({ source }) => source.id)).toEqual(['shattering-impact']);
    expect(meeting(150).trace.armor).toBe(0);
    expect(meeting(0).trace.armor).toBe(600);
  });

  it('comes before the percentage strips', () => {
    expect(meeting(50, [SHATTERING, CORRODER]).trace.armor).toBe(150);
    expect(meeting(50, [SHATTERING, FLAT]).trace.armor).toBe(200);
  });

  it('strips 6 base armor a hit with Impact in a fight, for good, down to none', () => {
    expect(armorsOf(1)).toEqual([30, 24, 18, 12, 6, 0]);
  });

  it('takes as many hits at a higher level', () => {
    const [first = 0, ...rest] = armorsOf(50);
    expect(first).toBeGreaterThan(30);
    expect(rest.map((armor = 0) => Number((armor / first).toFixed(9)))).toEqual([
      0.8, 0.6, 0.4, 0.2, 0,
    ]);
  });

  it('takes none where the attack has no Impact', () => {
    const attack = { damage: { slash: 100 } };
    expect(armorsOf(1, { attack })).toEqual([30, 30, 30, 30, 30, 30]);
  });
});

describe('Amalgam Argonak Metal Auger (its page, ABA-541)', () => {
  const modules = [mod('metal-auger', [add('armor.wear', 6, { op: 'ADD' })])];

  it('strips 6 base armor a hit of any type, at any level', () => {
    const attack = { damage: { slash: 100 } };
    expect(armorsOf(1, { attack, modules })).toEqual([30, 24, 18, 12, 6, 0]);
    const [first = 0, ...rest] = armorsOf(150, { attack, modules });
    expect(first).toBeGreaterThan(30);
    expect(rest.map((armor = 0) => Number((armor / first).toFixed(9)))).toEqual([
      0.8, 0.6, 0.4, 0.2, 0,
    ]);
  });

  it('adds to Shattering Impact’s', () => {
    expect(armorsOf(1, { modules: [SHATTERING, ...modules] })).toEqual([30, 18, 6, 0, 0, 0]);
  });

  it('strips 6 a status’s tick too: a Bleed’s at 1 s, between hits 2 s apart', () => {
    const attack = { damage: { slash: 100 }, statusChance: 1, fireRate: 0.5 };
    expect(armorsOf(1, { attack, modules })).toEqual([30, 18, 0]);
  });
});
