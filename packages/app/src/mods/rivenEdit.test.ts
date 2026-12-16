import { describe, expect, it } from 'vitest';

import { rivenKindOf } from '@abacus/data/riven/rivenReading';
import type { RivenStatId } from '@abacus/data/riven/rivenStats';
import type { Weapon } from '@abacus/data/schema/weapon';

import { library, weaponOf } from '@/testing/library';

import { weaponOfRiven } from './keptRivens';
import {
  draftReadingOf,
  fieldValueOf,
  NEGATIVE_IDS,
  POSITIVE_IDS,
  type RivenDraft,
  rivenOfDraft,
  signedOf,
  unitOf,
} from './rivenDraft';
import { draftOfKept } from './rivenText';

const traits = library.rivens;

/** A rifle or a melee weapon, whichever rolls the stat: every stat is one's or the other's. */
const weaponFor = (stat: RivenStatId) =>
  weaponOf(traits.get(stat)?.coefficients.rifle === undefined ? 'gram-prime' : 'soma-prime');

/** A value of the stat's own, as its card shows it: 11.3%, x1.02, 1.2 m, 3. */
const shownFor = (stat: RivenStatId, at: number) => {
  const unit = unitOf(stat);
  if (unit === 'multiplier') return 1 + (at + 1) / 100;
  if (unit === 'count') return at + 1;
  return unit === 'percent' ? Number((10 + at * 1.3).toFixed(1)) : 1 + at / 10;
};

/** The stat's value, as its field holds it, signed for its side. */
const valueOf = (stat: RivenStatId, weapon: Weapon, isNegative: boolean) => {
  const shown = shownFor(stat, POSITIVE_IDS.indexOf(stat));
  const side = { kind: rivenKindOf(weapon), traits, isNegative };
  return signedOf(stat, fieldValueOf(stat, shown), side);
};

const made = (draft: RivenDraft, weapon: Weapon) => {
  const riven = rivenOfDraft(draft, weapon, draftReadingOf(draft, weapon, traits));
  if (!riven.ok) throw new Error(riven.problems.join('\n'));
  return riven.module;
};

/** The riven made, edited: its weapon found, its form filled from it, and made again. */
const edited = (draft: RivenDraft, weapon: Weapon) => {
  const riven = made(draft, weapon);
  const found = weaponOfRiven(library.weapons.values(), riven);
  if (found === undefined) throw new Error(`No weapon for ${riven.name}`);
  const filled = draftOfKept(riven, { kind: rivenKindOf(found), traits });
  return { riven, found, filled, again: made(filled, found) };
};

/** A stat with no word in a name is only ever a negative: Chance to Gain Combo Count. */
const NAMED = POSITIVE_IDS.filter((stat) => {
  const trait = traits.get(stat);
  return trait?.prefix !== undefined || trait?.suffix !== undefined;
});

const other = (stat: RivenStatId): RivenStatId => (stat === 'damage' ? 'critDamage' : 'damage');

const expectSame = (draft: RivenDraft, weapon: Weapon) => {
  const { riven, filled, again } = edited(draft, weapon);
  expect(filled).toEqual(draft);
  expect(again.id).toBe(riven.id);
  expect(again.name).toBe(riven.name);
};

describe('a kept riven in the form that edits it (ABA-510)', () => {
  it.each(NAMED)('keeps %s as a positive, its value, sign and polarity', (stat) => {
    const weapon = weaponFor(stat);
    const positives = [
      { stat, value: valueOf(stat, weapon, false) },
      { stat: other(stat), value: 1.5 },
    ];
    expectSame({ positives, polarity: 'madurai' }, weapon);
  });

  it.each(NEGATIVE_IDS)('keeps %s as the negative, its value and sign', (stat) => {
    const weapon = weaponFor(stat);
    const twoMore = ['critDamage', 'damage', 'statusChance'].filter((each) => each !== stat);
    const positives = twoMore
      .slice(0, 2)
      .map((each) => ({ stat: each as RivenStatId, value: 1.2 }));
    expectSame({ positives, negative: { stat, value: valueOf(stat, weapon, true) } }, weapon);
  });

  it('reads a negative multiplier as x0.88, and three positives', () => {
    const draft: RivenDraft = {
      positives: [
        { stat: 'multishot', value: 1.367 },
        { stat: 'toxin', value: 1.101 },
        { stat: 'critChance', value: 0.9 },
      ],
      negative: { stat: 'grineer', value: 0.88 },
      polarity: 'naramon',
    };
    expectSame(draft, weaponOf('felarx'));
    expect(made(draft, weaponOf('felarx')).description).toContain('x0.88 Damage to Grineer');
  });

  it('finds a variant’s weapon by its name, not its family’s first', () => {
    const draft: RivenDraft = {
      positives: [
        { stat: 'critChance', value: 1.5 },
        { stat: 'multishot', value: 0.9 },
      ],
    };
    for (const id of ['braton', 'braton-vandal']) {
      const { riven, found } = edited(draft, weaponOf(id));
      expect(found.id).toBe(id);
      expect(riven.name.startsWith(found.name)).toBe(true);
    }
    expect(edited(draft, weaponOf('braton-prime')).riven.name).toMatch(/^Braton [A-Z][a-z-]+$/);
  });

  it('finds no weapon for a riven of one the library lacks', () => {
    const riven = made(
      {
        positives: [
          { stat: 'damage', value: 1 },
          { stat: 'critDamage', value: 1 },
        ],
      },
      weaponOf('felarx'),
    );
    expect(
      weaponOfRiven(library.weapons.values(), { ...riven, name: 'Nonexistent Critatis' }),
    ).toBeUndefined();
  });
});
