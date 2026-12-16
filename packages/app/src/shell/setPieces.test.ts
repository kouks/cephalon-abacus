import { expect, it } from 'vitest';

import { must } from '@abacus/data/assert';

import { library } from '@/testing/library';

import { piecesSummaryOf, warframeSetsOf, wearing, wornOf } from './setPieces';

const sets = warframeSetsOf(library);
const vigilante = must(
  sets.find(({ id }) => id === 'vigilante'),
  'The Vigilante set',
);

it('lists the sets with Warframe pieces whose bonus reaches the weapon, by name (ABA-531)', () => {
  expect(sets.map(({ id, pieces }) => [id, pieces.length])).toEqual([
    ['gladiator', 3],
    ['nira', 2],
    ['synth', 1],
    ['vigilante', 2],
  ]);
});

it('wears a set’s first pieces, keeping the other sets’, and counts them', () => {
  const aegis = { moduleId: 'gladiator-aegis' };
  const worn = wearing([aegis], vigilante, 2);
  expect(worn).toEqual([aegis, { moduleId: 'vigilante-pursuit' }, { moduleId: 'vigilante-vigor' }]);
  expect(wornOf(worn, vigilante)).toBe(2);
  expect(wearing(worn, vigilante, 0)).toEqual([aegis]);
  expect(piecesSummaryOf(worn, library)).toEqual(['Gladiator Set ×1', 'Vigilante Set ×2']);
});
