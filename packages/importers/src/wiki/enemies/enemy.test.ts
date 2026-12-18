import { describe, expect, it } from 'vitest';

import type { Note } from '../read';
import { notesFor } from '../read';

import { enemyOf } from './enemy';

const entryOf = (faction: string, multis: readonly string[], type = 'Ranged') => ({
  General: { Name: 'Somebody', Faction: faction, Type: type },
  Stats: { Health: 100, BaseLevel: 1, Multis: multis },
});

const read = (faction: string, multis: readonly string[], type?: string) => {
  const notes: Note[] = [];
  const context = {
    notes: notesFor('Somebody', notes),
    gameVersion: '44.1.4.1',
    table: new Map(),
    key: 'Somebody',
  };
  return { enemy: enemyOf(entryOf(faction, multis, type), context), notes };
};

describe('an enemy the parts table doesn’t list (ABA-162)', () => {
  it('has the head its Multis give, with the headcrit where its faction’s heads all take it', () => {
    const { enemy, notes } = read('Grineer', ['Head: 3.0x']);
    expect(enemy.bodyParts).toEqual([
      { id: 'body', multiplier: 1 },
      { id: 'head', multiplier: 3, countsAs: ['head', 'weakPoint'], headcrit: 2 },
    ]);
    expect(notes).toEqual([]);
  });

  it('says so where its faction’s heads may not take the headcrit', () => {
    const { notes } = read('Corpus', ['Head: 3.0x']);
    expect(notes.map(({ value }) => value)).toEqual([
      '"whether its head takes the headcrit: Head: 3.0x"',
    ]);
  });

  it('says so where its Multis name another part, or none', () => {
    expect(read('Grineer', ['Gun: 0.5x']).notes).toHaveLength(1);
    expect(read('Grineer', []).notes).toHaveLength(1);
  });
});

describe('an enemy’s role (ABA-564)', () => {
  it.each([
    ['Ranged', 'fodder'],
    ['Heavy Ranged', 'heavy'],
    ['Heavy', 'heavy'],
    ['Assasin', 'heavy'],
    ['Field Boss', 'heavy'],
    ['', 'fodder'],
  ])('is %j’s', (type, role) => {
    expect(read('Grineer', ['Head: 3.0x'], type).enemy.role).toBe(role);
  });
});
