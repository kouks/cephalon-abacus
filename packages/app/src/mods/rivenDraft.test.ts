import { expect, it } from 'vitest';

import { weaponOf } from '@/testing/library';

import { type RivenDraft, rivenOfDraft, SPLICED_OPTIONS, STAT_OPTIONS, unitOf } from './rivenDraft';

const draft: RivenDraft = {
  name: 'Soma Critatis',
  rank: 8,
  drain: 18,
  polarity: 'madurai',
  stats: [{ stat: 'critChance', value: 1.5 }, { stat: 'grineer', value: 1.3 }, {}, {}, {}],
};

it('makes a riven for the weapon from what its fields hold', () => {
  const made = rivenOfDraft(draft, weaponOf('soma-prime'));
  if (!made.ok) throw new Error(made.problems.join('\n'));
  expect(made.module).toMatchObject({
    id: 'user:soma-critatis',
    compat: { slots: ['primary'], classes: ['rifle'] },
    drain: 10,
    description: ['+150% Critical Chance', 'x1.3 Damage to Grineer'],
  });
});

it('says what it still needs', () => {
  const made = rivenOfDraft(
    { ...draft, name: ' ', stats: [{ stat: 'multishot' }] },
    weaponOf('soma-prime'),
  );
  expect(made.ok ? [] : made.problems).toEqual(['Name the riven', 'Multishot needs its value']);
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
