import { expect, it } from 'vitest';

import type { Module } from '@abacus/data/schema/module';

import { moduleOf, weaponOf } from '@/testing/library';

import { problemsOf } from './problems';

const mod = (id: string, extra: Partial<Module> = {}): Module => ({
  ...moduleOf('vital-sense'),
  id,
  name: `The ${id}`,
  ...extra,
});

it('says why a module is wrong where it is, and nothing where it is right', () => {
  const serration = mod('serration', { exclusiveGroup: 'serration' });
  const amalgam = mod('amalgam', { exclusiveGroup: 'serration' });
  const pistol = mod('pistol', { compat: { slots: ['secondary'] } });
  const exilus = mod('exilus', { exilus: true });
  const arcane = mod('arcane', { kind: 'arcane' });
  expect(
    problemsOf(weaponOf('soma-prime'), [
      { kind: 'mod', mod: serration },
      { kind: 'mod', mod: amalgam },
      { kind: 'mod', mod: pistol },
      { kind: 'mod' },
      { kind: 'mod', mod: arcane },
      { kind: 'exilus', mod: mod('hammer') },
      { kind: 'exilus', mod: exilus },
      { kind: 'arcane', mod: mod('stabilizer', { exilus: true }) },
      { kind: 'mod', mod: mod('hammer') },
      { kind: 'arcane', mod: moduleOf('arcane-avenger') },
    ]),
  ).toEqual([
    "Can't go with The amalgam",
    "Can't go with The serration",
    "Doesn't fit Soma Prime",
    undefined,
    'An arcane goes in the arcane slot',
    'Only an exilus mod goes here',
    undefined,
    'Only an arcane goes here',
    'The hammer is in another slot',
    'A Warframe arcane goes in the Warframe section',
  ]);
});
