import { expect, it } from 'vitest';

import { evaluateNow } from '@/engine/evaluateNow';
import { cloneAsUser } from '@abacus/data/load/userItems';

import { library, weaponOf } from '@/testing/library';

import { kindOf, statRowsOf, typeRowsOf, weaponOptionsOf } from './weaponText';

const armedWith = (weaponId: string, moduleIds: readonly string[]) =>
  evaluateNow(
    {
      build: {
        weaponId,
        modules: moduleIds.map((moduleId) => ({ moduleId, rank: 10 })),
        conditionals: { all: 'on', overrides: [] },
        elementOrder: [],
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
  expect(rows.find(({ label }) => label === 'Damage')).toEqual({
    label: 'Damage',
    base: '12',
    value: '31.8',
    isChanged: true,
  });
  expect(rows.find(({ label }) => label === 'Critical chance')?.isChanged).toBe(false);
  expect(rows.map(({ label }) => label)).toContain('Reload');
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
