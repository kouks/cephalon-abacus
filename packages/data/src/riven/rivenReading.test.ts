import { describe, expect, it } from 'vitest';

import type { RivenTrait } from '@/schema/rivenTrait';

import { rivenKindOf, rivenReadingOf } from './rivenReading';

const trait = (id: RivenTrait['id'], prefix: string, suffix: string): RivenTrait => ({
  id,
  name: id,
  source: 'https://wiki.warframe.com/w/Riven_Mods',
  gameVersion: '44.1.4.1',
  prefix,
  suffix,
  coefficients: { rifle: 0.01 },
});

const multishot = trait('multishot', 'Sati', 'Tis');
const damage = trait('damage', 'Visi', 'Ata');
const critChance = trait('critChance', 'Crita', 'Cron');
const recoil = { ...trait('recoil', 'Zeti', 'Mag'), coefficients: { rifle: -0.01 } };
const rifle = { kind: 'rifle', rank: 8 } as const;

describe('rivenReadingOf', () => {
  it('reads a value of the sign its stat doesn’t roll as a negative, and leaves it out of the name', () => {
    const { stats, name } = rivenReadingOf(
      [
        { trait: multishot, shown: 140 },
        { trait: damage, shown: 125 },
        { trait: critChance, shown: -50 },
      ],
      rifle,
    );
    expect(stats.map(({ isCurse }) => isCurse)).toEqual([false, false, true]);
    expect(stats.map(({ range }) => range)).toEqual([
      { least: 120.3, most: 147 },
      { least: 120.3, most: 147 },
      { least: -58.8, most: -48.1 },
    ]);
    expect(name).toBe('Satiata');
  });

  it('reads −5% Recoil as a positive, since its stat rolls below nothing', () => {
    const { stats } = rivenReadingOf(
      [
        { trait: recoil, shown: -100 },
        { trait: damage, shown: 100 },
      ],
      rifle,
    );
    expect(stats.map(({ isCurse }) => isCurse)).toEqual([false, false]);
  });

  it('names three positives Prefix-coresuffix, the highest roll first', () => {
    const stats = [
      { trait: damage, shown: 85 },
      { trait: multishot, shown: 95 },
      { trait: critChance, shown: 90 },
    ];
    expect(rivenReadingOf(stats, rifle).name).toBe('Sati-critaata');
  });

  it('has no range for a stat the kind can’t roll, nor a name for a single stat', () => {
    const { stats, name } = rivenReadingOf([{ trait: damage, shown: 90 }], {
      kind: 'melee',
      rank: 8,
    });
    expect(stats).toEqual([{ isCurse: false, range: undefined }]);
    expect(name).toBeUndefined();
  });
});

describe('rivenKindOf', () => {
  it.each([
    { slot: 'primary', class: ['shotgun'], kind: 'shotgun' },
    { slot: 'primary', class: ['bow'], kind: 'rifle' },
    { slot: 'secondary', class: ['shotgun-sidearm'], kind: 'pistol' },
    { slot: 'archgun', class: ['rifle'], kind: 'archgun' },
    { slot: 'melee', class: ['heavy-blade'], kind: 'melee' },
    { slot: 'archmelee', class: [], kind: undefined },
  ] as const)('a $slot of $class takes a $kind riven', ({ kind, ...of }) => {
    expect(rivenKindOf(of)).toBe(kind);
  });
});
