import { expect, it } from 'vitest';

import { library } from '@/testing/library';

import { enemyOptions, factionOptions } from './target';

it('lists each faction with an enemy, and how many it has', () => {
  const factions = factionOptions(library);
  expect(factions[0]).toEqual({ id: 'grineer', label: 'Grineer', badge: '231' });
  expect(factions.find(({ id }) => id === 'narmer')).toBeUndefined();
});

it("lists a faction's enemies by name, an Eximus and a boss with a badge", () => {
  const grineer = enemyOptions(library, 'grineer');
  expect(grineer.find(({ id }) => id === 'lancer')?.badge).toBeUndefined();
  expect(grineer.find(({ id }) => id === 'heavy-gunner-eximus')?.badge).toBe('Eximus');
  expect(grineer.some(({ badge }) => badge === 'Boss')).toBe(true);
  expect(grineer.map(({ label }) => label)).toEqual(
    grineer.map(({ label }) => label).toSorted((a, b) => a.localeCompare(b)),
  );
});
