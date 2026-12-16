import { describe, expect, it } from 'vitest';

import { formAttacksOf } from '../overrides';
import type { Note } from '../read';
import { notesFor } from '../read';
import { withGunCO } from './attacks';
import type { CatalogRow } from './catalog';

const WEAPON = {
  name: 'Felarx',
  attacks: [
    { id: 'normal', name: 'Normal Attack' },
    { id: 'charged', name: 'Charged Shot' },
    { id: 'explosion', name: 'Explosion', flags: ['isAoE'] },
  ],
  incarnon: { attacks: [{ id: 'incarnon-form', name: 'Incarnon Form' }] },
};

const row = (attack: string, mode: CatalogRow['mode'], kind?: string): CatalogRow => ({
  weapons: ['Felarx'],
  attack,
  mode,
  ...(kind === undefined ? {} : { kind }),
});

/** Each attack's mode once the rows are on, and the notes they leave. */
const applied = (rows: readonly CatalogRow[]) => {
  const notes: Note[] = [];
  const weapon = withGunCO(WEAPON, rows, notesFor('Felarx', notes));
  const modes = [...weapon.attacks, ...formAttacksOf(weapon)].map((attack) => [
    attack['id'],
    attack['gunCOMode'],
  ]);
  return { modes: Object.fromEntries(modes) as Record<string, unknown>, notes };
};

describe('the catalog on a weapon’s attacks (ABA-261)', () => {
  it('finds an attack by its name, or the wiki data’s name for it', () => {
    const { modes } = applied([
      row('Main-fire', 'multiplicative'),
      row('Charged Attack', { partial: 0.5 }),
    ]);
    expect(modes).toMatchObject({ normal: 'multiplicative', charged: { partial: 0.5 } });
  });

  it('finds the one attack of its kind, where it names it otherwise', () => {
    const { modes } = applied([row('Radial Blast', 'none', 'AoE')]);
    expect(modes).toMatchObject({ normal: undefined, explosion: 'none' });
  });

  it('finds a form’s attack among the form’s', () => {
    const { modes } = applied([row('Incarnon Mode', 'multiplicative')]);
    expect(modes).toMatchObject({ normal: undefined, 'incarnon-form': 'multiplicative' });
  });

  it('leaves the rest, and notes a row it can’t place or can’t read', () => {
    const rows = [
      row('Alt-fire', 'multiplicative', 'Projectile'),
      row('Heavy Attack Wave 1', { problem: 'Multiplying at 20%' }),
    ];
    const { modes, notes } = applied(rows);
    expect(Object.values(modes)).toEqual([undefined, undefined, undefined, undefined]);
    expect(notes.map(({ value }) => JSON.parse(value) as unknown)).toEqual([
      'Alt-fire: no attack matches',
      'Heavy Attack Wave 1: Multiplying at 20%',
    ]);
  });

  it('gives a heavy attack’s later hits its first’s row, by the page’s name for it (ABA-471)', () => {
    const attacks = [
      { id: 'heavy', name: 'Heavy Attack' },
      { id: 'heavy-second-hit', name: 'Heavy Attack Second Hit' },
      { id: 'second-heavy', name: 'Second Heavy Attack' },
    ];
    const rows = [row('Heavy Attack Projectile', { partial: 0.25 })];
    const weapon = withGunCO({ name: 'Felarx', attacks }, rows, notesFor('Felarx', []));
    expect(weapon.attacks.map((attack) => attack['gunCOMode'])).toEqual([
      { partial: 0.25 },
      { partial: 0.25 },
      undefined,
    ]);
  });

  it('leaves a weapon the catalog doesn’t name alone', () => {
    const notes: Note[] = [];
    const rows = [{ ...row('Normal Attack', 'none'), weapons: ['Hek'] }];
    expect(withGunCO(WEAPON, rows, notesFor('Felarx', notes))).toEqual(WEAPON);
    expect(notes).toEqual([]);
  });
});
