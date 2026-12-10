import type { Scenario } from '@abacus/data/schema/scenario';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { library } from '@/testing/library';
import { lancerFight } from '@/testing/results';

import { TargetSummary } from './TargetSummary';

const renderSummary = (scenario: Scenario) => {
  const handleTargetChange = vi.fn<(next: Scenario) => void>();
  render(
    <TargetSummary
      scenario={scenario}
      library={library}
      onChange={vi.fn()}
      onTargetChange={handleTargetChange}
    />,
  );
  return handleTargetChange;
};

it('turns Steel Path on by keyboard, and leaves the rest of the target as it was', async () => {
  const handleTargetChange = renderSummary(lancerFight);
  expect(screen.getByText('Lancer · level 60')).toBeTruthy();
  await userEvent.tab();
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Steel Path' }));
  await userEvent.keyboard('{Enter}');
  expect(handleTargetChange.mock.lastCall?.[0]).toEqual({
    ...lancerFight,
    enemy: { ...lancerFight.enemy, steelPath: true },
  });
});

it('shows Steel Path pressed, not in the words, and turns it off', async () => {
  const handleTargetChange = renderSummary({
    ...lancerFight,
    enemy: { ...lancerFight.enemy, steelPath: true },
  });
  expect(screen.getByText('Lancer · level 60')).toBeTruthy();
  const toggle = screen.getByRole('button', { name: 'Steel Path' });
  expect(toggle.getAttribute('aria-pressed')).toBe('true');
  await userEvent.click(toggle);
  expect(handleTargetChange.mock.lastCall?.[0].enemy.steelPath).toBe(false);
});
