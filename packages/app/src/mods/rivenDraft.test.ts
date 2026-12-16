import { expect, it } from 'vitest';

import { rivenKindOf } from '@abacus/data/riven/rivenReading';

import { library, weaponOf } from '@/testing/library';

import {
  cardOf,
  draftReadingOf,
  EMPTY_DRAFT,
  NEGATIVE_IDS,
  POSITIVE_IDS,
  type RivenDraft,
  rivenOfDraft,
  signedOf,
  unitOf,
} from './rivenDraft';

const somaPrime = weaponOf('soma-prime');
const reading = (draft: RivenDraft) => draftReadingOf(draft, somaPrime, library.rivens);
const made = (draft: RivenDraft) => rivenOfDraft(draft, somaPrime, reading(draft));

const draft: RivenDraft = {
  positives: [
    { stat: 'critChance', value: 1.5 },
    { stat: 'grineer', value: 1.3 },
  ],
  negative: {},
  polarity: 'madurai',
};

it('makes a riven at max rank for the weapon, named by its rolls after the weapon without “Prime”', () => {
  const riven = made(draft);
  if (!riven.ok) throw new Error(riven.problems.join('\n'));
  expect(riven.module).toMatchObject({
    id: expect.stringMatching(/^user:riven-[0-9a-f]{8}$/) as unknown,
    name: 'Soma Critacon',
    compat: { slots: ['primary'], classes: ['rifle'] },
    drain: 10,
    polarity: 'madurai',
    description: ['+150% Critical Chance', 'x1.3 Damage to Grineer'],
  });
});

it('says what it still needs', () => {
  const riven = made({ positives: [{ stat: 'multishot' }, {}], negative: {} });
  expect(riven.ok ? [] : riven.problems).toEqual([
    'Give it two positives',
    'Multishot needs its value',
  ]);
});

it('reads each stat by its place, the positives first, then the negative', () => {
  const stats = reading({
    positives: [{ stat: 'critChance', value: 1.8 }, { stat: 'multishot', value: 1.1 }, {}],
    negative: { stat: 'zoom', value: -0.3 },
  }).stats;
  expect([...stats.keys()]).toEqual([0, 1, 3]);
  expect(stats.get(3)?.isCurse).toBe(true);
  expect(stats.get(0)?.range).toEqual({ least: 200.5, most: 245 });
});

it('signs a value as its side shows it, however it was typed', () => {
  const side = (isNegative: boolean) => ({
    isNegative,
    kind: rivenKindOf(somaPrime),
    traits: library.rivens,
  });
  expect(signedOf('toxin', 0.5, side(true))).toBe(-0.5);
  expect(signedOf('toxin', -0.5, side(false))).toBe(0.5);
  expect(signedOf('recoil', -0.5, side(true))).toBe(0.5);
  expect(signedOf('recoil', -0.5, side(false))).toBe(-0.5);
  expect(signedOf('grineer', 1.12, side(true))).toBeCloseTo(0.88);
});

it('shows a card from the start, bare till its stats make a riven', () => {
  expect(cardOf(EMPTY_DRAFT, somaPrime, reading(EMPTY_DRAFT))).toMatchObject({
    name: 'Soma Riven',
    description: [],
  });
  const one = { ...EMPTY_DRAFT, positives: [{ stat: 'damage', value: 1 } as const, {}] };
  expect(cardOf(one, somaPrime, reading(one))?.description).toEqual(['+100% Damage']);
});

it('offers spliced traits as positives alone, and shows each stat in its own unit', () => {
  expect(POSITIVE_IDS).toContain('viral');
  expect(NEGATIVE_IDS).not.toContain('viral');
  expect(NEGATIVE_IDS).toContain('toxin');
  expect([unitOf('damage'), unitOf('corpus'), unitOf('range'), unitOf('initialCombo')]).toEqual([
    'percent',
    'multiplier',
    'metre',
    'count',
  ]);
});
