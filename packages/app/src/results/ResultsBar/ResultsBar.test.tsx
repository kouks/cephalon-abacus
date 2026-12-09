import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { lancerFight, resultsOf } from '@/testing/results';

import { ResultsBar } from './ResultsBar';

const { result, fight } = resultsOf(lancerFight);

it('shows each metric and opens what is left out by keyboard', async () => {
  const handleShowLeftOut = vi.fn();
  render(
    <ResultsBar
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
