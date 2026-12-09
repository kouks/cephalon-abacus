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

it('says why runs and seed are off in expected value', () => {
  renderControls(lancerFight);
  const runs = screen.getByRole<HTMLInputElement>('textbox', { name: 'Runs' });
  expect(runs.disabled).toBe(true);
  expect(screen.getAllByText(/Expected value runs the fight once/).length).toBeGreaterThan(0);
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
