import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { must } from '@abacus/data/assert';

import { simulateNow } from '@/engine/evaluateNow';
import { formatShare, formatStat } from '@/format/numbers';
import { felarxFight } from '@/testing/fight';
import {
  groupExpected,
  groupExpectedFight,
  groupMedianRun,
  groupRuns,
  groupRunsFight,
} from '@/testing/groupRuns';
import { library } from '@/testing/library';

import { RunsSection } from './RunsSection';

const drawn = { ...felarxFight, runs: 20 };
const fight = simulateNow(drawn, library);
const spread = must(fight.spread, 'Monte Carlo has a spread');
const median = spread.picks.median;
const runFight = simulateNow({ ...drawn, run: median }, library);

const renderRuns = (props: { runFight?: typeof runFight } = {}) => {
  const onPick = vi.fn<(run: number) => void>();
  render(
    <RunsSection
      library={library}
      scenario={drawn}
      fight={fight}
      run={median}
      onPick={onPick}
      {...props}
    />,
  );
  return onPick;
};

it('picks a run of the fastest bar by keyboard', async () => {
  const onPick = renderRuns({ runFight });
  const times = spread.each.flatMap(({ timeToKill }) => timeToKill ?? []);
  const fastest = Math.min(...times);
  const width = (Math.max(...times) - fastest) / 24;
  await userEvent.click(
    screen.getByRole('slider', { name: 'Runs by time to kill, fastest first' }),
  );
  await userEvent.keyboard('{Home}');
  const run = must(onPick.mock.lastCall?.[0], 'a bar picked a run');
  expect(spread.each[run]?.timeToKill).toBeLessThanOrEqual(fastest + width);
});

it('picks a run from the runs as a table', async () => {
  const onPick = renderRuns();
  await userEvent.click(screen.getByRole('button', { name: 'Runs as a table' }));
  const runs = screen.getByRole('grid', { name: 'Runs' });
  const other = median === 2 ? 3 : 2;
  await userEvent.click(within(runs).getByRole('rowheader', { name: `Run ${String(other + 1)}` }));
  expect(onPick).toHaveBeenLastCalledWith(other);
});

it('shows all runs beside the run picked, a dash until it is fought again', () => {
  const name = `Run ${String(median + 1)}`;
  const { unmount } = render(
    <RunsSection library={library} scenario={drawn} fight={fight} run={median} />,
  );
  const waiting = screen.getByRole('table', { name: 'Damage by source' });
  expect(within(waiting).getByRole('columnheader', { name })).toBeTruthy();
  expect(within(waiting).getByRole('row', { name: /^Direct hits/ }).textContent).toContain('—');
  unmount();
  renderRuns({ runFight });
  const sources = screen.getByRole('table', { name: 'Damage by source' });
  expect(within(sources).getByRole('row', { name: /^Direct hits/ }).textContent).toMatch(
    /^Direct hits[\d.]+%[\d.]+%$/,
  );
  expect(screen.getByRole('table', { name: 'Hits by crit tier' }).textContent).toMatch(/White/);
  expect(screen.getByRole('table', { name: 'Uptime' }).textContent).toContain('Galvanized Hell');
});

it('folds to a line of the runs’ marks, each with its unit', async () => {
  renderRuns({ runFight });
  await userEvent.click(screen.getByRole('button', { name: 'Hide runs' }));
  expect(screen.queryByRole('table')).toBeNull();
  expect(
    screen.getByText(/killed · fastest 10% [\d.]+ s · median [\d.]+ s · slowest 10% [\d.]+ s$/),
  ).toBeTruthy();
  await userEvent.click(screen.getByRole('button', { name: 'Show runs' }));
  expect(screen.getByRole('table', { name: 'Uptime' })).toBeTruthy();
});

it('has single numbers and no run to pick in expected value', () => {
  const expected = { ...felarxFight, mode: 'expected' } as const;
  render(
    <RunsSection library={library} scenario={expected} fight={simulateNow(expected, library)} />,
  );
  expect(screen.getByRole('heading', { name: 'Expected fight' })).toBeTruthy();
  expect(screen.queryByRole('slider')).toBeNull();
  expect(screen.getByText('DPS')).toBeTruthy();
  const sources = screen.getByRole('table', { name: 'Damage by source' });
  expect(
    within(sources)
      .getAllByRole('columnheader')
      .map(({ textContent }) => textContent),
  ).toEqual(['Source', 'Share']);
});

it('counts a group’s cleared runs, those that didn’t apart, and its kills by kind (ABA-598)', async () => {
  const onPick = vi.fn<(run: number) => void>();
  render(
    <RunsSection
      library={library}
      scenario={groupRunsFight}
      fight={groupRuns}
      run={groupRuns.spread?.picks.fastest ?? 0}
      runFight={groupMedianRun}
      onPick={onPick}
    />,
  );
  expect(screen.getByText(/^4 cleared · 6 left [\d to or]+ standing at 10 s$/)).toBeTruthy();
  const tables = screen.getAllByRole('table').map((table) => table.getAttribute('aria-label'));
  expect(tables).toEqual(['Damage by source', 'Target and splash', 'Kills by kind']);
  const reached = within(screen.getByRole('table', { name: 'Target and splash' }));
  const { taken, kinds: each } = must(groupRuns.summary.group, 'A group has its sums');
  const share = formatShare(taken.asTarget / (taken.asTarget + taken.splash));
  expect(reached.getByRole('row', { name: /^The target/ }).textContent).toContain(share);
  const kinds = within(screen.getByRole('table', { name: 'Kills by kind' })).getAllByRole('row');
  const lancers = must(
    each.find(({ id }) => id === 'lancer'),
    'It has Lancers',
  );
  expect(lancers.died).toBeLessThan(lancers.count);
  expect(kinds[3]?.textContent).toContain(`Lancer${formatStat(lancers.died)} of 11`);
  expect(kinds[1]?.textContent).toMatch(/^Heavy Gunner Eximus[\d.]+ of 2[\d.]+ s[\d.]+ s$/);
  const histogram = screen.getByRole('slider', { name: 'Runs by time to clear, fastest first' });
  await userEvent.click(histogram);
  await userEvent.keyboard('{End}');
  const run = must(onPick.mock.lastCall?.[0], 'the last bar picked a run');
  expect(groupRuns.spread?.each[run]?.timeToKill).toBeUndefined();
  await userEvent.click(screen.getByRole('button', { name: 'Runs as a table' }));
  const runs = within(screen.getByRole('grid', { name: 'Runs' }));
  expect(runs.getByRole('columnheader', { name: 'Time to clear' })).toBeTruthy();
  expect(runs.getAllByRole('gridcell', { name: 'Not cleared' })).toHaveLength(6);
});

it('says how many of a group died in the one fight of expected value', () => {
  render(<RunsSection library={library} scenario={groupExpectedFight} fight={groupExpected} />);
  expect(screen.getByText(/^(\d+ left standing at 10 s|Cleared in [\d.]+ s)$/)).toBeTruthy();
  expect(screen.getByRole('table', { name: 'Kills by kind' })).toBeTruthy();
});
