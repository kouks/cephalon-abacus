import { expect, it } from 'vitest';

import { sortRows, type TableRow } from './table';

const row = (id: string, damage: number, name: string): TableRow => ({
  id,
  cells: { damage: { text: '', sortBy: damage }, name: { text: name, sortBy: name } },
});

const ROWS = [row('a', 9, 'Shot 1'), row('b', 10, 'Pulse'), row('c', 9, 'Extra hit')];

it('sorts numbers as numbers, keeping ties in order', () => {
  expect(sortRows(ROWS, { column: 'damage', direction: 'descending' }).map(({ id }) => id)).toEqual(
    ['b', 'a', 'c'],
  );
  expect(sortRows(ROWS, { column: 'damage', direction: 'ascending' }).map(({ id }) => id)).toEqual([
    'a',
    'c',
    'b',
  ]);
});

it('sorts words by their letters', () => {
  expect(sortRows(ROWS, { column: 'name', direction: 'ascending' }).map(({ id }) => id)).toEqual([
    'c',
    'b',
    'a',
  ]);
});
