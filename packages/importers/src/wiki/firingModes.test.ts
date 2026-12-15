import { describe, expect, it } from 'vitest';

import { faultsOn, markedLeftOut, modesOf, withModesThatMap } from './firingModes';
import type { Mapped } from './overrides';
import type { Note } from './read';

/** A Quanta: a beam, a cube that explodes, and a cube the player shoots, which the wiki leaves odd. */
const QUANTA: Mapped = {
  id: 'quanta',
  name: 'Quanta',
  attacks: [
    { id: 'beam', name: 'Beam', trigger: 'held' },
    { id: 'cube', name: 'Cube (direct hit)', trigger: 'semi', linkedAttacks: ['cube-explosion'] },
    { id: 'cube-explosion', name: 'Cube Explosion' },
    { id: 'cube-shot', name: 'Cube (shot by player)' },
  ],
};

const note = (field: string): Note => ({ weapon: 'Quanta', field, value: '"Held / Semi"' });

describe('firing modes (ABA-289)', () => {
  it('are each attack no other sets off, with all it sets off', () => {
    expect(modesOf(QUANTA.attacks)).toEqual([['beam'], ['cube', 'cube-explosion'], ['cube-shot']]);
  });

  it('leave out a mode one of whose attacks has a note, and the links to it', () => {
    const notes = [note('Cube Explosion.Trigger'), note('Cube (shot by player).ShotType')];
    const trimmed = withModesThatMap(QUANTA, notes, []);
    expect(trimmed.weapon.attacks).toEqual([{ id: 'beam', name: 'Beam', trigger: 'held' }]);
    expect(trimmed.leftOut).toEqual([
      'Cube (direct hit)',
      'Cube Explosion',
      'Cube (shot by player)',
    ]);
  });

  it('leave out a mode the schema refuses, by its index, and say why', () => {
    const issues = [{ path: ['attacks', 3, 'shotType'], message: 'Invalid option' }];
    const trimmed = withModesThatMap(QUANTA, [], issues);
    expect(trimmed.weapon.attacks.map(({ id }) => id)).toEqual(['beam', 'cube', 'cube-explosion']);
    expect(faultsOn(QUANTA, issues, trimmed.leftOut)).toEqual([
      { field: 'Cube (shot by player).schema.shotType', message: 'Invalid option' },
    ]);
  });

  it('keep the weapon out where its primary fire has a fault, or an attack has no place', () => {
    const unchanged = { weapon: QUANTA, leftOut: [] };
    expect(withModesThatMap(QUANTA, [note('Beam.Trigger')], [])).toEqual(unchanged);
    const unplaced = [note('Cube Explosion.Trigger'), note('Cube (shot by player).AmmoCost')];
    expect(withModesThatMap(QUANTA, unplaced, [])).toEqual(unchanged);
  });

  it('keep no weapon out for an attack with no place that an override left out', () => {
    const { attacks } = QUANTA;
    const withoutShot = { ...QUANTA, attacks: attacks.filter(({ id }) => id !== 'cube-shot') };
    const notes = [note('Cube Explosion.Trigger'), note('Cube (shot by player).AmmoCost')];
    const trimmed = withModesThatMap(withoutShot, notes, []);
    expect(trimmed.weapon.attacks.map(({ id }) => id)).toEqual(['beam']);
  });

  it('change nothing where every mode maps, or where none does', () => {
    expect(withModesThatMap(QUANTA, [note('Zoom')], [])).toEqual({ weapon: QUANTA, leftOut: [] });
    const all = ['Beam.Trigger', 'Cube (direct hit).Trigger', 'Cube (shot by player).AmmoCost'];
    expect(withModesThatMap(QUANTA, all.map(note), [])).toEqual({ weapon: QUANTA, leftOut: [] });
  });

  it('mark the notes on the attacks left out, and note each attack left out', () => {
    const notes = [note('Zoom'), note('Cube Explosion.Trigger')];
    const marked = markedLeftOut('Quanta', notes, ['Cube (direct hit)', 'Cube Explosion']);
    expect(marked.map(({ field }) => field)).toEqual([
      'Zoom',
      'leftOut.Cube Explosion.Trigger',
      'leftOut.Cube (direct hit)',
      'leftOut.Cube Explosion',
    ]);
  });
});
