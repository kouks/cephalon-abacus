import { readFileSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';

import { type Correction, corrected, correctionsFileSchema, staleCorrections } from './corrections';
import { gunOf } from './gun';
import { importGuns } from './importGuns';
import { luaModule, type LuaTable } from './lua';
import { WIKI_MODULES } from './modules';
import { type Note, notesFor, tablesIn } from './read';

const root = path.resolve(import.meta.dirname, '../../../..');
const read = (file: string) => readFileSync(path.join(root, file), 'utf8');

const { corrections } = correctionsFileSchema.parse(
  JSON.parse(read('packages/importers/overrides/wikiCorrections.json')),
);

/** Every entry of the wiki's weapon modules, by its key. */
const entries = new Map(
  WIKI_MODULES.flatMap((name) => tablesIn(luaModule(read(`packages/importers/wiki/${name}.lua`)))),
);

const RADIAL: Correction = {
  entry: 'Gun',
  attack: 'Radial Attack',
  fields: { AttackParentIndex: 2 },
  reason: 'A test.',
};

const GUN: LuaTable = {
  Name: 'Gun',
  Attacks: [
    { AttackIndex: 1, AttackName: 'Shot' },
    { AttackIndex: 2, AttackName: 'Radial Attack' },
  ],
};

describe('wiki corrections (ABA-252)', () => {
  it('set their fields on the attack they name, and on nothing else', () => {
    expect(corrected('Gun', GUN, [RADIAL])).toEqual({
      Name: 'Gun',
      Attacks: [
        { AttackIndex: 1, AttackName: 'Shot' },
        { AttackIndex: 2, AttackName: 'Radial Attack', AttackParentIndex: 2 },
      ],
    });
    expect(corrected('Other', GUN, [RADIAL])).toBe(GUN);
    expect(corrected('Gun', GUN, [{ ...RADIAL, attack: undefined }])).toMatchObject({
      AttackParentIndex: 2,
    });
  });

  it('give Burston Prime’s form shot its radial attack, at no ammo of its own', () => {
    const notes: Note[] = [];
    const entry = must(entries.get('Burston Prime'), 'Burston Prime is on the wiki');
    const context = { notes: notesFor('Burston Prime', notes), gameVersion: '1', procs: new Map() };
    const { incarnon } = gunOf(corrected('Burston Prime', entry, corrections), context);
    expect(incarnon).toMatchObject({
      attacks: [
        { linkedAttacks: ['incarnon-form-radial-attack'] },
        { id: 'incarnon-form-radial-attack', ammoCost: 0 },
      ],
    });
    expect(notes).toEqual([]);
  });

  it('apply in the import, so Burston Prime has no note but its form left out', () => {
    const notesOf = (given: readonly Correction[]) =>
      importGuns({
        sources: [read('packages/importers/wiki/primary.lua')],
        gameVersion: '1',
        procs: new Map(),
        overrides: [],
        corrections: given,
      })
        .notes.filter(({ weapon }) => weapon === 'Burston Prime')
        .map(({ field }) => field);
    expect(notesOf(corrections)).toEqual(['Incarnon']);
    expect(notesOf([])).toContain('Incarnon.Incarnon Form Radial Attack.AmmoCost');
  });

  it('say which can go: those the wiki has caught up with, or that name nothing it has', () => {
    const caughtUp = corrected('Gun', GUN, [RADIAL]);
    expect(staleCorrections(new Map([['Gun', GUN]]), [RADIAL])).toEqual([]);
    expect(staleCorrections(new Map([['Gun', caughtUp]]), [RADIAL])).toEqual([
      'Gun, Radial Attack: the wiki has it now',
    ]);
    expect(staleCorrections(new Map(), [RADIAL])).toEqual([
      'Gun, Radial Attack: the wiki has no such entry or attack',
    ]);
  });

  it('take a table, which the wiki has caught up with once it has the same values', () => {
    const table = { StartRange: 0, EndRange: 5, Reduction: 0 };
    const falloff = { ...RADIAL, fields: { Falloff: table } };
    const caughtUp = corrected('Gun', GUN, [{ ...falloff, fields: { Falloff: { ...table } } }]);
    expect(staleCorrections(new Map([['Gun', GUN]]), [falloff])).toEqual([]);
    expect(staleCorrections(new Map([['Gun', caughtUp]]), [falloff])).toEqual([
      'Gun, Radial Attack: the wiki has it now',
    ]);
  });

  it('each still change the wiki’s data: remove one it has caught up with', () => {
    expect(staleCorrections(entries, corrections)).toEqual([]);
  });
});
