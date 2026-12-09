import { expect, it } from 'vitest';

import { evaluateNow } from '@/engine/evaluateNow';
import { cloneAsUser } from '@abacus/data/load/userItems';

import { library, weaponOf } from '@/testing/library';

import { kindOf, statRowsOf, weaponOptionsOf } from './weaponText';

const somaWith = (moduleIds: readonly string[]) =>
  evaluateNow(
    {
      build: {
        weaponId: 'soma-prime',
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
