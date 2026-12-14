import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { GUN_WORDS } from '@/format/attackWords';
import { lancerFight, resultsOf, tauFight } from '@/testing/results';

import { ResultsBar } from './ResultsBar';

const { result, fight } = resultsOf(lancerFight);

it('shows each metric and opens what is left out by keyboard', async () => {
  const handleShowLeftOut = vi.fn();
  render(
    <ResultsBar
      words={GUN_WORDS}
      result={result}
      fight={fight}
      onShowWarnings={vi.fn()}
      onShowLeftOut={handleShowLeftOut}
    />,
  );
  for (const label of ['Burst DPS', 'Sustained', 'DoT DPS', 'Per shot', 'Time to kill']) {
    expect(screen.getByText(label)).toBeTruthy();
  }
  screen.getByRole('button', { name: /left out/ }).focus();
  await userEvent.keyboard('{Enter}');
  expect(handleShowLeftOut).toHaveBeenCalledOnce();
});

it('opens what is left out on the open assumptions the build and its fight read', async () => {
  const handleShowLeftOut = vi.fn();
  const tau = resultsOf(tauFight);
  render(
    <ResultsBar
      words={GUN_WORDS}
      result={tau.result}
      fight={tau.fight}
      onShowWarnings={vi.fn()}
      onShowLeftOut={handleShowLeftOut}
    />,
  );
  await userEvent.click(screen.getByRole('button', { name: 'Show 1 assumed' }));
  expect(handleShowLeftOut).toHaveBeenCalledOnce();
});

it('shows no assumed button where every rule read is confirmed', () => {
  render(
    <ResultsBar
      words={GUN_WORDS}
      result={result}
      fight={fight}
      onShowWarnings={vi.fn()}
      onShowLeftOut={vi.fn()}
    />,
  );
  expect(screen.queryByRole('button', { name: /assumed/ })).toBeNull();
});
