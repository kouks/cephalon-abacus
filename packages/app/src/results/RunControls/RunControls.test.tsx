import type { Scenario } from '@abacus/data/schema/scenario';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { lancerFight } from '@/testing/results';

import { RunControls } from './RunControls';

const renderControls = (scenario: Scenario, done?: number) => {
  const handleChange = vi.fn<(next: Scenario) => void>();
  render(
    <RunControls
      scenario={scenario}
      onChange={handleChange}
      onRerun={vi.fn()}
      {...(done !== undefined && { done })}
    />,
  );
  return handleChange;
};

it('turns Monte Carlo on by keyboard', async () => {
  const handleChange = renderControls(lancerFight);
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

it('sets the runs, and shows how many are done', async () => {
  const handleChange = renderControls({ ...lancerFight, mode: 'montecarlo' }, 120);
  const runs = screen.getByRole<HTMLInputElement>('textbox', { name: 'Runs' });
  await userEvent.clear(runs);
  await userEvent.type(runs, '500{Enter}');
  expect(handleChange.mock.lastCall?.[0].runs).toBe(500);
  expect(
    screen.getByRole('progressbar', { name: 'Monte Carlo runs' }).getAttribute('aria-valuenow'),
  ).toBe('120');
});
