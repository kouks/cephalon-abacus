import { render, screen, within } from '@testing-library/react';
import { expect, it } from 'vitest';

import { libraryNameOf } from '@/testing/breakdowns';
import { felarx } from '@/testing/fight';

import { factorWords, formatFactor } from '../factors';
import { FactorList } from './FactorList';

const [pellet] = felarx.fight.trace;
const [tick] = felarx.fight.ticks;

/** Every row of both tables, the folded one too, as its cells' text. */
const rowsShown = () =>
  screen
    .getAllByRole('table', { hidden: true })
    .flatMap((table) => within(table).getAllByRole('row', { hidden: true }).slice(1))
    .map((row) =>
      within(row)
        .getAllByRole('cell', { hidden: true })
        .map(({ textContent }) => textContent),
    );

it.each([
  ['a pellet', pellet?.factors ?? []],
  ['a tick', tick?.factors ?? []],
])('shows each factor of %s the trace has, and nothing else', (_, factors) => {
  render(<FactorList caption="Factors" factors={factors} nameOf={libraryNameOf} />);
  const rows = rowsShown();
  expect(factors.length).toBeGreaterThan(0);
  expect(rows).toHaveLength(factors.length);
  for (const [name, , value] of rows) {
    expect(
      factors.some((factor) => factorWords(factor.name) === name && formatFactor(factor) === value),
    ).toBe(true);
  }
});

it('folds the factors at 1x away, and shows the rest', () => {
  render(<FactorList caption="Factors" factors={pellet?.factors ?? []} nameOf={libraryNameOf} />);
  const shown = within(screen.getByRole('table', { name: 'Factors' }))
    .getAllByRole('row')
    .slice(1)
    .map((row) =>
      within(row)
        .getAllByRole('cell')
        .map(({ textContent }) => textContent),
    );
  expect(shown.map(([, , value]) => value)).not.toContain('1x');
  expect(shown.map(([name]) => name)).toEqual(expect.arrayContaining(['Base damage', 'Body part']));
  expect(screen.getByRole('button', { name: /factors at 1x/ })).toBeTruthy();
});
