import { describe, expect, it } from 'vitest';

import type { RollOptions } from '#data/riven/rivenRolls.ts';
import { rivenNameOf, rivenRange, rollOf } from '#data/riven/rivenRolls.ts';
import type { RivenStatId } from '#data/riven/rivenStats.ts';
import { RIVEN_STAT_IDS } from '#data/riven/rivenStats.ts';

import { loadRealLibrary } from './loadRealLibrary.ts';

const { rivens } = loadRealLibrary();
const trait = (id: RivenStatId) => {
  const found = rivens.get(id);
  if (found === undefined) throw new Error(`No riven stat ${id}`);
  return found;
};

const rifle31: RollOptions = { kind: 'rifle', counts: { positives: 3, negatives: 1 } };

describe('the riven stats, from the wiki’s Riven Mods page at its pinned revision (ABA-342)', () => {
  it('has every stat RIVEN_STATS has', () => {
    expect([...rivens.keys()].sort()).toEqual([...RIVEN_STAT_IDS].sort());
  });

  it('a rifle with 3 positives and a negative rolls Critical Damage from 121.5 to 148.5%', () => {
    expect(rivenRange(trait('critDamage'), rifle31)).toEqual({ least: 121.5, most: 148.5 });
  });

  it('a rifle with 3 positives and a negative rolls Damage from 167.1 to 204.2%', () => {
    expect(rivenRange(trait('damage'), rifle31)).toEqual({ least: 167.1, most: 204.2 });
  });

  it('Boltor Sati-critaata: Multishot highest, Critical Chance second, Damage lowest', () => {
    const rolled = (id: RivenStatId, roll: number) => ({ trait: trait(id), roll });
    const positives = [rolled('damage', 0.92), rolled('multishot', 1.08), rolled('critChance', 1)];
    expect(rivenNameOf(positives)).toBe('Sati-critaata');
  });

  it('Damage and Critical Damage: Visitis where Damage rolled higher, Acriata where it didn’t', () => {
    const options = { kind: 'rifle', counts: { positives: 2, negatives: 1 } } as const;
    const rolled = (id: RivenStatId, shown: number) => ({
      trait: trait(id),
      roll: rollOf(trait(id), options, shown) ?? 0,
    });
    const damage = rivenRange(trait('damage'), options);
    const critDamage = rivenRange(trait('critDamage'), options);
    expect([damage, critDamage]).toEqual([
      { least: 220.5, most: 269.5 },
      { least: 160.4, most: 196 },
    ]);
    expect(rivenNameOf([rolled('damage', 260), rolled('critDamage', 170)])).toBe('Visitis');
    expect(rivenNameOf([rolled('damage', 230), rolled('critDamage', 190)])).toBe('Acriata');
  });
});
