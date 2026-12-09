import { describe, expect, it } from 'vitest';

import { luaModule } from './lua';
import type { LuaTable } from './lua';
import { modPolarityOf, slotPolaritiesOf } from './polarity';
import type { Note } from './read';
import { notesFor } from './read';

const read = <T>(lua: string, of: (table: LuaTable, notes: ReturnType<typeof notesFor>) => T) => {
  const notes: Note[] = [];
  const value = of(luaModule(`return ${lua}`) as LuaTable, notesFor('Item', notes));
  return { value, notes: notes.map(({ field, value: word }) => `${field}: ${word}`) };
};

describe('polarities (ABA-195)', () => {
  it("reads a weapon's slots and its exilus slot", () => {
    expect(
      read(
        `{ Polarities = { "Madurai", "Naramon" }, ExilusPolarity = "Universal" }`,
        slotPolaritiesOf,
      ),
    ).toEqual({
      value: { polarities: ['madurai', 'naramon'], exilusPolarity: 'universal' },
      notes: [],
    });
  });

  it('leaves out a slot of None, blank or Aura, and notes a word it has no rule for', () => {
    expect(
      read(`{ Polarities = { "Aura", "Ivara" }, ExilusPolarity = "None" }`, slotPolaritiesOf),
    ).toEqual({ value: {}, notes: ['Polarities: "Ivara"'] });
    expect(read(`{ Polarities = {}, ExilusPolarity = "" }`, slotPolaritiesOf).value).toEqual({});
  });

  it('gives a mod of Universal, None or Any no polarity, as it costs the same anywhere', () => {
    expect(read(`{ Polarity = "Vazarin" }`, modPolarityOf).value).toEqual({ polarity: 'vazarin' });
    for (const word of ['Universal', 'None', 'Any']) {
      expect(read(`{ Polarity = "${word}" }`, modPolarityOf)).toEqual({ value: {}, notes: [] });
    }
  });
});
