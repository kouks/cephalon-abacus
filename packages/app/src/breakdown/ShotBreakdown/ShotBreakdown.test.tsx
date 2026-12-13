import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';

import { must } from '@abacus/data/assert';

import { shotPanelOf } from '@/testing/breakdowns';
import { felarxMedianRun } from '@/testing/runs';

import { groupsOf } from '../pellets';
import { tickGroupsOf } from '../ticks';
import { ShotBreakdown } from './ShotBreakdown';

const breakdown = shotPanelOf(felarxMedianRun, 5).breakdown;
const groups = groupsOf(breakdown.pellets, breakdown.nameOf);
const titleOf = (index: number) => must(groups.at(index), 'No pellets').title;

/** The first of the run's shots, numbered from 1, whose ticks are as asked. */
const shotWhere = (hasTicks: boolean) =>
  must(
    Array.from(
      { length: 12 },
      (_, index) => shotPanelOf(felarxMedianRun, index + 1).breakdown,
    ).find(({ pellets, nameOf }) => tickGroupsOf(pellets, nameOf).length > 0 === hasTicks),
    'No such shot',
  );

const cardsIn = () =>
  within(screen.getByRole('radiogroup', { name: 'The shot’s pellets, and the ticks it set off' }));

it('has a card for each kind of pellet, and shows the factors of the one picked', async () => {
  render(<ShotBreakdown {...breakdown} />);
  const cards = cardsIn();
  const ticks = tickGroupsOf(breakdown.pellets, breakdown.nameOf);
  expect(cards.getAllByRole('radio')).toHaveLength(groups.length + ticks.length);
  expect(screen.getByRole('heading', { name: titleOf(0) })).toBeTruthy();
  const last = cards.getAllByRole('radio').at(groups.length - 1);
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

it('has a card for each DoT the shot set off, which shows its tick in place of a pellet', async () => {
  const shot = shotWhere(true);
  const [tick] = tickGroupsOf(shot.pellets, shot.nameOf);
  render(<ShotBreakdown {...shot} />);
  expect(cardsIn().getByText('Ticks')).toBeTruthy();
  await userEvent.click(
    cardsIn().getByRole('radio', { name: new RegExp(`^${must(tick, 'A tick').label},`) }),
  );
  expect(screen.getByRole('heading', { name: must(tick, 'A tick').title })).toBeTruthy();
  const table = screen.getByRole('table', { name: 'The tick’s factors' });
  expect(within(table).getByRole('rowheader', { name: /^Seed \+ 1/ })).toBeTruthy();
  expect(within(table).getByRole('rowheader', { name: 'One tick' })).toBeTruthy();
  expect(within(table).queryByRole('columnheader', { name: 'All' })).toBeNull();
});

it('has no Ticks where the shot set off no DoT', () => {
  const shot = shotWhere(false);
  render(<ShotBreakdown {...shot} />);
  expect(cardsIn().queryByText('Ticks')).toBeNull();
  expect(cardsIn().getAllByRole('radio')).toHaveLength(groupsOf(shot.pellets, shot.nameOf).length);
});
