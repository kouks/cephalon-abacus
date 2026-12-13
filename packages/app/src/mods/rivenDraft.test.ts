import { expect, it } from 'vitest';

import { library, weaponOf } from '@/testing/library';

import {
  draftReadingOf,
  type RivenDraft,
  rivenOfDraft,
  SPLICED_OPTIONS,
  STAT_OPTIONS,
  unitOf,
} from './rivenDraft';

const somaPrime = weaponOf('soma-prime');
const made = (draft: RivenDraft) =>
  rivenOfDraft(draft, somaPrime, draftReadingOf(draft, somaPrime, library.rivens));

const draft: RivenDraft = {
  name: 'Soma Critatis',
  rank: 8,
  drain: 18,
  polarity: 'madurai',
  stats: [{ stat: 'critChance', value: 1.5 }, { stat: 'grineer', value: 1.3 }, {}, {}, {}],
};

it('makes a riven for the weapon from what its fields hold', () => {
  const riven = made(draft);
  if (!riven.ok) throw new Error(riven.problems.join('\n'));
  expect(riven.module).toMatchObject({
    id: 'user:soma-critatis',
    compat: { slots: ['primary'], classes: ['rifle'] },
    drain: 10,
    description: ['+150% Critical Chance', 'x1.3 Damage to Grineer'],
  });
});

it('says what it still needs', () => {
  const riven = made({ ...draft, name: ' ', stats: [{ stat: 'multishot' }] });
  expect(riven.ok ? [] : riven.problems).toEqual([
    'Name the riven, or give it two stats',
    'Multishot needs its value',
  ]);
});

it('names a riven its stats’ rolls give, after its weapon without “Prime”, unless typed', () => {
  const riven = made({ ...draft, name: '' });
  expect(riven.ok && riven.module.name).toBe('Soma Critacon');
});

it('reads each typed stat by its place: what it rolls, and whether it is a negative', () => {
  const stats = [
    { stat: 'critChance', value: 1.8 },
    {},
    { stat: 'zoom', value: -0.3 },
    { stat: 'multishot', value: 1.1 },
    {},
  ] as const;
  const reading = draftReadingOf({ ...draft, stats }, somaPrime, library.rivens);
  expect([...reading.stats.keys()]).toEqual([0, 2, 3]);
  expect(reading.stats.get(2)?.isCurse).toBe(true);
  expect(reading.stats.get(0)?.range).toEqual({ least: 200.5, most: 245 });
});

it('keeps spliced traits apart, and shows each stat in its own unit', () => {
  expect(STAT_OPTIONS.map(({ id }) => id)).not.toContain('viral');
  expect(SPLICED_OPTIONS.map(({ id }) => id)).toContain('viral');
  expect([unitOf('damage'), unitOf('corpus'), unitOf('range'), unitOf('initialCombo')]).toEqual([
    'percent',
    'multiplier',
    'metre',
    'count',
  ]);
});
