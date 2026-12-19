import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';

import { must } from '@abacus/data/assert';
import type { SimulationResult } from '@abacus/engine';

import { enemiesOf } from '@/sample/enemies';
import { groupExpected, groupMedianRun } from '@/testing/groupRuns';
import { library } from '@/testing/library';

import { EnemiesView } from './EnemiesView';

const of = (fight: SimulationResult) => must(enemiesOf(fight, library), 'It fought a group');

const every = () => within(screen.getByRole('grid', { name: 'Every enemy' }));
const picked = () =>
  every()
    .queryAllByRole('row', { selected: true })
    .map((row) => within(row).getByRole('rowheader').textContent);
const legend = () => screen.getByRole('list', { name: 'On the map' }).textContent;

it('picks an enemy in the map and the table, by a press on its row or on its mark', async () => {
  const { rerender } = render(<EnemiesView enemies={of(groupMedianRun)} run="Run 1" />);
  expect(screen.getByText('Run 1’s own, from its seed')).toBeTruthy();
  expect(picked()).toEqual([]);
  expect(legend()).not.toContain('Picked');
  await userEvent.click(every().getByRole('row', { name: /Lancer 3/ }));
  expect(picked()).toEqual(['Lancer 3']);
  expect(legend()).toContain('Picked');
  const map = within(screen.getByRole('region', { name: 'Layout' }));
  await userEvent.click(map.getByText('1'));
  expect(picked()).toEqual(['Heavy Gunner Eximus 1']);
  // Another run starts with none picked.
  rerender(<EnemiesView enemies={of(groupExpected)} />);
  expect(picked()).toEqual([]);
  expect(screen.queryByText(/from its seed/)).toBeNull();
});

it('adds its kinds up, and says it is of the whole run where the others show a window', () => {
  const { rerender } = render(<EnemiesView enemies={of(groupMedianRun)} />);
  const kinds = within(screen.getByRole('table', { name: 'By kind' }));
  expect(kinds.getByRole('row', { name: /^Total/ }).textContent).toBe('Total17 of 181118,4667,243');
  expect(screen.getByText('In the order they died · 11 targeted · 7 died of splash')).toBeTruthy();
  rerender(<EnemiesView enemies={of(groupMedianRun)} hasWindow />);
  expect(screen.getByText(/^The whole run · In the order they died/)).toBeTruthy();
});

it('sorts the enemies by any column, those without a value last', async () => {
  render(<EnemiesView enemies={of(groupMedianRun)} />);
  const names = () =>
    every()
      .getAllByRole('rowheader')
      .map(({ textContent }) => textContent);
  expect(names().at(-1)).toBe('Lancer 11');
  await userEvent.click(every().getByRole('columnheader', { name: /Time to kill/ }));
  expect(names().at(-1)).toBe('Lancer 11');
  await userEvent.click(every().getByRole('columnheader', { name: /Distance/ }));
  expect(names()[0]).toBe('Bombard 1');
});
