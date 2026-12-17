import { describe, expect, it } from 'vitest';

import { luaModule } from '../lua';
import type { LuaTable } from '../lua';
import type { Note } from '../read';
import { notesFor } from '../read';

import { modOf } from './mod';

const modFrom = (lua: string) => {
  const notes: Note[] = [];
  const mod = modOf(luaModule(`return ${lua}`) as LuaTable, {
    notes: notesFor('Mod', notes),
    gameVersion: '44.1.4.1',
  });
  return { mod, notes: notes.map(({ field, value }) => `${field}: ${value}`) };
};

describe('a wiki mod, as our module (ABA-159)', () => {
  it('fits a Cannonade to semi-auto weapons alone, and locks their fire rate (ABA-503)', () => {
    const { mod, notes } = modFrom(`{
      Name = "Semi-Rifle Cannonade", Type = "Rifle", MaxRank = 5,
      Description = "Only compatible with Semi-Auto Trigger. Fire Rate cannot be modified.\\r\\n+240% Damage",
    }`);
    expect(mod).toMatchObject({
      compat: {
        slots: ['primary'],
        classes: ['rifle', 'bow', 'crossbow', 'launcher', 'sniper', 'speargun'],
        triggers: ['semi'],
      },
      locks: ['fireRate'],
      effects: [{ bucket: 'damage.base', op: 'STACKING_MULTIPLY', value: 2.4 }],
    });
    expect(notes).toEqual([]);
  });

  it('reads Tau as an element, and an empty internal name as none (ABA-101)', () => {
    const { mod, notes } = modFrom(`{
      Name = "Sensate Rounds", Type = "Rifle", MaxRank = 5, InternalName = "",
      Description = "+90% <DT_SENTIENT_COLOR>Tau Damage",
    }`);
    expect(mod).not.toHaveProperty('uniqueName');
    expect(mod.effects).toEqual([
      { bucket: 'damage.element.tau', op: 'STACKING_MULTIPLY', value: 0.9 },
    ]);
    expect(notes).toEqual([]);
  });

  it('maps its fields, and names its group after the shortest mod it excludes', () => {
    const { mod } = modFrom(`{
      Name = "Primed Hell's Chamber", Type = "Shotgun", MaxRank = 10, Set = "Hunter Set",
      InternalName = "/Lotus/Mod", Link = "Primed Hell's Chamber", Description = "+165% Multishot",
      Incompatible = { "Hell's Chamber", "Flawed Hell's Chamber", "Galvanized Hell" },
    }`);
    expect(mod).toEqual({
      id: 'primed-hells-chamber',
      name: "Primed Hell's Chamber",
      uniqueName: '/Lotus/Mod',
      source: "https://wiki.warframe.com/w/Primed_Hell's_Chamber",
      gameVersion: '44.1.4.1',
      kind: 'mod',
      rank: { max: 10, perRank: 'linear' },
      description: ['+165% Multishot'],
      compat: { slots: ['primary'], classes: ['shotgun'] },
      exclusiveGroup: 'hells-chamber',
      set: 'hunter',
      effects: [{ bucket: 'multishot', op: 'STACKING_MULTIPLY', value: 1.65 }],
    });
  });

  it('reads what its card shows: rarity, family, drain, polarity, text and exilus (ABA-195)', () => {
    const { mod, notes } = modFrom(`{
      Name = "Galvanized Chamber", Type = "Sniper", Rarity = "Rare",
      Description = "+60% <DT_FIRE_COLOR>Heat\\r\\n\\r\\n+20% Multishot",
      Class = "Galvanized", BaseDrain = 6, Polarity = "Madurai", IsExilus = true,
    }`);
    expect(mod).toMatchObject({
      rarity: 'rare',
      family: 'galvanized',
      drain: 6,
      polarity: 'madurai',
      exilus: true,
      description: ['+60% Heat', '+20% Multishot'],
    });
    expect(notes).toEqual([]);
    expect(
      modFrom(`{ Name = "Hush", Type = "Rifle", Class = "Antivirus", Description = "" }`).mod,
    ).not.toHaveProperty('family');
  });

  it('has no group where it excludes only a Flawed mod', () => {
    const { mod } = modFrom(
      `{ Name = "Hellfire", Type = "Rifle", Incompatible = { "Flawed Hellfire" }, Description = "" }`,
    );
    expect(mod).not.toHaveProperty('exclusiveGroup');
  });

  it('gives a Warframe mod no effects, and notes a type it has no rule for', () => {
    expect(modFrom(`{ Name = "Vigor", Type = "Warframe", Description = "+40% Health" }`)).toEqual(
      expect.objectContaining({ notes: [] }),
    );
    expect(modFrom(`{ Name = "Kavat Grace", Type = "Kavat", Description = "" }`).notes).toEqual([
      'Type: "Kavat"',
    ]);
  });
});
