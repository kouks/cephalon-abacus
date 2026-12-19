import type { Scenario } from '@abacus/data/schema/scenario';
import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { GROUP } from '@/testing/group';
import { lancerFight } from '@/testing/results';

import { fightProgress } from '../fightProgress';
import { RunControls } from './RunControls';

const renderControls = (scenario: Scenario, done?: number) => {
  const handleChange = vi.fn<(next: Scenario) => void>();
  const progress = fightProgress(done === undefined ? undefined : { scenario, done });
  render(
    <RunControls
      scenario={scenario}
      onChange={handleChange}
      onRerun={vi.fn()}
      progress={progress}
    />,
  );
  return { handleChange, progress };
};

it('turns Monte Carlo on by keyboard', async () => {
  const { handleChange } = renderControls(lancerFight);
  await userEvent.tab();
  await userEvent.keyboard('{ArrowRight}{Enter}');
  expect(handleChange.mock.lastCall?.[0].mode).toBe('montecarlo');
});

it('leaves out runs and seed in expected value, and says why', () => {
  renderControls(lancerFight);
  expect(screen.queryByRole('textbox', { name: 'Runs' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Run again' })).toBeNull();
  expect(screen.getByText('Expected value runs the fight once, the same each time.')).toBeTruthy();
});

it('shows how many runs a fight takes unless it says: fewer against a battle group', () => {
  const shown = () => screen.getByRole<HTMLInputElement>('textbox', { name: 'Runs' }).value;
  renderControls({ ...lancerFight, mode: 'montecarlo' });
  expect(shown()).toBe('200');
  cleanup();
  renderControls({ ...lancerFight, mode: 'montecarlo', group: GROUP });
  expect(shown()).toBe('20');
});

it('sets the runs, and shows how many are done', async () => {
  const { handleChange } = renderControls({ ...lancerFight, mode: 'montecarlo' }, 120);
  const runs = screen.getByRole<HTMLInputElement>('textbox', { name: 'Runs' });
  await userEvent.clear(runs);
  await userEvent.type(runs, '500{Enter}');
  expect(handleChange.mock.lastCall?.[0].runs).toBe(500);
  expect(
    screen.getByRole('progressbar', { name: 'Monte Carlo runs' }).getAttribute('aria-valuenow'),
  ).toBe('120');
});

it('follows the runs as they come in, from 0 while an older fight’s are all there is', () => {
  const scenario = { ...lancerFight, mode: 'montecarlo' } as const;
  const { progress } = renderControls(scenario, 120);
  const bar = () =>
    screen.getByRole('progressbar', { name: 'Monte Carlo runs' }).getAttribute('aria-valuenow');
  act(() => {
    progress.set({ scenario, done: 150 });
  });
  expect(bar()).toBe('150');
  act(() => {
    progress.set({ scenario: lancerFight, done: 200 });
  });
  expect(bar()).toBe('0');
});

it('sets the fight’s length right after the strategy, in expected value and in Monte Carlo', async () => {
  for (const mode of ['expected', 'montecarlo'] as const) {
    const { handleChange } = renderControls({ ...lancerFight, mode });
    const length = screen.getByRole<HTMLInputElement>('textbox', {
      name: 'Fight length (seconds)',
    });
    const strategy = screen.getByRole('radiogroup', { name: 'Strategy' });
    expect(
      strategy.compareDocumentPosition(length) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    await userEvent.clear(length);
    await userEvent.type(length, '60{Enter}');
    expect(handleChange.mock.lastCall?.[0].duration).toBe(60);
    cleanup();
  }
});

it('counts the runs of every build compared, where the progress says how many', () => {
  const scenario = { ...lancerFight, mode: 'montecarlo', runs: 200 } as const;
  const { progress } = renderControls(scenario);
  act(() => {
    progress.set({ scenario, done: 250, of: 600 });
  });
  const bar = screen.getByRole('progressbar', { name: 'Monte Carlo runs' });
  expect([bar.getAttribute('aria-valuenow'), bar.getAttribute('aria-valuemax')]).toEqual([
    '250',
    '600',
  ]);
});
