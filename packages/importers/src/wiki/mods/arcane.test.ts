import { describe, expect, it } from 'vitest';

import { luaModule } from '../lua';
import type { LuaTable } from '../lua';
import type { Note } from '../read';
import { notesFor } from '../read';

import { arcaneOf } from './arcane';

const arcaneFrom = (lua: string) => {
  const notes: Note[] = [];
  const arcane = arcaneOf(luaModule(`return ${lua}`) as LuaTable, {
    notes: notesFor('Arcane', notes),
    gameVersion: '44.1.4.1',
  });
  return { arcane, notes: notes.map(({ field, value }) => `${field}: ${value}`) };
};

describe('a wiki arcane, as our module (ABA-160)', () => {
  it('fits the slot of its type, and grows linearly', () => {
    const { arcane } = arcaneFrom(`{
      Name = "Secondary Merciless", Type = "Secondary", MaxRank = 5, InternalName = "/Lotus/A",
      Description = "On Kill:\\r\\n+30% Damage for 4s. Stacks up to 12x.",
    }`);
    expect(arcane).toMatchObject({
      id: 'secondary-merciless',
      uniqueName: '/Lotus/A',
      source: 'https://wiki.warframe.com/w/Secondary_Merciless',
      kind: 'arcane',
      rank: { max: 5, perRank: 'linear' },
      compat: { slots: ['secondary'] },
    });
  });

  it('fits a Warframe arcane to the weapons its text names, or says it names none', () => {
    const rage = arcaneFrom(`{
      Name = "Arcane Rage", Type = "Warframe",
      Description = "On Headshot:\\r\\n15% chance for +180% Damage to Primary Weapons for 24s",
    }`);
    expect(rage.arcane).toMatchObject({ compat: { slots: ['primary'] } });
    const grace = arcaneFrom(`{ Name = "Arcane Grace", Type = "Warframe", Description = "" }`);
    expect(grace.arcane).not.toHaveProperty('compat');
    expect(grace.notes).toEqual(['Type: "a Warframe arcane that names no weapon"']);
  });
});
