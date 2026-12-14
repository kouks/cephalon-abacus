import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { must } from '@abacus/data/assert';
import type { Scenario } from '@abacus/data/schema/scenario';

import { GUN_WORDS } from '@/format/attackWords';
import { simulateNow } from '@/engine/evaluateNow';
import { formatDamage, formatPartial } from '@/format/numbers';
import { picksOf } from '@/sample/picks';
import { dealtBy, shotsOf } from '@/sample/shots';
import { libraryNameOf } from '@/testing/breakdowns';
import { library } from '@/testing/library';

import { factorWords } from '../factors';
import { groupsOf } from '../pellets';
import { totalOf } from '../shot';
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
      words: GUN_WORDS,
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

it('opens every factor of the shot, each one its pellets’ trace has, in a row or at 1x', async () => {
  render(<ShotPanel {...panelOf()} />);
  await userEvent.click(screen.getByRole('button', { name: 'Every factor of this shot' }));
  const dialog = screen.getByRole('dialog', { name: 'Shot 1' });
  expect(within(dialog).getByText(panelOf().where)).toBeTruthy();
  expect(within(dialog).getByRole('button', { name: 'Shot 2', hidden: true })).toBeTruthy();
  const group = must(
    groupsOf(shot.hits, { nameOf: libraryNameOf, words: GUN_WORDS })[0],
    'No pellets',
  );
  const hit = must(group.hits[0], 'No pellet');
  const table = within(dialog).getByRole('table', { name: /^The pellet’s factors/, hidden: true });
  const rows = within(table)
    .getAllByRole('rowheader', { hidden: true })
    .map(({ textContent }) => textContent);
  const ones = within(dialog).queryByText(/more at 1x/)?.parentElement?.textContent ?? '';
  for (const { name } of hit.factors) {
    expect(rows.includes(factorWords(name)) || ones.includes(factorWords(name))).toBe(true);
  }
  const one = within(table).getByRole('row', { name: /^One pellet/, hidden: true });
  expect(one.textContent).toContain(formatPartial(totalOf(hit)));
});
