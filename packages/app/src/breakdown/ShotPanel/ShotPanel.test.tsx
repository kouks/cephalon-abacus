import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { must } from '@abacus/data/assert';
import type { Scenario } from '@abacus/data/schema/scenario';

import { simulateNow } from '@/engine/evaluateNow';
import { formatDamage } from '@/format/numbers';
import { picksOf } from '@/sample/picks';
import { dealtBy, shotsOf } from '@/sample/shots';
import { library } from '@/testing/library';

import { factorWords, formatFactor } from '../factors';
import { ShotPanel } from './ShotPanel';

/** T-55's scenario (tests/golden/T-55-status-damage-and-the-one.json), fought in full. */
const T55: Scenario = {
  build: {
    weaponId: 'arca-plasmor',
    modules: [
      { moduleId: 'contagious-spread', rank: 5 },
      { moduleId: 'toxic-barrage', rank: 3 },
    ],
    conditionals: { all: 'off', overrides: [] },
    elementOrder: [],
  },
  enemy: { id: 'crewman', level: 100, steelPath: false, modifiers: [] },
  aim: { head: 0, body: 1 },
  distance: 5,
  duration: 1,
  mode: 'montecarlo',
  run: 0,
};

const fight = simulateNow(T55, library);
const shot = must(shotsOf(fight.trace)[0], 'No shot');
const panelOf = () =>
  must(
    picksOf({
      fight,
      library,
      window: undefined,
      picked: { graph: 'g', bar: '', shot: 1 },
      onPick: vi.fn(),
    })('g').panel,
    'No panel',
  );

it('shows a golden fixture’s shot pellet by pellet, adding up to what the trace dealt', () => {
  render(<ShotPanel {...panelOf()} />);
  const region = screen.getByRole('region', { name: 'Shot 1' });
  const total = shot.hits.reduce((sum, hit) => sum + dealtBy(hit), 0);
  expect(within(region).getByText(formatDamage(total), { selector: 'strong' })).toBeTruthy();
  const table = within(region).getByRole('table', { name: 'Pellets of shot 1' });
  expect(within(table).getAllByRole('columnheader')).toHaveLength(shot.hits.length + 1);
});

it('opens every factor of the shot, each one its first pellet’s trace has', async () => {
  render(<ShotPanel {...panelOf()} />);
  await userEvent.click(screen.getByRole('button', { name: 'Every factor of this shot' }));
  const dialog = screen.getByRole('dialog', { name: 'Shot 1' });
  const factors = must(shot.hits[0], 'No pellet').factors;
  const rows = within(dialog)
    .getAllByRole('table', { name: 'Factors of its first pellet', hidden: true })
    .flatMap((table) => within(table).getAllByRole('row', { hidden: true }).slice(1))
    .map((row) =>
      within(row)
        .getAllByRole('cell', { hidden: true })
        .map(({ textContent }) => textContent),
    );
  expect(rows.length).toBeGreaterThan(0);
  for (const [name, , value] of rows) {
    expect(
      factors.some((factor) => factorWords(factor.name) === name && formatFactor(factor) === value),
    ).toBe(true);
  }
});
