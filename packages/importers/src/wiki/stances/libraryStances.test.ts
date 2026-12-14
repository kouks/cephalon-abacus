import { readFileSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { luaModule } from '../lua';
import { tablesIn } from '../read';

import { importStances, stanceFiles, stanceOverridesFileSchema } from './importStances';

const root = path.resolve(import.meta.dirname, '../../../../..');
const read = (file: string) => readFileSync(path.join(root, file), 'utf8');

const source = read('packages/importers/wiki/stances.lua');
const { overrides } = stanceOverridesFileSchema.parse(
  JSON.parse(read('packages/importers/overrides/stances.json')),
);
const options = { source, overrides, gameVersion: '44.1.4.1' };

const entries = tablesIn(luaModule(source));
const { stances, notes } = importStances(options);
const notedOf = (name: string) => notes.filter(({ weapon }) => weapon === name);

describe('the library’s stances (ABA-332, ABA-376)', () => {
  it('are what data:stances writes: every stance the import maps with no note', () => {
    const { stanceless, named } = stanceFiles(options);
    expect(stanceless).toEqual(JSON.parse(read('packages/data/library/stances/stanceless.json')));
    expect(named).toEqual(JSON.parse(read('packages/data/library/stances/stances.json')));
  });

  it('map every class but the Bayonet, whose entry has only the weapon’s own attacks', () => {
    const classes = entries.filter(([, e]) => e['StancelessStance'] === true);
    expect(classes).toHaveLength(28);
    expect(stances.filter(({ stanceless }) => stanceless)).toHaveLength(27);
    expect(notedOf('Bayonet (no stance)').map(({ field }) => field)).toEqual(['schema.combos']);
  });

  it('leave out only Conclave stances, a weapon’s own attacks, and exalted weapons’ stances', () => {
    const named = entries.filter(
      ([name, e]) => e['StancelessStance'] !== true && !name.startsWith('__'),
    );
    const left = named.filter(([name]) => notedOf(name).length > 0);
    const why = ([name, e]: (typeof named)[number]) =>
      e['ConclaveOnly'] === true || e['UniqueToWeapon'] === true
        ? []
        : [`${name}: ${notedOf(name).at(-1)?.field ?? ''}`];
    expect(named).toHaveLength(106);
    expect(left).toHaveLength(47);
    expect(left.flatMap(why)).toEqual([
      'Hysteria: schema.class',
      'Primal Fury: schema.class',
      'Ravenous Wraith: schema.class',
      'Serene Storm: schema.class',
    ]);
  });

  it('has no override for a stance the import doesn’t have', () => {
    const ids = importStances(options).stances.map(({ id }) => id);
    expect(overrides.filter(({ stance }) => !ids.includes(stance))).toEqual([]);
  });
});
