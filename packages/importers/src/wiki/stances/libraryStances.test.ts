import { readFileSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { luaModule } from '../lua';
import { tablesIn } from '../read';

import { importStances, stancelessFile, stanceOverridesFileSchema } from './importStances';

const root = path.resolve(import.meta.dirname, '../../../../..');
const read = (file: string) => readFileSync(path.join(root, file), 'utf8');

const source = read('packages/importers/wiki/stances.lua');
const { overrides } = stanceOverridesFileSchema.parse(
  JSON.parse(read('packages/importers/overrides/stances.json')),
);
const options = { source, overrides, gameVersion: '44.1.4.1' };

describe('the library’s combos without a stance (ABA-332)', () => {
  it('are what data:stances writes: every class the import maps with no note', () => {
    expect(stancelessFile(options).file).toEqual(
      JSON.parse(read('packages/data/library/stances/stanceless.json')),
    );
  });

  it('map every class but the Bayonet, whose entry has only the weapon’s own attacks', () => {
    const classes = tablesIn(luaModule(source)).filter(([, e]) => e['StancelessStance'] === true);
    const { stances, notes } = importStances(options);
    expect(classes).toHaveLength(28);
    expect(stances).toHaveLength(27);
    expect(notes.map(({ weapon, field }) => `${weapon}: ${field}`)).toEqual([
      'Bayonet (no stance): schema.combos',
    ]);
  });

  it('has no override for a stance the import doesn’t have', () => {
    const ids = importStances(options).stances.map(({ id }) => id);
    expect(overrides.filter(({ stance }) => !ids.includes(stance))).toEqual([]);
  });
});
