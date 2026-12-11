import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';

import { must } from '@abacus/data/assert';

import { shotPanelOf } from '@/testing/breakdowns';
import { felarxMedianRun } from '@/testing/runs';

import { groupsOf } from '../pellets';
import { ShotBreakdown } from './ShotBreakdown';

const breakdown = shotPanelOf(felarxMedianRun, 5).breakdown;
const groups = groupsOf(breakdown.pellets, breakdown.nameOf);
const titleOf = (index: number) => must(groups.at(index), 'No pellets').title;

it('has a card for each kind of pellet, and shows the factors of the one picked', async () => {
  render(<ShotBreakdown {...breakdown} />);
  const cards = within(screen.getByRole('radiogroup', { name: 'Pellets that landed alike' }));
  expect(cards.getAllByRole('radio')).toHaveLength(groups.length);
  expect(screen.getByRole('heading', { name: titleOf(0) })).toBeTruthy();
  const last = cards.getAllByRole('radio').at(-1);
  if (last !== undefined) await userEvent.click(last);
  expect(screen.getByRole('heading', { name: titleOf(-1) })).toBeTruthy();
  const table = screen.getByRole('table', { name: /^The pellet’s factors/ });
  expect(within(table).getByRole('rowheader', { name: 'One pellet' })).toBeTruthy();
});

it('sums the shot up beside them, and lists the warnings', () => {
  render(<ShotBreakdown {...breakdown} warnings={['Incarnon charge is left out.']} />);
  const aside = screen.getByRole('complementary', { name: 'The shot in all' });
  expect(aside.textContent).toContain(breakdown.summary.total);
  expect(within(aside).getByRole('list', { name: 'Buffs as it fired' }).textContent).toContain(
    'Galvanized Hell',
  );
  expect(screen.getByRole('list', { name: 'Warnings' }).textContent).toBe(
    'Incarnon charge is left out.',
  );
});
