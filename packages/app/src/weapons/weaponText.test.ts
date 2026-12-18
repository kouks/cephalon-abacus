import { expect, it } from 'vitest';

import { evaluateNow } from '@/engine/evaluateNow';
import { cloneAsUser } from '@abacus/data/load/userItems';

import { library, weaponOf } from '@/testing/library';

import { kindOf, statRowsOf, typeRowsOf, weaponOptionsOf } from './weaponText';

/** Rank 10, or a module's own most where it has fewer. */
const rankOf = (moduleId: string) => ({
  rank: Math.min(10, library.modules.get(moduleId)?.rank?.max ?? 10),
});

const armedWith = (weaponId: string, moduleIds: readonly string[], holsterReload = false) =>
  evaluateNow(
    {
      build: {
        weaponId,
        modules: moduleIds.map((moduleId) => ({ moduleId, ...rankOf(moduleId) })),
        conditionals: { all: 'on', overrides: [] },
        elementOrder: [],
        ...(holsterReload ? { holsterReload } : {}),
      },
      enemy: { id: 'neutral-dummy', level: 1, steelPath: false, modifiers: [] },
      aim: { head: 0, body: 1, missBy: 0 },
      distance: 10,
      duration: 20,
      mode: 'expected',
    },
    library,
  ).byAttack[0];

const somaWith = (moduleIds: readonly string[]) => armedWith('soma-prime', moduleIds);

it('lists each stat as base and modded, and which mods changed', () => {
  const attack = somaWith(['serration']);
  if (attack === undefined) throw new Error('Soma Prime has no attack');
  const rows = statRowsOf(attack);
  expect(rows.find(({ label }) => label === 'Damage')).toMatchObject({
    label: 'Damage',
    base: '12',
    value: '31.8',
    isChanged: true,
  });
  expect(rows.find(({ label }) => label === 'Critical chance')?.isChanged).toBe(false);
  expect(rows.map(({ label }) => label)).toContain('Reload');
});

it('reads the reload it replaces, then the holster, while the build reloads by holstering', () => {
  const label = ({ label }: { readonly label: string }) => label;
  const reloading = armedWith('braton', ['tactical-reload']);
  const holstered = armedWith('braton', ['tactical-reload'], true);
  if (reloading === undefined || holstered === undefined) throw new Error('Braton has no attack');
  expect(statRowsOf(reloading).map(label)).not.toContain('Reload, holstered');
  const rows = statRowsOf(holstered);
  expect(rows.map(label)).not.toContain('Reload');
  // Braton's 2 s reload, then 5 s at Tactical Reload's 20% of the magazine a second.
  expect(rows.find(({ label }) => label === 'Reload, holstered')).toMatchObject({
    base: '2 s',
    value: '5 s',
  });
});

it('lists ammo efficiency where the build has some', () => {
  const crux = armedWith('braton', ['primary-crux']);
  if (crux === undefined) throw new Error('Braton has no attack');
  expect(crux.stats.ammoEfficiency.value).toBeCloseTo(0.6, 12);
  expect(statRowsOf(crux).find(({ label }) => label === 'Ammo efficiency')).toMatchObject({
    base: '0%',
    value: '60%',
  });
  const plain = armedWith('braton', []);
  if (plain === undefined) throw new Error('Braton has no attack');
  expect(statRowsOf(plain).map(({ label }) => label)).not.toContain('Ammo efficiency');
});

it("reads a melee weapon's fire rate as its attack speed, and lists no multishot", () => {
  const labelsOf = (weaponId: string, isMelee: boolean) => {
    const attack = armedWith(weaponId, []);
    if (attack === undefined) throw new Error(`${weaponId} has no attack`);
    return statRowsOf(attack, isMelee).map(({ label }) => label);
  };
  expect(labelsOf('gram-prime', true)).toEqual([
    'Damage',
    'Critical chance',
    'Critical multiplier',
    'Status chance',
    'Attack speed',
  ]);
  expect(labelsOf('soma-prime', false)).toEqual(expect.arrayContaining(['Multishot', 'Fire rate']));
});

it('lists each damage type, physical first, and a combined element as itself', () => {
  const attack = armedWith('felarx', ['contagious-spread', 'chilling-grasp']);
  if (attack === undefined) throw new Error('Felarx has no attack');
  const damage = weaponOf('felarx').attacks[0]?.damage ?? {};
  const rows = typeRowsOf(attack, damage);
  expect(rows.map(({ label }) => label)).toEqual(['Impact', 'Puncture', 'Slash', 'Viral']);
  expect(rows.at(-1)).toMatchObject({ base: '0', isChanged: true, isPart: true });
});

it('totals damage as the arsenal does: an element or a Puncture mod adds to it', () => {
  const totalWith = (moduleIds: readonly string[]) => {
    const attack = armedWith('felarx', moduleIds);
    if (attack === undefined) throw new Error('Felarx has no attack');
    const total = statRowsOf(attack).find(({ label }) => label === 'Damage');
    const parts = typeRowsOf(attack, weaponOf('felarx').attacks[0]?.damage ?? {});
    return { total: Number(total?.value), parts: parts.map(({ value }) => Number(value)) };
  };
  const viral = totalWith(['contagious-spread', 'chilling-grasp']);
  expect(viral.total).toBeGreaterThan(190);
  expect(viral.total).toBeCloseTo(
    viral.parts.reduce((sum, part) => sum + part, 0),
    0,
  );
  expect(totalWith(['breach-loader']).total).toBeGreaterThan(190);
  expect(totalWith([]).total).toBe(190);
});

it('names the classes, the trigger and the slot', () => {
  expect(kindOf(weaponOf('soma-prime'), 'normal')).toBe('Rifle · Auto, spools up · Primary');
});

it("lists weapons by slot, then name, findable by class, and marks the user's own", () => {
  const lex = weaponOf('lex-prime');
  const soma = weaponOf('soma-prime');
  const options = weaponOptionsOf([lex, soma, cloneAsUser(soma)]);
  expect(options).toEqual([
    { id: 'soma-prime', label: 'Soma Prime', section: 'Primary', keywords: 'Rifle' },
    {
      id: 'user:soma-prime',
      label: 'Soma Prime',
      section: 'Primary',
      keywords: 'Rifle',
      badge: 'Yours',
    },
    { id: 'lex-prime', label: 'Lex Prime', section: 'Secondary', keywords: 'Pistol' },
  ]);
});
